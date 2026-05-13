"""Seed database with demo data for ООО «Софт коллекция» (development only)."""

from __future__ import annotations

from datetime import date, timedelta
from decimal import Decimal

from sqlalchemy import delete

from app.auth import hash_password
from app.database import SessionLocal
from app.services.invoice import refresh_invoice_status
from app.models import (
    Contract,
    Counterparty,
    Invoice,
    InvoiceLine,
    Payment,
    ServiceItem,
    User,
    UserRole,
)

COMPANY_LEGAL_NAME = 'ООО «Софт коллекция»'


def run_seed() -> None:
    """Load mock counterparties, contracts, invoices, payments, and demo users."""
    db = SessionLocal()
    try:
        db.execute(delete(Payment))
        db.execute(delete(InvoiceLine))
        db.execute(delete(Invoice))
        db.execute(delete(Contract))
        db.execute(delete(ServiceItem))
        db.execute(delete(Counterparty))
        db.execute(delete(User))
        db.commit()

        admin = User(
            email="admin",
            hashed_password=hash_password("admin"),
            role=UserRole.admin,
        )
        user = User(
            email="user",
            hashed_password=hash_password("user"),
            role=UserRole.user,
        )
        db.add_all([admin, user])

        cp1 = Counterparty(
            name="ООО Тестовый заказчик 1",
            inn="7700000001",
            notes=f"Заказчик в демо-данных для {COMPANY_LEGAL_NAME}",
        )
        cp2 = Counterparty(name='ООО «Демо Партнёр»', inn="7700000002", notes="Второй контрагент")
        db.add_all([cp1, cp2])
        db.flush()

        svc_dev = ServiceItem(
            code="DEV-STD",
            name="Разработка ПО (стандартный блок)",
            description="Часы разработки",
            default_unit_price=Decimal("8500.00"),
        )
        svc_support = ServiceItem(
            code="SUP-MON",
            name="Техподдержка (месяц)",
            description="SLA 8x5",
            default_unit_price=Decimal("120000.00"),
        )
        db.add_all([svc_dev, svc_support])
        db.flush()

        c1 = Contract(
            counterparty_id=cp1.id,
            number="ДГ-2025-001",
            title="Договор на разработку модуля учёта",
            signed_at=date(2025, 1, 15),
            valid_from=date(2025, 1, 15),
            valid_to=date(2026, 1, 14),
        )
        c2 = Contract(
            counterparty_id=cp1.id,
            number="ДГ-2025-002",
            title="Сопровождение информационных систем",
            signed_at=date(2025, 3, 1),
            valid_from=date(2025, 3, 1),
            valid_to=date(2026, 2, 28),
        )
        c3 = Contract(
            counterparty_id=cp2.id,
            number="ДГ-2025-010",
            title="Интеграция с внешним API",
            signed_at=date(2025, 4, 10),
            valid_from=date(2025, 4, 10),
            valid_to=None,
        )
        db.add_all([c1, c2, c3])
        db.flush()

        today = date.today()

        inv_unpaid = Invoice(
            contract_id=c1.id,
            number="СФ-2025-100",
            issue_date=today - timedelta(days=30),
            due_date=today + timedelta(days=15),
        )
        inv_unpaid.lines.append(
            InvoiceLine(
                service_item_id=svc_dev.id,
                description="Разработка, 40 ч",
                quantity=Decimal("40"),
                unit_price=Decimal("8500"),
            )
        )

        inv_partial = Invoice(
            contract_id=c2.id,
            number="СФ-2025-101",
            issue_date=today - timedelta(days=20),
            due_date=today + timedelta(days=10),
        )
        inv_partial.lines.append(
            InvoiceLine(
                service_item_id=svc_support.id,
                description="Техподдержка Q2",
                quantity=Decimal("1"),
                unit_price=Decimal("120000"),
            )
        )

        inv_paid = Invoice(
            contract_id=c3.id,
            number="СФ-2025-102",
            issue_date=today - timedelta(days=45),
            due_date=today - timedelta(days=15),
        )
        inv_paid.lines.append(
            InvoiceLine(
                service_item_id=svc_dev.id,
                description="Интеграция, 24 ч",
                quantity=Decimal("24"),
                unit_price=Decimal("8500"),
            )
        )

        db.add_all([inv_unpaid, inv_partial, inv_paid])
        db.flush()

        db.add(
            Payment(
                invoice_id=inv_partial.id,
                amount=Decimal("80000"),
                payment_date=today - timedelta(days=5),
                note="Частичная оплата по счёту",
            )
        )
        total_paid = Decimal("24") * Decimal("8500")
        db.add(
            Payment(
                invoice_id=inv_paid.id,
                amount=total_paid,
                payment_date=today - timedelta(days=40),
                note="Полная оплата",
            )
        )

        db.flush()
        for inv in (inv_unpaid, inv_partial, inv_paid):
            refresh_invoice_status(inv)

        db.commit()
        print(f"Seed completed for {COMPANY_LEGAL_NAME}.")
        print("Demo users (development only): admin / admin, user / user")
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()
