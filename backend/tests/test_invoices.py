from datetime import date

from tests.conftest import auth_headers


def test_payment_exceeding_invoice_total_rejected(client):
    headers = auth_headers(client)
    contract_id = client._test_contract_id  # type: ignore[attr-defined]
    r = client.post(
        "/api/invoices",
        json={
            "contract_id": contract_id,
            "number": "INV-X",
            "issue_date": str(date.today()),
            "due_date": None,
            "lines": [
                {
                    "service_item_id": None,
                    "description": "L",
                    "quantity": "1",
                    "unit_price": "1000",
                }
            ],
        },
        headers=headers,
    )
    assert r.status_code == 201, r.text
    inv_id = r.json()["id"]

    pay = {
        "invoice_id": inv_id,
        "amount": "1500",
        "payment_date": str(date.today()),
        "note": None,
    }
    r2 = client.post("/api/payments", json=pay, headers=headers)
    assert r2.status_code == 400


def test_invoice_status_transitions(client):
    headers = auth_headers(client)
    contract_id = client._test_contract_id  # type: ignore[attr-defined]
    r = client.post(
        "/api/invoices",
        json={
            "contract_id": contract_id,
            "number": "INV-Y",
            "issue_date": str(date.today()),
            "due_date": None,
            "lines": [
                {
                    "service_item_id": None,
                    "description": "L",
                    "quantity": "2",
                    "unit_price": "500",
                }
            ],
        },
        headers=headers,
    )
    assert r.status_code == 201, r.text
    inv_id = r.json()["id"]

    r0 = client.get(f"/api/invoices/{inv_id}", headers=headers)
    assert r0.json()["status"] == "unpaid"

    client.post(
        "/api/payments",
        json={"invoice_id": inv_id, "amount": "500", "payment_date": str(date.today()), "note": None},
        headers=headers,
    )
    r1 = client.get(f"/api/invoices/{inv_id}", headers=headers)
    assert r1.json()["status"] == "partial"

    client.post(
        "/api/payments",
        json={"invoice_id": inv_id, "amount": "500", "payment_date": str(date.today()), "note": None},
        headers=headers,
    )
    r2 = client.get(f"/api/invoices/{inv_id}", headers=headers)
    assert r2.json()["status"] == "paid"
