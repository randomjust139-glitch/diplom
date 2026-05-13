from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select

from app.api.deps import CurrentUser, SessionDep
from app.models import Counterparty, Expense
from app.schemas import ExpenseCreate, ExpenseOut, ExpenseUpdate

router = APIRouter(prefix="/expenses", tags=["expenses"])


@router.get("", response_model=list[ExpenseOut])
def list_expenses(db: SessionDep, _user: CurrentUser) -> list[Expense]:
    stmt = select(Expense).order_by(Expense.expense_date.desc(), Expense.id.desc())
    return list(db.execute(stmt).scalars().all())


@router.post("", response_model=ExpenseOut, status_code=status.HTTP_201_CREATED)
def create_expense(data: ExpenseCreate, db: SessionDep, _user: CurrentUser) -> Expense:
    if data.counterparty_id is not None and db.get(Counterparty, data.counterparty_id) is None:
        raise HTTPException(status_code=400, detail="Контрагент не найден")
    row = Expense(**data.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


@router.get("/{expense_id}", response_model=ExpenseOut)
def get_expense(expense_id: int, db: SessionDep, _user: CurrentUser) -> Expense:
    row = db.get(Expense, expense_id)
    if not row:
        raise HTTPException(status_code=404, detail="Расход не найден")
    return row


@router.put("/{expense_id}", response_model=ExpenseOut)
def update_expense(expense_id: int, data: ExpenseUpdate, db: SessionDep, _user: CurrentUser) -> Expense:
    row = db.get(Expense, expense_id)
    if not row:
        raise HTTPException(status_code=404, detail="Расход не найден")
    payload = data.model_dump(exclude_unset=True)
    if "counterparty_id" in payload and payload["counterparty_id"] is not None:
        if db.get(Counterparty, payload["counterparty_id"]) is None:
            raise HTTPException(status_code=400, detail="Контрагент не найден")
    for k, v in payload.items():
        setattr(row, k, v)
    db.commit()
    db.refresh(row)
    return row


@router.delete("/{expense_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_expense(expense_id: int, db: SessionDep, _user: CurrentUser) -> None:
    row = db.get(Expense, expense_id)
    if not row:
        raise HTTPException(status_code=404, detail="Расход не найден")
    db.delete(row)
    db.commit()
