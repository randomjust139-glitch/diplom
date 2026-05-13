from datetime import date

from fastapi import APIRouter
from sqlalchemy import select
from sqlalchemy.orm import joinedload

from app.api.deps import CurrentUser, SessionDep
from app.models import Expense, Payment
from app.schemas import CashflowLedgerRow

router = APIRouter(prefix="/cashflow", tags=["cashflow"])


@router.get("/ledger", response_model=list[CashflowLedgerRow])
def cashflow_ledger(from_date: date, to_date: date, db: SessionDep, _user: CurrentUser) -> list[CashflowLedgerRow]:
    pays = db.execute(
        select(Payment)
        .where(Payment.payment_date >= from_date, Payment.payment_date <= to_date)
        .options(joinedload(Payment.invoice))
    ).unique().scalars().all()
    exps = db.execute(
        select(Expense).where(Expense.expense_date >= from_date, Expense.expense_date <= to_date)
    ).scalars().all()

    rows: list[tuple[date, int, CashflowLedgerRow]] = []
    for p in pays:
        inv = p.invoice
        label = f"Поступление по счёту {inv.number}"
        rows.append(
            (
                p.payment_date,
                p.id,
                CashflowLedgerRow(
                    entry_date=p.payment_date,
                    direction="in",
                    amount=p.amount,
                    label=label,
                    reference=f"payment:{p.id}",
                ),
            )
        )
    for e in exps:
        rows.append(
            (
                e.expense_date,
                10_000_000 + e.id,
                CashflowLedgerRow(
                    entry_date=e.expense_date,
                    direction="out",
                    amount=e.amount,
                    label=f"{e.category}: {e.description[:80]}",
                    reference=f"expense:{e.id}",
                ),
            )
        )
    rows.sort(key=lambda t: (t[0], t[1]))
    return [t[2] for t in rows]
