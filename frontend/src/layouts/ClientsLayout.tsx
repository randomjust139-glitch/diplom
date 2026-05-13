import { SectionLayout } from "@/layouts/SectionLayout";

const TABS = [
  { to: "counterparties", label: "Контрагенты", end: true },
  { to: "contracts", label: "Договоры" },
  { to: "invoices", label: "Счета" },
];

export function ClientsLayout() {
  return (
    <SectionLayout
      title="Клиенты и документы"
      description="Справочник заказчиков, рамочные договоры и выставленные счета."
      tabs={TABS}
    />
  );
}
