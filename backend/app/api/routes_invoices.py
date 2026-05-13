from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.api.deps import CurrentUser, SessionDep
from app.models import Contract, Invoice, InvoiceLine
from app.schemas import InvoiceCreate, InvoiceOut, InvoiceSummaryOut, InvoiceUpdate
from app.services.invoice import (
    assert_invoice_total_covers_payments,
    load_invoice_for_totals,
    refresh_invoice_status,
)

router = APIRouter(prefix="/invoices", tags=["invoices"])


@router.get("", response_model=list[InvoiceSummaryOut])
def list_invoices(db: SessionDep, _user: CurrentUser) -> list[Invoice]:
    stmt = select(Invoice).options(selectinload(Invoice.lines)).order_by(Invoice.id.desc())
    return list(db.execute(stmt).scalars().all())


@router.get("/{invoice_id}", response_model=InvoiceOut)
def get_invoice(invoice_id: int, db: SessionDep, _user: CurrentUser) -> Invoice:
    stmt = (
        select(Invoice)
        .where(Invoice.id == invoice_id)
        .options(selectinload(Invoice.lines), selectinload(Invoice.payments))
    )
    inv = db.execute(stmt).scalar_one_or_none()
    if not inv:
        raise HTTPException(status_code=404, detail="Счёт не найден")
    return inv


@router.post("", response_model=InvoiceOut, status_code=status.HTTP_201_CREATED)
def create_invoice(data: InvoiceCreate, db: SessionDep, _user: CurrentUser) -> Invoice:
    if not db.get(Contract, data.contract_id):
        raise HTTPException(status_code=400, detail="Договор не существует")
    inv = Invoice(
        contract_id=data.contract_id,
        number=data.number,
        issue_date=data.issue_date,
        due_date=data.due_date,
    )
    for line in data.lines:
        inv.lines.append(
            InvoiceLine(
                service_item_id=line.service_item_id,
                description=line.description,
                quantity=line.quantity,
                unit_price=line.unit_price,
            )
        )
    db.add(inv)
    db.flush()
    refresh_invoice_status(inv)
    db.commit()
    db.refresh(inv)
    stmt = (
        select(Invoice)
        .where(Invoice.id == inv.id)
        .options(selectinload(Invoice.lines), selectinload(Invoice.payments))
    )
    return db.execute(stmt).scalar_one()


@router.put("/{invoice_id}", response_model=InvoiceOut)
def update_invoice(invoice_id: int, data: InvoiceUpdate, db: SessionDep, _user: CurrentUser) -> Invoice:
    stmt = (
        select(Invoice)
        .where(Invoice.id == invoice_id)
        .options(selectinload(Invoice.lines), selectinload(Invoice.payments))
    )
    inv = db.execute(stmt).scalar_one_or_none()
    if not inv:
        raise HTTPException(status_code=404, detail="Счёт не найден")
    payload = data.model_dump(exclude_unset=True)
    if "contract_id" in payload and payload["contract_id"] is not None:
        if not db.get(Contract, payload["contract_id"]):
            raise HTTPException(status_code=400, detail="Договор не существует")
        inv.contract_id = payload["contract_id"]
    if "number" in payload and payload["number"] is not None:
        inv.number = payload["number"]
    if "issue_date" in payload and payload["issue_date"] is not None:
        inv.issue_date = payload["issue_date"]
    if "due_date" in payload:
        inv.due_date = payload["due_date"]
    if data.lines is not None:
        inv.lines.clear()
        for line in data.lines:
            inv.lines.append(
                InvoiceLine(
                    service_item_id=line.service_item_id,
                    description=line.description,
                    quantity=line.quantity,
                    unit_price=line.unit_price,
                )
            )
    try:
        assert_invoice_total_covers_payments(inv)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e
    refresh_invoice_status(inv)
    db.commit()
    stmt = (
        select(Invoice)
        .where(Invoice.id == inv.id)
        .options(selectinload(Invoice.lines), selectinload(Invoice.payments))
    )
    return db.execute(stmt).scalar_one()


@router.delete("/{invoice_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_invoice(invoice_id: int, db: SessionDep, _user: CurrentUser) -> None:
    inv = load_invoice_for_totals(db, invoice_id)
    if not inv:
        raise HTTPException(status_code=404, detail="Счёт не найден")
    db.delete(inv)
    db.commit()
