from datetime import date, datetime
from decimal import Decimal
from enum import Enum

from pydantic import BaseModel, ConfigDict, Field


class UserRoleEnum(str, Enum):
    admin = "admin"
    user = "user"


class InvoiceStatusEnum(str, Enum):
    unpaid = "unpaid"
    partial = "partial"
    paid = "paid"


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    role: UserRoleEnum


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class LoginIn(BaseModel):
    email: str
    password: str


class CounterpartyBase(BaseModel):
    name: str
    inn: str | None = None
    notes: str | None = None


class CounterpartyCreate(CounterpartyBase):
    pass


class CounterpartyUpdate(BaseModel):
    name: str | None = None
    inn: str | None = None
    notes: str | None = None


class CounterpartyOut(CounterpartyBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime


class ServiceItemBase(BaseModel):
    code: str
    name: str
    description: str | None = None
    default_unit_price: Decimal = Field(default=Decimal("0"))


class ServiceItemCreate(ServiceItemBase):
    pass


class ServiceItemUpdate(BaseModel):
    code: str | None = None
    name: str | None = None
    description: str | None = None
    default_unit_price: Decimal | None = None


class ServiceItemOut(ServiceItemBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime


class ContractBase(BaseModel):
    counterparty_id: int
    number: str
    title: str
    signed_at: date | None = None
    valid_from: date | None = None
    valid_to: date | None = None


class ContractCreate(ContractBase):
    pass


class ContractUpdate(BaseModel):
    counterparty_id: int | None = None
    number: str | None = None
    title: str | None = None
    signed_at: date | None = None
    valid_from: date | None = None
    valid_to: date | None = None


class ContractOut(ContractBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime


class InvoiceLineBase(BaseModel):
    service_item_id: int | None = None
    description: str
    quantity: Decimal = Field(default=Decimal("1"))
    unit_price: Decimal


class InvoiceLineCreate(InvoiceLineBase):
    pass


class InvoiceLineUpdate(BaseModel):
    service_item_id: int | None = None
    description: str | None = None
    quantity: Decimal | None = None
    unit_price: Decimal | None = None


class InvoiceLineOut(InvoiceLineBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    invoice_id: int


class PaymentBase(BaseModel):
    amount: Decimal
    payment_date: date
    note: str | None = None


class PaymentCreate(PaymentBase):
    invoice_id: int


class PaymentUpdate(BaseModel):
    amount: Decimal | None = None
    payment_date: date | None = None
    note: str | None = None


class PaymentOut(PaymentBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    invoice_id: int
    created_at: datetime


class InvoiceBase(BaseModel):
    contract_id: int
    number: str
    issue_date: date
    due_date: date | None = None


class InvoiceCreate(InvoiceBase):
    lines: list[InvoiceLineCreate]


class InvoiceUpdate(BaseModel):
    contract_id: int | None = None
    number: str | None = None
    issue_date: date | None = None
    due_date: date | None = None
    lines: list[InvoiceLineCreate] | None = None


class InvoiceSummaryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    contract_id: int
    number: str
    issue_date: date
    due_date: date | None = None
    status: InvoiceStatusEnum
    created_at: datetime
    total_amount: Decimal


class InvoiceOut(InvoiceBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    status: InvoiceStatusEnum
    created_at: datetime
    lines: list[InvoiceLineOut]
    payments: list[PaymentOut]
    total_amount: Decimal


class PeriodAmountPoint(BaseModel):
    period: date
    amount: Decimal


class RevenueReportOut(BaseModel):
    from_date: date
    to_date: date
    series: list[PeriodAmountPoint]
    total: Decimal


class ReceivableRow(BaseModel):
    counterparty_id: int
    counterparty_name: str
    open_amount: Decimal


class ReceivablesReportOut(BaseModel):
    as_of: date
    rows: list[ReceivableRow]
    total_open: Decimal


class MonthlyInflowsOut(BaseModel):
    from_date: date
    to_date: date
    series: list[PeriodAmountPoint]
    total: Decimal


# --- Analysts & expenses (преддипломный отчёт, гл. 4) ---


class AnalystGradeEnum(str, Enum):
    junior = "junior"
    middle = "middle"
    senior = "senior"
    lead = "lead"


class AnalystPlacementEnum(str, Enum):
    bench = "bench"
    project = "project"


class AnalystBase(BaseModel):
    full_name: str
    grade: AnalystGradeEnum
    daily_rate: Decimal = Field(default=Decimal("0"))
    utilization_pct: Decimal = Field(default=Decimal("0"))
    placement: AnalystPlacementEnum = AnalystPlacementEnum.bench
    contract_id: int | None = None


class AnalystCreate(AnalystBase):
    pass


class AnalystUpdate(BaseModel):
    full_name: str | None = None
    grade: AnalystGradeEnum | None = None
    daily_rate: Decimal | None = None
    utilization_pct: Decimal | None = None
    placement: AnalystPlacementEnum | None = None
    contract_id: int | None = None


class AnalystOut(AnalystBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime


class ExpenseBase(BaseModel):
    category: str
    description: str
    amount: Decimal
    expense_date: date
    note: str | None = None
    counterparty_id: int | None = None


class ExpenseCreate(ExpenseBase):
    pass


class ExpenseUpdate(BaseModel):
    category: str | None = None
    description: str | None = None
    amount: Decimal | None = None
    expense_date: date | None = None
    note: str | None = None
    counterparty_id: int | None = None


class ExpenseOut(ExpenseBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime


class MonthCashflowPoint(BaseModel):
    period: date
    inflow: Decimal
    outflow: Decimal
    net: Decimal


class CategoryAmountPoint(BaseModel):
    category: str
    amount: Decimal


class DashboardSummaryOut(BaseModel):
    from_date: date
    to_date: date
    revenue: Decimal
    expenses_total: Decimal
    net_profit: Decimal
    analysts_total: int
    analysts_on_project: int
    avg_utilization_pct: Decimal
    monthly_cashflow: list[MonthCashflowPoint]
    expenses_by_category: list[CategoryAmountPoint]


class CashflowLedgerRow(BaseModel):
    entry_date: date
    direction: str  # "in" | "out"
    amount: Decimal
    label: str
    reference: str | None = None


class MarginByCounterpartyRow(BaseModel):
    counterparty_id: int
    counterparty_name: str
    revenue: Decimal
    attributed_expenses: Decimal
    margin: Decimal


class MarginByCounterpartyOut(BaseModel):
    from_date: date
    to_date: date
    rows: list[MarginByCounterpartyRow]
