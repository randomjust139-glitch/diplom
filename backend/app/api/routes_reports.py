from collections import defaultdict
from datetime import date
from decimal import Decimal

from fastapi import APIRouter
from sqlalchemy import func, select
from sqlalchemy.orm import selectinload

from app.api.deps import CurrentUser, SessionDep
from app.models import Contract, Counterparty, Expense, Invoice, Payment
from app.schemas import (
    MarginByCounterpartyOut,
    MarginByCounterpartyRow,
    MonthlyInflowsOut,
    PeriodAmountPoint,
    ReceivableRow,
    ReceivablesReportOut,
    RevenueReportOut,
)
from app.services.invoice import invoice_lines_total, payments_total

router = APIRouter(prefix="/reports", tags=["reports"])


@router.get("/revenue", response_model=RevenueReportOut)
def report_revenue(from_date: date, to_date: date, db: SessionDep, _user: CurrentUser) -> RevenueReportOut:
    stmt = (
        select(Payment.payment_date, func.sum(Payment.amount))
        .where(Payment.payment_date >= from_date, Payment.payment_date <= to_date)
        .group_by(Payment.payment_date)
        .order_by(Payment.payment_date)
    )
    series: list[PeriodAmountPoint] = []
    total = Decimal("0")
    for d, amt in db.execute(stmt).all():
        series.append(PeriodAmountPoint(period=d, amount=amt))
        total += amt
    return RevenueReportOut(
        from_date=from_date,
        to_date=to_date,
        series=series,
        total=total.quantize(Decimal("0.01")),
    )


@router.get("/receivables", response_model=ReceivablesReportOut)
def report_receivables(as_of: date, db: SessionDep, _user: CurrentUser) -> ReceivablesReportOut:
    stmt = (
        select(Invoice)
        .where(Invoice.issue_date <= as_of)
        .options(
            selectinload(Invoice.lines),
            selectinload(Invoice.payments),
            selectinload(Invoice.contract).joinedload(Contract.counterparty),
        )
    )
    by_cp: dict[int, tuple[str, Decimal]] = {}
    total_open = Decimal("0")
    for inv in db.execute(stmt).scalars().unique().all():
        inv_total = invoice_lines_total(list(inv.lines))
        paid = payments_total(list(inv.payments))
        open_amt = (inv_total - paid).quantize(Decimal("0.01"))
        if open_amt <= 0:
            continue
        cp: Counterparty = inv.contract.counterparty
        name, acc = by_cp.get(cp.id, (cp.name, Decimal("0")))
        acc = (acc + open_amt).quantize(Decimal("0.01"))
        by_cp[cp.id] = (name, acc)
        total_open += open_amt
    rows = [ReceivableRow(counterparty_id=k, counterparty_name=v[0], open_amount=v[1]) for k, v in sorted(by_cp.items())]
    return ReceivablesReportOut(as_of=as_of, rows=rows, total_open=total_open.quantize(Decimal("0.01")))


@router.get("/monthly-inflows", response_model=MonthlyInflowsOut)
def report_monthly_inflows(from_date: date, to_date: date, db: SessionDep, _user: CurrentUser) -> MonthlyInflowsOut:
    stmt = select(Payment.payment_date, Payment.amount).where(
        Payment.payment_date >= from_date, Payment.payment_date <= to_date
    )
    buckets: dict[tuple[int, int], Decimal] = defaultdict(lambda: Decimal("0"))
    for d, amt in db.execute(stmt).all():
        buckets[(d.year, d.month)] += amt
    series = [
        PeriodAmountPoint(period=date(y, m, 1), amount=v.quantize(Decimal("0.01")))
        for (y, m), v in sorted(buckets.items())
    ]
    total = sum((p.amount for p in series), Decimal("0"))
    return MonthlyInflowsOut(
        from_date=from_date,
        to_date=to_date,
        series=series,
        total=total.quantize(Decimal("0.01")),
    )


@router.get("/margin-by-counterparty", response_model=MarginByCounterpartyOut)
def report_margin_by_counterparty(
    from_date: date, to_date: date, db: SessionDep, _user: CurrentUser
) -> MarginByCounterpartyOut:
    rev_stmt = (
        select(Counterparty.id, Counterparty.name, func.coalesce(func.sum(Payment.amount), 0))
        .join(Contract, Contract.counterparty_id == Counterparty.id)
        .join(Invoice, Invoice.contract_id == Contract.id)
        .join(Payment, Payment.invoice_id == Invoice.id)
        .where(Payment.payment_date >= from_date, Payment.payment_date <= to_date)
        .group_by(Counterparty.id, Counterparty.name)
    )
    revenue_by: dict[int, tuple[str, Decimal]] = {}
    for cp_id, name, amt in db.execute(rev_stmt).all():
        revenue_by[cp_id] = (name, Decimal(str(amt)).quantize(Decimal("0.01")))

    exp_stmt = (
        select(Expense.counterparty_id, func.coalesce(func.sum(Expense.amount), 0))
        .where(
            Expense.expense_date >= from_date,
            Expense.expense_date <= to_date,
            Expense.counterparty_id.isnot(None),
        )
        .group_by(Expense.counterparty_id)
    )
    exp_by: dict[int, Decimal] = {}
    for cp_id, amt in db.execute(exp_stmt).all():
        if cp_id is not None:
            exp_by[cp_id] = Decimal(str(amt)).quantize(Decimal("0.01"))

    all_ids = sorted(set(revenue_by.keys()) | set(exp_by.keys()))
    rows: list[MarginByCounterpartyRow] = []
    for cp_id in all_ids:
        rev_t = revenue_by.get(cp_id)
        if rev_t:
            name, rev = rev_t
        else:
            cp = db.get(Counterparty, cp_id)
            name = cp.name if cp else str(cp_id)
            rev = Decimal("0")
        att = exp_by.get(cp_id, Decimal("0"))
        margin = (rev - att).quantize(Decimal("0.01"))
        rows.append(
            MarginByCounterpartyRow(
                counterparty_id=cp_id,
                counterparty_name=name,
                revenue=rev,
                attributed_expenses=att,
                margin=margin,
            )
        )
    rows.sort(key=lambda r: r.revenue, reverse=True)
    return MarginByCounterpartyOut(from_date=from_date, to_date=to_date, rows=rows)
