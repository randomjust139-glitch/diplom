import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { logoutRequest } from "@/api";
import { getStoredUser } from "@/auth-storage";

export function AppLayout() {
  const nav = useNavigate();
  const user = getStoredUser();

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `block rounded-md px-3 py-2 text-sm font-medium ${isActive ? "bg-secondary text-secondary-foreground" : "hover:bg-muted"}`;

  const navPrimary = (
    <>
      <NavLink to="/" end className={linkClass}>
        Обзор
      </NavLink>
      <NavLink to="/finance/ledger" className={linkClass}>
        Финансы
      </NavLink>
      <NavLink to="/clients/counterparties" className={linkClass}>
        Клиенты
      </NavLink>
      <NavLink to="/team" className={linkClass}>
        Команда
      </NavLink>
      <NavLink to="/reports" className={linkClass}>
        Отчёты
      </NavLink>
      <NavLink to="/settings" className={linkClass}>
        Настройки
      </NavLink>
    </>
  );

  return (
    <div className="flex min-h-screen w-full bg-background">
      <aside className="hidden w-56 shrink-0 border-r bg-muted/30 p-3 lg:block lg:w-60">
        <Link to="/" className="mb-4 block px-2 text-lg font-semibold">
          Soft Collection
        </Link>
        <nav className="flex flex-col gap-0.5">{navPrimary}</nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-b">
          <div className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3 lg:hidden">
              <Link to="/" className="text-lg font-semibold">
                Soft Collection
              </Link>
            </div>
            <nav className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 lg:hidden">{navPrimary}</nav>
            <div className="flex shrink-0 items-center justify-end gap-2 text-sm text-muted-foreground">
              <span className="hidden truncate sm:inline max-w-[12rem] md:max-w-xs">{user?.email}</span>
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
