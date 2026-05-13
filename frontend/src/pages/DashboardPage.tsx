import { Link } from "react-router-dom";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getStoredUser } from "@/auth-storage";

export function DashboardPage() {
  const user = getStoredUser();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Дашборд</h1>
        <p className="text-muted-foreground">
          Добро пожаловать, {user?.email}. Управление контрагентами, договорами, счетами и платежами.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Контрагенты и договоры</CardTitle>
            <CardDescription>Справочники и связи с заказчиками.</CardDescription>
          </CardHeader>
          <CardContent className="flex gap-2">
            <Link className="text-primary underline" to="/counterparties">
              Контрагенты
            </Link>
            <span className="text-muted-foreground">·</span>
            <Link className="text-primary underline" to="/contracts">
              Договоры
            </Link>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Финансы</CardTitle>
            <CardDescription>Счета, оплаты и отчёты.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Link className="text-primary underline" to="/invoices">
              Счета
            </Link>
            <span className="text-muted-foreground">·</span>
            <Link className="text-primary underline" to="/payments">
              Платежи
            </Link>
            <span className="text-muted-foreground">·</span>
            <Link className="text-primary underline" to="/reports">
              Отчёты
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
