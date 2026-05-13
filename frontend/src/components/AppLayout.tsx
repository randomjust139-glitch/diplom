import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { logoutRequest } from "@/api";
import { getStoredUser } from "@/auth-storage";

export function AppLayout() {
  const nav = useNavigate();
  const user = getStoredUser();

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-md px-3 py-2 text-sm font-medium ${isActive ? "bg-secondary text-secondary-foreground" : "hover:bg-muted"}`;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-6">
            <Link to="/" className="text-lg font-semibold">
              Soft Collection
            </Link>
            <nav className="hidden flex-wrap gap-1 md:flex">
              <NavLink to="/" end className={linkClass}>
                Дашборд
              </NavLink>
              <NavLink to="/counterparties" className={linkClass}>
                Контрагенты
              </NavLink>
              <NavLink to="/services" className={linkClass}>
                Услуги
              </NavLink>
              <NavLink to="/contracts" className={linkClass}>
                Договоры
              </NavLink>
              <NavLink to="/invoices" className={linkClass}>
                Счета
              </NavLink>
              <NavLink to="/payments" className={linkClass}>
                Платежи
              </NavLink>
              <NavLink to="/reports" className={linkClass}>
                Отчёты
              </NavLink>
            </nav>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="hidden sm:inline">{user?.email}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                logoutRequest();
                nav("/login", { replace: true });
              }}
            >
              Выйти
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
