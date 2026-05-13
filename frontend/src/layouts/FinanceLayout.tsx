import { SectionLayout } from "@/layouts/SectionLayout";

const TABS = [
  { to: "ledger", label: "Журнал", end: true },
  { to: "payments", label: "Платежи" },
  { to: "expenses", label: "Расходы" },
];

export function FinanceLayout() {
  return (
    <SectionLayout
      title="Финансы"
      description="Поступления от заказчиков, исходящие платежи и статьи расходов — в одном разделе."
      tabs={TABS}
    />
  );
}
