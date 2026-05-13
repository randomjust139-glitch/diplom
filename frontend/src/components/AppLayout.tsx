import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { logoutRequest } from "@/api";
import { getStoredUser } from "@/auth-storage";

export function AppLayout() {
  const nav = useNavigate();
  const user = getStoredUser();

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `block rounded-md px-3 py-2 text-sm font-medium ${isActive ? "bg-secondary text-secondary-foreground" : "hover:bg-muted"}`;

  return (
    <div className="flex min-h-screen w-full bg-background">
      <aside className="hidden w-52 shrink-0 border-r bg-muted/30 p-3 md:block">
        <Link to="/" className="mb-4 block px-2 text-lg font-semibold">
          Soft Collection
        </Link>
        <nav className="flex flex-col gap-0.5">
          <NavLink to="/" end className={linkClass}>
            Обзор
          </NavLink>
          <NavLink to="/contracts" className={linkClass}>
            Контракты
          </NavLink>
          <NavLink to="/cashflow" className={linkClass}>
            Движение средств
          </NavLink>
          <NavLink to="/analysts" className={linkClass}>
            Аналитики
          </NavLink>
          <NavLink to="/expenses" className={linkClass}>
            Расходы
          </NavLink>
          <NavLink to="/counterparties" className={linkClass}>
            Контрагенты
          </NavLink>
          <NavLink to="/services" className={linkClass}>
            Услуги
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
          <NavLink to="/settings" className={linkClass}>
            Настройки
          </NavLink>
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-b">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div className="flex min-w-0 flex-1 items-center gap-3 md:hidden">
              <Link to="/" className="text-lg font-semibold">
                Soft Collection
              </Link>
            </div>
            <nav className="flex w-full gap-1 overflow-x-auto pb-1 md:hidden">
              <NavLink to="/" end className={linkClass}>
                Обзор
              </NavLink>
              <NavLink to="/cashflow" className={linkClass}>
                Потоки
              </NavLink>
              <NavLink to="/analysts" className={linkClass}>
                Аналитики
              </NavLink>
              <NavLink to="/expenses" className={linkClass}>
                Расходы
              </NavLink>
              <NavLink to="/reports" className={linkClass}>
                Отчёты
              </NavLink>
            </nav>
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
        <main className="mx-auto w-full max-w-6xl px-4 py-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
