import { useCallback, useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { ApiError, apiJson } from "@/api";
import { DateRangeToolbar, DATA_RANGE_EARLIEST, todayISO } from "@/components/DateRangeToolbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type PeriodPoint = { period: string; amount: string };

type RevenueReport = {
  from_date: string;
  to_date: string;
  series: PeriodPoint[];
  total: string;
};

type ReceivablesReport = {
  as_of: string;
  rows: { counterparty_id: number; counterparty_name: string; open_amount: string }[];
  total_open: string;
};

type MonthlyReport = {
  from_date: string;
  to_date: string;
  series: PeriodPoint[];
  total: string;
};

type MarginReport = {
  from_date: string;
  to_date: string;
  rows: {
    counterparty_id: number;
    counterparty_name: string;
    revenue: string;
    attributed_expenses: string;
    margin: string;
  }[];
};

function defaultYearStart(): string {
  const d = new Date();
  d.setMonth(0, 1);
  return d.toISOString().slice(0, 10);
}

function defaultToday(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatMoneyRu(value: string | number): string {
  const n = typeof value === "string" ? Number(value) : value;
  if (Number.isNaN(n)) return String(value);
  return new Intl.NumberFormat("ru-RU", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
}

function chartNum(amount: string): number {
  const n = Number(amount);
  return Number.isFinite(n) ? n : 0;
}

function monthLabel(isoDate: string): string {
  const [y, m] = isoDate.slice(0, 10).split("-");
  if (!y || !m) return isoDate;
  return `${m}.${y}`;
}

export function ReportsPage() {
  const [fromDate, setFromDate] = useState(defaultYearStart);
  const [toDate, setToDate] = useState(defaultToday);
  const [asOfDate, setAsOfDate] = useState(defaultToday);

  const [revenue, setRevenue] = useState<RevenueReport | null>(null);
  const [monthly, setMonthly] = useState<MonthlyReport | null>(null);
  const [recv, setRecv] = useState<ReceivablesReport | null>(null);
  const [margin, setMargin] = useState<MarginReport | null>(null);

  const [loadingRevenue, setLoadingRevenue] = useState(false);
  const [loadingMonthly, setLoadingMonthly] = useState(false);
  const [loadingRecv, setLoadingRecv] = useState(false);
  const [loadingMargin, setLoadingMargin] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const revenueChartData = useMemo(
    () =>
      (revenue?.series ?? []).map((p) => ({
        periodLabel: p.period.slice(0, 10),
        amount: chartNum(p.amount),
      })),
    [revenue],
  );

  const monthlyChartData = useMemo(
    () =>
      (monthly?.series ?? []).map((p) => ({
        periodLabel: monthLabel(p.period),
        amount: chartNum(p.amount),
      })),
    [monthly],
  );

  const recvTopChart = useMemo(() => {
    if (!recv?.rows.length) return [];
    const sorted = [...recv.rows].sort((a, b) => chartNum(b.open_amount) - chartNum(a.open_amount));
    const top = sorted.slice(0, 10);
    return top.map((r) => ({
      name: r.counterparty_name.length > 28 ? `${r.counterparty_name.slice(0, 26)}…` : r.counterparty_name,
      fullName: r.counterparty_name,
      amount: chartNum(r.open_amount),
    }));
  }, [recv]);

  const fetchPeriodReports = useCallback(async (f: string, t: string) => {
    setErr(null);
    setLoadingRevenue(true);
    setLoadingMonthly(true);
    setLoadingMargin(true);
    try {
      const qs = new URLSearchParams({ from_date: f, to_date: t }).toString();
      const [rev, mon, mar] = await Promise.all([
        apiJson<RevenueReport>(`/api/reports/revenue?${qs}`),
        apiJson<MonthlyReport>(`/api/reports/monthly-inflows?${qs}`),
        apiJson<MarginReport>(`/api/reports/margin-by-counterparty?${qs}`),
      ]);
      setRevenue(rev);
      setMonthly(mon);
      setMargin(mar);
    } catch (e) {
      setErr(e instanceof ApiError ? e.body || e.message : String(e));
    } finally {
      setLoadingRevenue(false);
      setLoadingMonthly(false);
      setLoadingMargin(false);
    }
  }, []);

  const loadRecv = useCallback(async () => {
    setErr(null);
    setLoadingRecv(true);
    try {
      const qs = new URLSearchParams({ as_of: asOfDate }).toString();
      const data = await apiJson<ReceivablesReport>(`/api/reports/receivables?${qs}`);
      setRecv(data);
    } catch (e) {
      setErr(e instanceof ApiError ? e.body || e.message : String(e));
    } finally {
      setLoadingRecv(false);
    }
  }, [asOfDate]);

  async function loadAll() {
    await fetchPeriodReports(fromDate, toDate);
    await loadRecv();
  }

  const anyLoading = loadingRevenue || loadingMonthly || loadingRecv || loadingMargin;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Отчёты</h1>
        <p className="text-muted-foreground">
          Выберите период и при необходимости дату среза для дебиторки, затем нажмите «Загрузить отчёты за период».
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Параметры отчётов</CardTitle>
          <CardDescription>
            Период влияет на выручку, помесячные поступления и маржу. Дебиторка — на отдельную дату среза.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <DateRangeToolbar
            from={fromDate}
            to={toDate}
            onFromChange={setFromDate}
            onToChange={setToDate}
            onApply={() => void loadAll()}
            onFullPeriodClick={() => {
              const f = DATA_RANGE_EARLIEST;
              const t = todayISO();
              setFromDate(f);
              setToDate(t);
              void (async () => {
                await fetchPeriodReports(f, t);
                await loadRecv();
              })();
            }}
          />
          <div className="grid max-w-md grid-cols-1 gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
            <div className="min-w-0 space-y-1.5">
              <Label htmlFor="rep-asof" className="text-sm">
                Дебиторка на дату
              </Label>
              <Input
                id="rep-asof"
                type="date"
                value={asOfDate}
                onChange={(e) => setAsOfDate(e.target.value)}
                className="min-h-10 w-full min-w-0 font-mono text-sm"
              />
            </div>
            <Button type="button" className="w-full sm:w-auto" onClick={() => void loadRecv()} disabled={loadingRecv}>
              {loadingRecv ? "…" : "Обновить дебиторку"}
            </Button>
          </div>
          <Button type="button" onClick={() => void loadAll()} disabled={anyLoading}>
            {anyLoading ? "Загрузка…" : "Загрузить отчёты за период"}
          </Button>
        </CardContent>
      </Card>

      {err ? (
        <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {err}
        </p>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Результаты: выручка по дням</CardTitle>
          <CardDescription>
            Платежи, сгруппированные по дате оплаты. Период запроса: {revenue ? `${revenue.from_date} — ${revenue.to_date}` : "—"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!revenue && !loadingRevenue ? (
            <p className="text-sm text-muted-foreground">Нажмите «Загрузить», чтобы получить данные.</p>
          ) : null}
          {loadingRevenue ? <p className="text-sm text-muted-foreground">Загрузка…</p> : null}
          {revenue && !loadingRevenue && revenue.series.length === 0 ? (
            <p className="text-sm text-muted-foreground">За выбранный период нет платежей.</p>
          ) : null}
          {revenue && revenue.series.length > 0 ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border bg-card p-4">
                  <p className="text-xs text-muted-foreground">Итого за период</p>
                  <p className="text-2xl font-semibold tabular-nums">{formatMoneyRu(revenue.total)}</p>
                </div>
                <div className="rounded-lg border bg-card p-4">
                  <p className="text-xs text-muted-foreground">Дней с оплатами</p>
                  <p className="text-2xl font-semibold tabular-nums">{revenue.series.length}</p>
                </div>
              </div>
              <div className="h-[280px] w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={revenueChartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="periodLabel" tick={{ fontSize: 11 }} className="text-muted-foreground" />
                    <YAxis tick={{ fontSize: 11 }} className="text-muted-foreground" tickFormatter={(v) => formatMoneyRu(v)} />
                    <Tooltip
                      formatter={(value: number) => [formatMoneyRu(value), "Сумма"]}
                      labelFormatter={(l) => `Дата: ${l}`}
                    />
                    <Area type="monotone" dataKey="amount" stroke="hsl(var(--primary))" fill="url(#revFill)" name="Выручка" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Дата (период)</TableHead>
                    <TableHead className="text-right">Сумма</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {revenue.series.map((r) => (
                    <TableRow key={r.period}>
                      <TableCell>{r.period.slice(0, 10)}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatMoneyRu(r.amount)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Результаты: поступления по месяцам</CardTitle>
          <CardDescription>
            Сумма платежей по календарным месяцам. Период: {monthly ? `${monthly.from_date} — ${monthly.to_date}` : "—"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!monthly && !loadingMonthly ? (
            <p className="text-sm text-muted-foreground">Нажмите «Загрузить», чтобы получить данные.</p>
          ) : null}
          {loadingMonthly ? <p className="text-sm text-muted-foreground">Загрузка…</p> : null}
          {monthly && !loadingMonthly && monthly.series.length === 0 ? (
            <p className="text-sm text-muted-foreground">За выбранный период нет платежей.</p>
          ) : null}
          {monthly && monthly.series.length > 0 ? (
            <>
              <div className="rounded-lg border bg-card p-4 sm:max-w-xs">
                <p className="text-xs text-muted-foreground">Итого за период</p>
                <p className="text-2xl font-semibold tabular-nums">{formatMoneyRu(monthly.total)}</p>
              </div>
              <div className="h-[280px] w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyChartData} margin={{ top: 8, right: 8, left: 0, bottom: 32 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="periodLabel" tick={{ fontSize: 11 }} className="text-muted-foreground" />
                    <YAxis tick={{ fontSize: 11 }} className="text-muted-foreground" tickFormatter={(v) => formatMoneyRu(v)} />
                    <Tooltip formatter={(value: number) => [formatMoneyRu(value), "Сумма"]} labelFormatter={(l) => `Месяц: ${l}`} />
                    <Bar dataKey="amount" fill="hsl(var(--primary))" name="Поступления" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Месяц (начало)</TableHead>
                    <TableHead className="text-right">Сумма</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {monthly.series.map((r) => (
                    <TableRow key={r.period}>
                      <TableCell>{r.period.slice(0, 10)}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatMoneyRu(r.amount)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Результаты: дебиторская задолженность</CardTitle>
          <CardDescription>
            Остаток к оплате по контрагентам на {recv?.as_of ?? "—"}. На графике — топ-10 по сумме.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!recv && !loadingRecv ? (
            <p className="text-sm text-muted-foreground">Нажмите «Загрузить», чтобы получить данные.</p>
          ) : null}
          {loadingRecv ? <p className="text-sm text-muted-foreground">Загрузка…</p> : null}
          {recv && !loadingRecv && recv.rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">На выбранную дату открытых сумм нет.</p>
          ) : null}
          {recv && recv.rows.length > 0 ? (
            <>
              <div className="rounded-lg border bg-card p-4 sm:max-w-xs">
                <p className="text-xs text-muted-foreground">Всего к оплате</p>
                <p className="text-2xl font-semibold tabular-nums">{formatMoneyRu(recv.total_open)}</p>
              </div>
              {recvTopChart.length > 0 ? (
                <div className="h-[300px] w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      layout="vertical"
                      data={recvTopChart}
                      margin={{ top: 8, right: 16, left: 8, bottom: 8 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 11 }} className="text-muted-foreground" tickFormatter={(v) => formatMoneyRu(v)} />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={120}
                        tick={{ fontSize: 10 }}
                        className="text-muted-foreground"
                      />
                      <Tooltip formatter={(value: number) => [formatMoneyRu(value), "Открыто"]} />
                      <Bar dataKey="amount" fill="hsl(var(--primary))" name="Дебиторка" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : null}
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Контрагент</TableHead>
                    <TableHead className="text-right">Открыто</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recv.rows.map((r) => (
                    <TableRow key={r.counterparty_id}>
                      <TableCell>{r.counterparty_name}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatMoneyRu(r.open_amount)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Результаты: маржинальность по контрагентам</CardTitle>
          <CardDescription>
            Выручка (платежи) минус расходы, привязанные к контрагенту. Период:{" "}
            {margin ? `${margin.from_date} — ${margin.to_date}` : "—"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!margin && !loadingMargin ? (
            <p className="text-sm text-muted-foreground">Нажмите «Загрузить», чтобы получить данные.</p>
          ) : null}
          {loadingMargin ? <p className="text-sm text-muted-foreground">Загрузка…</p> : null}
          {margin && !loadingMargin && margin.rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">Нет данных за период.</p>
          ) : null}
          {margin && margin.rows.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Контрагент</TableHead>
                  <TableHead className="text-right">Выручка</TableHead>
                  <TableHead className="text-right">Расходы (по контрагенту)</TableHead>
                  <TableHead className="text-right">Маржа</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {margin.rows.map((r) => (
                  <TableRow key={r.counterparty_id}>
                    <TableCell>{r.counterparty_name}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatMoneyRu(r.revenue)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatMoneyRu(r.attributed_expenses)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatMoneyRu(r.margin)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
