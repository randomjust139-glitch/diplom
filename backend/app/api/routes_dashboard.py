"""Сводка для обзорной панели (KPI и ряды для графиков)."""

from collections import defaultdict
from datetime import date
from decimal import Decimal

from fastapi import APIRouter
from sqlalchemy import func, select

from app.api.deps import CurrentUser, SessionDep
from app.models import Expense, Payment
from app.schemas import CategoryAmountPoint, DashboardSummaryOut, MonthCashflowPoint

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


def _month_starts(from_date: date, to_date: date) -> list[date]:
    y, m = from_date.year, from_date.month
    out: list[date] = []
    cur = date(y, m, 1)
    end_anchor = date(to_date.year, to_date.month, 1)
    while cur <= end_anchor:
        out.append(cur)
        if m == 12:
            y += 1
            m = 1
        else:
            m += 1
        cur = date(y, m, 1)
    return out


@router.get("/summary", response_model=DashboardSummaryOut)
def dashboard_summary(from_date: date, to_date: date, db: SessionDep, _user: CurrentUser) -> DashboardSummaryOut:
    rev_row = db.execute(
        select(func.coalesce(func.sum(Payment.amount), 0)).where(
            Payment.payment_date >= from_date, Payment.payment_date <= to_date
        )
    ).one()
    revenue = Decimal(str(rev_row[0])).quantize(Decimal("0.01"))

    exp_row = db.execute(
        select(func.coalesce(func.sum(Expense.amount), 0)).where(
            Expense.expense_date >= from_date, Expense.expense_date <= to_date
        )
    ).one()
    expenses_total = Decimal(str(exp_row[0])).quantize(Decimal("0.01"))

    net_profit = (revenue - expenses_total).quantize(Decimal("0.01"))

    inflow_by_month: dict[tuple[int, int], Decimal] = defaultdict(lambda: Decimal("0"))
    for d, amt in db.execute(
        select(Payment.payment_date, Payment.amount).where(
            Payment.payment_date >= from_date, Payment.payment_date <= to_date
        )
    ).all():
        inflow_by_month[(d.year, d.month)] += amt

    outflow_by_month: dict[tuple[int, int], Decimal] = defaultdict(lambda: Decimal("0"))
    for d, amt in db.execute(
        select(Expense.expense_date, Expense.amount).where(
            Expense.expense_date >= from_date, Expense.expense_date <= to_date
        )
    ).all():
        outflow_by_month[(d.year, d.month)] += amt

    monthly_cashflow: list[MonthCashflowPoint] = []
    for ms in _month_starts(from_date, to_date):
        key = (ms.year, ms.month)
        inf = inflow_by_month[key].quantize(Decimal("0.01"))
        outf = outflow_by_month[key].quantize(Decimal("0.01"))
        monthly_cashflow.append(
            MonthCashflowPoint(period=ms, inflow=inf, outflow=outf, net=(inf - outf).quantize(Decimal("0.01")))
        )

    cat_rows = db.execute(
        select(Expense.category, func.sum(Expense.amount))
        .where(Expense.expense_date >= from_date, Expense.expense_date <= to_date)
        .group_by(Expense.category)
        .order_by(func.sum(Expense.amount).desc())
    ).all()
    expenses_by_category = [
        CategoryAmountPoint(category=c, amount=v.quantize(Decimal("0.01"))) for c, v in cat_rows
    ]

    return DashboardSummaryOut(
        from_date=from_date,
        to_date=to_date,
        revenue=revenue,
        expenses_total=expenses_total,
        net_profit=net_profit,
        monthly_cashflow=monthly_cashflow,
        expenses_by_category=expenses_by_category,
    )
