import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { apiJson } from "@/api";
import { getStoredUser } from "@/auth-storage";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type DashboardSummary = {
  from_date: string;
  to_date: string;
  revenue: string;
  expenses_total: string;
  net_profit: string;
  analysts_total: number;
  analysts_on_project: number;
  avg_utilization_pct: string;
  monthly_cashflow: { period: string; inflow: string; outflow: string; net: string }[];
  expenses_by_category: { category: string; amount: string }[];
};

const PIE_COLORS = ["#6366f1", "#8b5cf6", "#a855f7", "#d946ef", "#ec4899", "#f43f5e", "#f97316"];

function defaultRange(): { from: string; to: string } {
  const to = new Date();
  const from = new Date();
  from.setMonth(from.getMonth() - 11);
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
}

function fmtMoney(v: string) {
  const n = Number(v);
  return new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(n);
}

export function DashboardPage() {
  const user = getStoredUser();
  const [{ from, to }, setRange] = useState(defaultRange);
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    setErr(null);
    try {
      const qs = new URLSearchParams({ from_date: from, to_date: to }).toString();
      const d = await apiJson<DashboardSummary>(`/api/dashboard/summary?${qs}`);
      setData(d);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Ошибка загрузки");
    }
  }, [from, to]);

  useEffect(() => {
    void load();
  }, [load]);

  const lineData = useMemo(
    () =>
      (data?.monthly_cashflow ?? []).map((m) => ({
        month: m.period.slice(0, 7),
        Поступления: Number(m.inflow),
        Расходы: Number(m.outflow),
      })),
    [data],
  );

  const barData = useMemo(
    () =>
      (data?.monthly_cashflow ?? []).map((m) => ({
        month: m.period.slice(0, 7),
        "Чистый поток": Number(m.net),
      })),
    [data],
  );

  const pieData = useMemo(
    () =>
      (data?.expenses_by_category ?? []).map((c) => ({
        name: c.category,
        value: Number(c.amount),
      })),
    [data],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Обзорная панель</h1>
          <p className="text-muted-foreground">
            {user?.email} — KPI и графики финансовых потоков (по отчёту о практике).
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1">
            <Label className="text-xs">С</Label>
            <Input type="date" value={from} onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))} />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">По</Label>
            <Input type="date" value={to} onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))} />
          </div>
          <Button type="button" onClick={() => void load()}>
            Обновить
          </Button>
        </div>
      </div>

      {err ? <p className="text-sm text-destructive">{err}</p> : null}

      {data ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Выручка (поступления)</CardDescription>
                <CardTitle className="text-2xl">{fmtMoney(data.revenue)}</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Расходы</CardDescription>
                <CardTitle className="text-2xl">{fmtMoney(data.expenses_total)}</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Чистая прибыль (упрощённо)</CardDescription>
                <CardTitle className="text-2xl">{fmtMoney(data.net_profit)}</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Аналитики на проектах / всего</CardDescription>
                <CardTitle className="text-2xl">
                  {data.analysts_on_project} / {data.analysts_total}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                Средняя утилизация: {Number(data.avg_utilization_pct).toFixed(1)}%
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Доходы и расходы по месяцам</CardTitle>
                <CardDescription>Линейный график динамики</CardDescription>
              </CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={lineData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v: number) => fmtMoney(String(v))} />
                    <Legend />
                    <Line type="monotone" dataKey="Поступления" stroke="#22c55e" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="Расходы" stroke="#ef4444" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Структура расходов</CardTitle>
                <CardDescription>По статьям за выбранный период</CardDescription>
              </CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={90}
                      paddingAngle={2}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {pieData.map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: number) => fmtMoney(String(v))} />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Чистый денежный поток по месяцам</CardTitle>
              <CardDescription>Столбчатая диаграмма (поступления − расходы)</CardDescription>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: number) => fmtMoney(String(v))} />
                  <Bar dataKey="Чистый поток" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <div className="flex flex-wrap gap-3 text-sm">
            <Link className="text-primary underline" to="/cashflow">
              Движение средств
            </Link>
            <Link className="text-primary underline" to="/analysts">
              Аналитики
            </Link>
            <Link className="text-primary underline" to="/expenses">
              Расходы
            </Link>
            <Link className="text-primary underline" to="/reports">
              Отчёты
            </Link>
          </div>
        </>
      ) : !err ? (
        <p className="text-muted-foreground">Загрузка…</p>
      ) : null}
    </div>
  );
}
