from datetime import date
from decimal import Decimal

from tests.conftest import auth_headers


def _create_paid_invoice(client, number: str, pay_date: date, amount: str = "100") -> int:
    headers = auth_headers(client)
    contract_id = client._test_contract_id  # type: ignore[attr-defined]
    r = client.post(
        "/api/invoices",
        json={
            "contract_id": contract_id,
            "number": number,
            "issue_date": str(pay_date),
            "due_date": None,
            "lines": [
                {
                    "service_item_id": None,
                    "description": "Line",
                    "quantity": "1",
                    "unit_price": amount,
                }
            ],
        },
        headers=headers,
    )
    assert r.status_code == 201, r.text
    inv_id = r.json()["id"]
    r2 = client.post(
        "/api/payments",
        json={"invoice_id": inv_id, "amount": amount, "payment_date": str(pay_date), "note": None},
        headers=headers,
    )
    assert r2.status_code == 201, r2.text
    return inv_id


def test_revenue_report_accepts_from_to_and_returns_series(client):
    d = date(2026, 3, 15)
    _create_paid_invoice(client, "INV-R1", d, "200")
    headers = auth_headers(client)
    r = client.get(
        "/api/reports/revenue",
        params={"from_date": "2026-03-01", "to_date": "2026-03-31"},
        headers=headers,
    )
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["from_date"] == "2026-03-01"
    assert body["to_date"] == "2026-03-31"
    assert "series" in body
    assert len(body["series"]) >= 1
    assert body["series"][0]["period"] == "2026-03-15"
    assert Decimal(str(body["series"][0]["amount"])) == Decimal("200")
    assert Decimal(str(body["total"])) == Decimal("200")


def test_monthly_inflows_returns_series_and_total(client):
    d = date(2026, 4, 10)
    _create_paid_invoice(client, "INV-M1", d, "50")
    headers = auth_headers(client)
    r = client.get(
        "/api/reports/monthly-inflows",
        params={"from_date": "2026-04-01", "to_date": "2026-04-30"},
        headers=headers,
    )
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["from_date"] == "2026-04-01"
    assert body["series"]
    assert body["series"][0]["period"] == "2026-04-01"
    assert Decimal(str(body["series"][0]["amount"])) == Decimal("50")
    assert Decimal(str(body["total"])) == Decimal("50")


def test_receivables_report(client):
    headers = auth_headers(client)
    contract_id = client._test_contract_id  # type: ignore[attr-defined]
    d = date(2026, 5, 1)
    r = client.post(
        "/api/invoices",
        json={
            "contract_id": contract_id,
            "number": "INV-RECV",
            "issue_date": str(d),
            "due_date": None,
            "lines": [
                {
                    "service_item_id": None,
                    "description": "Svc",
                    "quantity": "1",
                    "unit_price": "1000",
                }
            ],
        },
        headers=headers,
    )
    assert r.status_code == 201, r.text
    inv_id = r.json()["id"]
    r2 = client.post(
        "/api/payments",
        json={"invoice_id": inv_id, "amount": "300", "payment_date": str(d), "note": None},
        headers=headers,
    )
    assert r2.status_code == 201, r2.text
    r3 = client.get("/api/reports/receivables", params={"as_of": str(d)}, headers=headers)
    assert r3.status_code == 200, r3.text
    body = r3.json()
    assert body["as_of"] == str(d)
    assert Decimal(str(body["total_open"])) == Decimal("700")
    assert len(body["rows"]) >= 1


def test_dashboard_summary_combines_payments_and_expenses(client):
    d = date(2026, 6, 10)
    _create_paid_invoice(client, "INV-D1", d, "500")
    headers = auth_headers(client)
    r_exp = client.post(
        "/api/expenses",
        json={
            "category": "ФОТ",
            "description": "Тест",
            "amount": "100",
            "expense_date": str(d),
            "note": None,
            "counterparty_id": None,
        },
        headers=headers,
    )
    assert r_exp.status_code == 201, r_exp.text
    r = client.get(
        "/api/dashboard/summary",
        params={"from_date": "2026-06-01", "to_date": "2026-06-30"},
        headers=headers,
    )
    assert r.status_code == 200, r.text
    body = r.json()
    assert Decimal(str(body["revenue"])) == Decimal("500")
    assert Decimal(str(body["expenses_total"])) == Decimal("100")
    assert Decimal(str(body["net_profit"])) == Decimal("400")
    assert "monthly_cashflow" in body
    assert "expenses_by_category" in body


def test_margin_by_counterparty(client):
    d = date(2026, 7, 1)
    _create_paid_invoice(client, "INV-MG", d, "1000")
    headers = auth_headers(client)
    r = client.get(
        "/api/reports/margin-by-counterparty",
        params={"from_date": "2026-07-01", "to_date": "2026-07-31"},
        headers=headers,
    )
    assert r.status_code == 200, r.text
    rows = r.json()["rows"]
    assert len(rows) == 1
    assert rows[0]["counterparty_name"] == "CP"
    assert Decimal(str(rows[0]["revenue"])) == Decimal("1000")
