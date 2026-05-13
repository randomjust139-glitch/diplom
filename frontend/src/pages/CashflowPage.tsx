import { useEffect, useState } from "react";

import { apiJson } from "@/api";
import { DateRangeToolbar } from "@/components/DateRangeToolbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type LedgerRow = {
  entry_date: string;
  direction: string;
  amount: string;
  label: string;
  reference: string | null;
};

function defaultRange() {
  const to = new Date();
  const from = new Date();
  from.setMonth(from.getMonth() - 2);
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
}

export function CashflowPage() {
  const [{ from, to }, setRange] = useState(defaultRange);
  const [rows, setRows] = useState<LedgerRow[]>([]);

  async function load() {
    const qs = new URLSearchParams({ from_date: from, to_date: to }).toString();
    const data = await apiJson<LedgerRow[]>(`/api/cashflow/ledger?${qs}`);
    setRows(data);
  }

  useEffect(() => {
    void load();
  }, [from, to]);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold">Журнал операций</h2>
        <p className="text-sm text-muted-foreground">
          Входящие платежи по счетам и исходящие расходы в одной ленте.
        </p>
      </div>

      <DateRangeToolbar
        from={from}
        to={to}
        onFromChange={(v) => setRange((r) => ({ ...r, from: v }))}
        onToChange={(v) => setRange((r) => ({ ...r, to: v }))}
        onApply={load}
      />

      <Card>
        <CardHeader>
          <CardTitle>Операции</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Дата</TableHead>
                <TableHead>Тип</TableHead>
                <TableHead className="text-right">Сумма</TableHead>
                <TableHead>Описание</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r, i) => (
                <TableRow key={r.reference ?? String(i)}>
                  <TableCell>{r.entry_date}</TableCell>
                  <TableCell>{r.direction === "in" ? "Поступление" : "Списание"}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    <span className={r.direction === "in" ? "text-green-600" : "text-red-600"}>
                      {r.direction === "in" ? "+" : "−"}
                      {r.amount}
                    </span>
                  </TableCell>
                  <TableCell className="max-w-md truncate">{r.label}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
