import { useEffect, useState } from "react";

import { apiJson } from "@/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Движение средств</h1>
          <p className="text-sm text-muted-foreground">Поступления от клиентов и расходы компании в хронологии.</p>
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
            Показать
          </Button>
        </div>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Журнал операций</CardTitle>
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
                <TableRow key={`${r.reference ?? i}`}>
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
