import type { ReactElement } from "react";
import { Navigate, Route, Routes, useLocation, useParams } from "react-router-dom";

import { AppLayout } from "@/components/AppLayout";
import { getToken } from "@/auth-storage";
import { AnalystsPage } from "@/pages/AnalystsPage";
import { CashflowPage } from "@/pages/CashflowPage";
import { ClientsLayout } from "@/layouts/ClientsLayout";
import { ContractsPage } from "@/pages/ContractsPage";
import { CounterpartiesPage } from "@/pages/CounterpartiesPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { ExpensesPage } from "@/pages/ExpensesPage";
import { FinanceLayout } from "@/layouts/FinanceLayout";
import { InvoiceDetailPage } from "@/pages/InvoiceDetailPage";
import { InvoicesPage } from "@/pages/InvoicesPage";
import { LoginPage } from "@/pages/LoginPage";
import { PaymentsPage } from "@/pages/PaymentsPage";
import { ReportsPage } from "@/pages/ReportsPage";
import { SettingsPage } from "@/pages/SettingsPage";

function RequireAuth({ children }: { children: ReactElement }) {
  const loc = useLocation();
  if (!getToken()) {
    return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  }
  return children;
}

function LoginRoute() {
  if (getToken()) {
    return <Navigate to="/" replace />;
  }
  return <LoginPage />;
}

function LegacyInvoiceDetailRedirect() {
  const { id } = useParams();
  return <Navigate to={`/clients/invoices/${id ?? ""}`} replace />;
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginRoute />} />
      <Route
        element={
          <RequireAuth>
            <AppLayout />
          </RequireAuth>
        }
      >
        <Route path="/" element={<DashboardPage />} />

        <Route path="finance" element={<FinanceLayout />}>
          <Route index element={<Navigate to="ledger" replace />} />
          <Route path="ledger" element={<CashflowPage />} />
          <Route path="payments" element={<PaymentsPage />} />
          <Route path="expenses" element={<ExpensesPage />} />
        </Route>

        <Route path="clients" element={<ClientsLayout />}>
          <Route index element={<Navigate to="counterparties" replace />} />
          <Route path="counterparties" element={<CounterpartiesPage />} />
          <Route path="contracts" element={<ContractsPage />} />
          <Route path="invoices" element={<InvoicesPage />} />
          <Route path="invoices/:id" element={<InvoiceDetailPage />} />
        </Route>

        <Route path="team" element={<AnalystsPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="settings" element={<SettingsPage />} />

        {/* Старые URL → новая структура */}
        <Route path="cashflow" element={<Navigate to="/finance/ledger" replace />} />
        <Route path="payments" element={<Navigate to="/finance/payments" replace />} />
        <Route path="expenses" element={<Navigate to="/finance/expenses" replace />} />
        <Route path="counterparties" element={<Navigate to="/clients/counterparties" replace />} />
        <Route path="contracts" element={<Navigate to="/clients/contracts" replace />} />
        <Route path="invoices" element={<Navigate to="/clients/invoices" replace />} />
        <Route path="invoices/:id" element={<LegacyInvoiceDetailRedirect />} />
        <Route path="services" element={<Navigate to="/settings" replace />} />
        <Route path="analysts" element={<Navigate to="/team" replace />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
