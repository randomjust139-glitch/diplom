from __future__ import annotations

from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models import Invoice, InvoiceLine, InvoiceStatus, Payment


def invoice_lines_total(lines: list[InvoiceLine]) -> Decimal:
    total = Decimal("0")
    for line in lines:
        total += (line.quantity * line.unit_price).quantize(Decimal("0.01"))
    return total


def payments_total(payments: list[Payment], exclude_payment_id: int | None = None) -> Decimal:
    total = Decimal("0")
    for p in payments:
        if exclude_payment_id is not None and p.id == exclude_payment_id:
            continue
        total += p.amount
    return total


def refresh_invoice_status(invoice: Invoice) -> None:
    inv_total = invoice_lines_total(list(invoice.lines))
    paid = payments_total(list(invoice.payments))
    if paid <= 0:
        invoice.status = InvoiceStatus.unpaid
    elif paid < inv_total:
        invoice.status = InvoiceStatus.partial
    else:
        invoice.status = InvoiceStatus.paid


def assert_invoice_total_covers_payments(invoice: Invoice) -> None:
    inv_total = invoice_lines_total(list(invoice.lines))
    paid = payments_total(list(invoice.payments))
    if paid > inv_total:
        raise ValueError(
            f"Сумма платежей ({paid}) превышает сумму счёта ({inv_total}) после изменения позиций"
        )


def assert_payment_allowed(invoice: Invoice, new_amount: Decimal, exclude_payment_id: int | None = None) -> None:
    inv_total = invoice_lines_total(list(invoice.lines))
    current_paid = payments_total(list(invoice.payments), exclude_payment_id=exclude_payment_id)
    if current_paid + new_amount > inv_total:
        raise ValueError(
            f"Сумма платежей ({current_paid + new_amount}) превышает сумму счёта ({inv_total})"
        )


def load_invoice_for_totals(db: Session, invoice_id: int) -> Invoice | None:
    stmt = (
        select(Invoice)
        .where(Invoice.id == invoice_id)
        .options(selectinload(Invoice.lines), selectinload(Invoice.payments))
    )
    return db.execute(stmt).scalar_one_or_none()
