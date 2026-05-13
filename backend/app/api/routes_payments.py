from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select

from app.api.deps import CurrentUser, SessionDep
from app.models import Payment
from app.schemas import PaymentCreate, PaymentOut, PaymentUpdate
from app.services.invoice import (
    assert_payment_allowed,
    load_invoice_for_totals,
    refresh_invoice_status,
)

router = APIRouter(prefix="/payments", tags=["payments"])


@router.get("", response_model=list[PaymentOut])
def list_payments(db: SessionDep, _user: CurrentUser, invoice_id: int | None = None) -> list[Payment]:
    stmt = select(Payment).order_by(Payment.id.desc())
    if invoice_id is not None:
        stmt = stmt.where(Payment.invoice_id == invoice_id)
    return list(db.execute(stmt).scalars().all())


@router.get("/{payment_id}", response_model=PaymentOut)
def get_payment(payment_id: int, db: SessionDep, _user: CurrentUser) -> Payment:
    row = db.get(Payment, payment_id)
    if not row:
        raise HTTPException(status_code=404, detail="Платёж не найден")
    return row


@router.post("", response_model=PaymentOut, status_code=status.HTTP_201_CREATED)
def create_payment(data: PaymentCreate, db: SessionDep, _user: CurrentUser) -> Payment:
    inv = load_invoice_for_totals(db, data.invoice_id)
    if not inv:
        raise HTTPException(status_code=404, detail="Счёт не найден")
    try:
        assert_payment_allowed(inv, data.amount)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e
    pay = Payment(
        invoice_id=data.invoice_id,
        amount=data.amount,
        payment_date=data.payment_date,
        note=data.note,
    )
    db.add(pay)
    db.flush()
    db.refresh(inv)
    refresh_invoice_status(inv)
    db.commit()
    db.refresh(pay)
    return pay


@router.put("/{payment_id}", response_model=PaymentOut)
def update_payment(payment_id: int, data: PaymentUpdate, db: SessionDep, _user: CurrentUser) -> Payment:
    pay = db.get(Payment, payment_id)
    if not pay:
        raise HTTPException(status_code=404, detail="Платёж не найден")
    inv = load_invoice_for_totals(db, pay.invoice_id)
    if not inv:
        raise HTTPException(status_code=404, detail="Счёт не найден")
    payload = data.model_dump(exclude_unset=True)
    new_amount = payload.get("amount", pay.amount)
    try:
        assert_payment_allowed(inv, new_amount, exclude_payment_id=pay.id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e
    for k, v in payload.items():
        setattr(pay, k, v)
    db.flush()
    refresh_invoice_status(inv)
    db.commit()
    db.refresh(pay)
    return pay


@router.delete("/{payment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_payment(payment_id: int, db: SessionDep, _user: CurrentUser) -> None:
    pay = db.get(Payment, payment_id)
    if not pay:
        raise HTTPException(status_code=404, detail="Платёж не найден")
    inv_id = pay.invoice_id
    db.delete(pay)
    db.flush()
    inv = load_invoice_for_totals(db, inv_id)
    if inv:
        refresh_invoice_status(inv)
    db.commit()
