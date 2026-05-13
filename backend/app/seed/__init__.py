"""Seed database with demo data for ООО «Софт коллекция» (development only)."""

from __future__ import annotations

import json
import random
from calendar import monthrange
from datetime import date, timedelta
from decimal import Decimal

from pathlib import Path

from sqlalchemy import delete

from app.auth import hash_password
from app.alembic_on_startup import apply_migrations_to_head
from app.database import SessionLocal
from app.services.invoice import invoice_lines_total, refresh_invoice_status
from app.models import (
    Analyst,
    AnalystGrade,
    AnalystPlacement,
    Contract,
    Counterparty,
    Expense,
    Invoice,
    InvoiceLine,
    Payment,
    ServiceItem,
    User,
    UserRole,
)

COMPANY_LEGAL_NAME = 'ООО «Софт коллекция»'

# Fictional counterparties (names and INN are mock data only).
_COUNTERPARTY_SEEDS: list[tuple[str, str, str]] = [
    ("ООО «Северная лавка»", "7701234501", "Розница и маркетплейс"),
    ("ООО «Кварц-ИТ»", "7701234502", "Корпоративные порталы"),
    ("АО «Речной терминал»", "7701234503", "Логистика и складской учёт"),
    ("ООО «Берёзовый мед»", "7701234504", "Производство и сертификация"),
    ("ООО «Линия горизонта»", "7701234505", "Геоаналитика"),
    ("ИП Смирнов А.В.", "501234567890", "ИП, малый объём работ"),
    ("ООО «Модуль СБ»", "7701234506", "Безопасность и видеоаналитика"),
    ("ООО «Альфа-фарма дистри»", "7701234507", "Дистрибуция ЛС"),
    ("ООО «Теплосеть плюс»", "7701234508", "ЖКХ, диспетчеризация"),
    ("АО «Восток-Телеком»", "7701234509", "Телеком и биллинг"),
    ("ООО «Гранит строй»", "7701234510", "Стройка и субподряд"),
    ("ООО «Омега лизинг»", "7701234511", "Финансовые сервисы"),
    ("ООО «Полярный склад»", "7701234512", "Холодная цепь"),
]

_SERVICE_ITEM_SEEDS: list[tuple[str, str, str | None, str]] = [
    ("DEV-STD", "Разработка ПО (стандартный блок)", "Часы разработки", "8500.00"),
    ("DEV-SR", "Разработка ПО (старший инженер)", "Часы senior", "12500.00"),
    ("SUP-MON", "Техподдержка (месяц)", "SLA 8×5", "120000.00"),
    ("SUP-247", "Техподдержка премиум (месяц)", "SLA 24×7", "285000.00"),
    ("QA-AUTO", "Автотестирование (спринт)", "Пакет на 2 недели", "95000.00"),
    ("UX-REV", "UX-аудит и рекомендации", "Документ и воркшоп", "165000.00"),
    ("INT-API", "Интеграция по API", "Фикс за контур", "210000.00"),
    ("DATA-MIG", "Миграция данных", "Оценка + перенос", "320000.00"),
    ("TRN-ADM", "Обучение администраторов", "До 12 человек", "48000.00"),
    ("LIC-SUB", "Подписка на модуль (год)", "Лицензия", "450000.00"),
]


def _distribute_payment_dates(
    rng: random.Random,
    start: date,
    end: date,
    count: int,
) -> list[date]:
    """Return `count` distinct-ish payment dates in [start, end] for chart series."""
    span = (end - start).days
    if span <= 0 or count <= 0:
        return []
    out: list[date] = []
    for _ in range(count):
        out.append(start + timedelta(days=rng.randint(0, span)))
    out.sort()
    return out


def run_seed() -> None:
    """
    Replace all business tables with mock data, then insert demo users.

    Idempotent in the sense that re-running always yields the same dataset shape:
    existing payments, invoice lines, invoices, analysts, expenses, contracts, service items,
    counterparties, and users are deleted first, then rows are inserted fresh.

    Перед очисткой выполняется ``alembic upgrade head`` (даже если таблиц ещё нет — типичный случай
    после клонирования репозитория без отдельного шага миграций).
    """
    apply_migrations_to_head(skip_if_pytest=False)

    db = SessionLocal()
    rng = random.Random(42)
    try:
        db.execute(delete(Payment))
        db.execute(delete(InvoiceLine))
        db.execute(delete(Invoice))
        db.execute(delete(Analyst))
        db.execute(delete(Expense))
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

        counterparties: list[Counterparty] = []
        for name, inn, notes in _COUNTERPARTY_SEEDS:
            counterparties.append(
                Counterparty(
                    name=name,
                    inn=inn,
                    notes=f"{notes}. Демо-контрагент для {COMPANY_LEGAL_NAME}.",
                )
            )
        db.add_all(counterparties)
        db.flush()

        service_items: list[ServiceItem] = []
        for code, name, desc, price in _SERVICE_ITEM_SEEDS:
            service_items.append(
                ServiceItem(
                    code=code,
                    name=name,
                    description=desc,
                    default_unit_price=Decimal(price),
                )
            )
        db.add_all(service_items)
        db.flush()

        today = date.today()
        horizon_start = today - timedelta(days=540)  # ~18 months
        contracts: list[Contract] = []
        contract_templates: list[tuple[int, str, str, date | None, date | None, date | None]] = []

        for cp_idx, cp in enumerate(counterparties):
            # 2–4 contracts per counterparty, staggered over ~18 months.
            n_contracts = 2 + (cp_idx % 3)
            for j in range(n_contracts):
                seq = cp_idx * 10 + j + 1
                year = horizon_start.year + ((cp_idx + j) // 8) % 2
                number = f"ДГ-{year}-{cp_idx + 1:02d}-{seq:03d}"
                titles = (
                    "Сопровождение информационных систем",
                    "Разработка и внедрение модуля",
                    "Интеграция и миграция данных",
                    "Лицензия и подписка на ПО",
                    "Техническая поддержка и SLA",
                )
                title = titles[(cp_idx + j) % len(titles)]
                signed = horizon_start + timedelta(days=rng.randint(0, 120) + (cp_idx + j) * 17)
                valid_from = signed
                roll = rng.randint(0, 9)
                if roll < 2:
                    valid_to = signed + timedelta(days=rng.randint(180, 365))
                elif roll < 6:
                    valid_to = today + timedelta(days=rng.randint(30, 400))
                elif roll < 8:
                    valid_to = today - timedelta(days=rng.randint(14, 200))
                else:
                    valid_to = None
                contract_templates.append((cp.id, number, title, signed, valid_from, valid_to))

        for cid, number, title, signed_at, valid_from, valid_to in contract_templates:
            contracts.append(
                Contract(
                    counterparty_id=cid,
                    number=number,
                    title=title,
                    signed_at=signed_at,
                    valid_from=valid_from,
                    valid_to=valid_to,
                )
            )
        db.add_all(contracts)
        db.flush()

        grades_cycle = (
            AnalystGrade.junior,
            AnalystGrade.middle,
            AnalystGrade.senior,
            AnalystGrade.lead,
        )
        daily_by_grade = {
            AnalystGrade.junior: Decimal("280"),
            AnalystGrade.middle: Decimal("420"),
            AnalystGrade.senior: Decimal("580"),
            AnalystGrade.lead: Decimal("720"),
        }
        analyst_first = (
            "Алексей",
            "Мария",
            "Дмитрий",
            "Елена",
            "Иван",
            "Ольга",
            "Сергей",
            "Анна",
            "Павел",
            "Татьяна",
            "Никита",
            "Юлия",
            "Кирилл",
            "Светлана",
            "Артём",
            "Виктория",
            "Максим",
            "Полина",
            "Глеб",
            "Екатерина",
            "Роман",
            "Дарья",
            "Владислав",
            "Алина",
            "Игорь",
            "Ксения",
            "Станислав",
            "Михаил",
        )
        analyst_last = (
            "Волков",
            "Орлова",
            "Соколов",
            "Кузнецова",
            "Попов",
            "Лебедева",
            "Новиков",
            "Морозова",
            "Фёдоров",
            "Васильева",
        )
        analyst_rows: list[Analyst] = []
        for i in range(len(analyst_first)):
            g = grades_cycle[i % len(grades_cycle)]
            on_project = rng.random() < 0.62
            cid = rng.choice(contracts).id if on_project and contracts else None
            util = Decimal(str(rng.randint(45, 98))) if on_project else Decimal(str(rng.randint(0, 35)))
            analyst_rows.append(
                Analyst(
                    full_name=f"{analyst_first[i]} {analyst_last[i % len(analyst_last)]}",
                    grade=g,
                    daily_rate=daily_by_grade[g],
                    utilization_pct=util,
                    placement=AnalystPlacement.project if on_project else AnalystPlacement.bench,
                    contract_id=cid if on_project else None,
                )
            )
        db.add_all(analyst_rows)

        # Invoices: several per contract, spread over last ~16 months.
        invoices: list[Invoice] = []
        inv_no = 1
        for c in contracts:
            n_inv = 1 + (c.id % 4)
            for _ in range(n_inv):
                issue = horizon_start + timedelta(
                    days=rng.randint(30, 500) + (c.id + inv_no) % 40
                )
                due = issue + timedelta(days=rng.choice([14, 21, 30, 45, 60]))
                number = f"СФ-{issue.year}-{inv_no:04d}"
                inv = Invoice(contract_id=c.id, number=number, issue_date=issue, due_date=due)
                n_lines = rng.randint(1, 4)
                for li in range(n_lines):
                    svc = rng.choice(service_items)
                    # Условно «человеко-дни» (кратно 8) + редкие дробные спринты
                    if rng.random() < 0.82:
                        blocks = rng.choice([1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20])
                        qty = Decimal(str(blocks * 8))
                    else:
                        qty = (Decimal(str(rng.randint(2, 25))) + Decimal("0.5") * rng.randint(0, 1)).quantize(
                            Decimal("0.01")
                        )
                    jitter = Decimal(str(rng.uniform(0.97, 1.04)))
                    unit = (svc.default_unit_price * jitter).quantize(Decimal("0.01"))
                    desc = f"{svc.name}, поз. {li + 1}"
                    inv.lines.append(
                        InvoiceLine(
                            service_item_id=svc.id,
                            description=desc,
                            quantity=qty,
                            unit_price=unit,
                        )
                    )
                invoices.append(inv)
                inv_no += 1

        db.add_all(invoices)
        db.flush()

        # Classify invoices: paid / partial / unpaid / overdue variants.
        pay_window_start = today - timedelta(days=520)
        pay_window_end = today - timedelta(days=1)
        payment_dates_pool = _distribute_payment_dates(rng, pay_window_start, pay_window_end, 220)

        def pop_payment_date() -> date:
            if payment_dates_pool:
                return payment_dates_pool.pop(0)
            return today - timedelta(days=rng.randint(1, 90))

        new_payments: list[Payment] = []
        pi = 0
        for inv in invoices:
            total = invoice_lines_total(list(inv.lines))
            mode = pi % 11
            pi += 1
            if mode in (0, 1, 2, 3, 4, 5):
                # Paid — one or two payments on different days.
                if rng.random() < 0.35 and total > Decimal("50000"):
                    first = (total * Decimal("0.55")).quantize(Decimal("0.01"))
                    second = (total - first).quantize(Decimal("0.01"))
                    new_payments.append(
                        Payment(
                            invoice_id=inv.id,
                            amount=first,
                            payment_date=pop_payment_date(),
                            note="Аванс по счёту",
                        )
                    )
                    new_payments.append(
                        Payment(
                            invoice_id=inv.id,
                            amount=second,
                            payment_date=pop_payment_date(),
                            note="Окончательный платёж",
                        )
                    )
                else:
                    new_payments.append(
                        Payment(
                            invoice_id=inv.id,
                            amount=total,
                            payment_date=pop_payment_date(),
                            note="Оплата по счёту",
                        )
                    )
            elif mode in (6, 7):
                # Partial
                frac = Decimal(str(rng.uniform(0.32, 0.78)))
                paid_amt = (total * frac).quantize(Decimal("0.01"))
                if paid_amt <= 0 or paid_amt >= total:
                    paid_amt = (total * Decimal("0.5")).quantize(Decimal("0.01"))
                new_payments.append(
                    Payment(
                        invoice_id=inv.id,
                        amount=paid_amt,
                        payment_date=pop_payment_date(),
                        note="Частичная оплата",
                    )
                )
            elif mode == 8:
                # Unpaid — ensure not "overdue" by nudging due forward
                if inv.due_date and inv.due_date < today:
                    inv.due_date = today + timedelta(days=rng.randint(7, 45))
            elif mode == 9:
                # Overdue, unpaid
                inv.due_date = today - timedelta(days=rng.randint(7, 120))
                if inv.issue_date > inv.due_date:
                    inv.issue_date = inv.due_date - timedelta(days=rng.randint(5, 20))
            else:
                # Overdue, partial
                inv.due_date = today - timedelta(days=rng.randint(5, 90))
                if inv.issue_date > inv.due_date:
                    inv.issue_date = inv.due_date - timedelta(days=rng.randint(5, 20))
                part = (total * Decimal(str(rng.uniform(0.2, 0.55)))).quantize(Decimal("0.01"))
                if part <= 0 or part >= total:
                    part = (total * Decimal("0.35")).quantize(Decimal("0.01"))
                new_payments.append(
                    Payment(
                        invoice_id=inv.id,
                        amount=part,
                        payment_date=pop_payment_date(),
                        note="Частичная оплата (просроченный остаток)",
                    )
                )

        db.add_all(new_payments)
        db.flush()

        total_paid = sum(p.amount for p in new_payments)
        expense_ratio = Decimal(str(rng.uniform(0.62, 0.69)))
        expense_budget = (total_paid * expense_ratio).quantize(Decimal("0.01")) if total_paid > 0 else Decimal("0")

        def _month_starts(d0: date, d1: date) -> list[date]:
            y, m = d0.year, d0.month
            out: list[date] = []
            cur = date(y, m, 1)
            end_anchor = date(d1.year, d1.month, 1)
            while cur <= end_anchor:
                out.append(cur)
                if m == 12:
                    y += 1
                    m = 1
                else:
                    m += 1
                cur = date(y, m, 1)
            return out

        cat_hints: list[tuple[str, str, Decimal]] = [
            ("ФОТ", "Фонд оплаты труда (аутстафф, координация)", Decimal("0.46")),
            ("Подрядчики", "Привлечённые специалисты и субподряд", Decimal("0.18")),
            ("Аренда", "Офис, коворкинг, инфраструктура", Decimal("0.12")),
            ("Налоги", "Взносы и налоговые платежи", Decimal("0.11")),
            ("Маркетинг", "Конференции, контент, реклама", Decimal("0.06")),
            ("Прочие", "ПО, связь, обучение, страхование", Decimal("0.07")),
        ]
        wsum = sum(w for _, _, w in cat_hints)
        cat_norm = [(a, b, (w / wsum).quantize(Decimal("0.0001"))) for a, b, w in cat_hints]

        def pick_cat_hint() -> tuple[str, str]:
            r = Decimal(str(rng.random()))
            acc = Decimal("0")
            for cat, desc, w in cat_norm:
                acc += w
                if r <= acc:
                    return cat, desc
            return cat_hints[0][0], cat_hints[0][1]

        month_starts = _month_starts(pay_window_start, pay_window_end)
        n_months = max(1, len(month_starts))
        expense_rows: list[Expense] = []
        for ms in month_starts:
            month_share = (
                expense_budget / Decimal(n_months) * Decimal(str(rng.uniform(0.9, 1.1)))
            ).quantize(Decimal("0.01"))
            if month_share <= 0:
                continue
            n_splits = rng.randint(2, 5)
            raw_w = [rng.random() for _ in range(n_splits)]
            sw = sum(raw_w)
            parts = [(month_share * Decimal(str(x / sw))).quantize(Decimal("0.01")) for x in raw_w]
            drift = month_share - sum(parts)
            if parts:
                parts[-1] = (parts[-1] + drift).quantize(Decimal("0.01"))
            last_day = monthrange(ms.year, ms.month)[1]
            for amt in parts:
                if amt <= 0:
                    continue
                cat, hint = pick_cat_hint()
                d = ms + timedelta(days=rng.randint(0, last_day - 1))
                cp_link = rng.choice(counterparties).id if rng.random() < 0.11 else None
                expense_rows.append(
                    Expense(
                        category=cat,
                        description=f"{hint} — {d.strftime('%Y-%m')}",
                        amount=max(amt, Decimal("50")),
                        expense_date=d,
                        note=None,
                        counterparty_id=cp_link,
                    )
                )
        db.add_all(expense_rows)

        for inv in invoices:
            refresh_invoice_status(inv)

        n_cp = len(counterparties)
        n_svc = len(service_items)
        n_ctr = len(contracts)
        n_inv = len(invoices)
        n_lines = sum(len(inv.lines) for inv in invoices)
        n_pay = len(new_payments)
        n_analyst = len(analyst_rows)
        n_exp = len(expense_rows)

        db.commit()
        print(f"Seed completed for {COMPANY_LEGAL_NAME}.")
        print("Demo users (development only): admin / admin, user / user")
        print(
            "Counts: "
            f"users=2, counterparties={n_cp}, service_items={n_svc}, "
            f"contracts={n_ctr}, invoices={n_inv}, invoice_lines={n_lines}, payments={n_pay}, "
            f"analysts={n_analyst}, expenses={n_exp}"
        )
        counts_path = Path(__file__).resolve().parent.parent.parent / "data" / "seed_last_counts.json"
        counts_path.parent.mkdir(parents=True, exist_ok=True)
        counts_path.write_text(
            json.dumps(
                {
                    "users": 2,
                    "counterparties": n_cp,
                    "service_items": n_svc,
                    "contracts": n_ctr,
                    "invoices": n_inv,
                    "invoice_lines": n_lines,
                    "payments": n_pay,
                    "analysts": n_analyst,
                    "expenses": n_exp,
                },
                indent=2,
            ),
            encoding="utf-8",
        )
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()