import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { apiJson } from "@/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Line = { id: number; description: string; quantity: string; unit_price: string };
type Pay = { id: number; amount: string; payment_date: string; note: string | null };
type Invoice = {
  id: number;
  number: string;
  issue_date: string;
  due_date: string | null;
  status: string;
  total_amount: string;
  lines: Line[];
  payments: Pay[];
};

export function InvoiceDetailPage() {
  const { id } = useParams();
  const [inv, setInv] = useState<Invoice | null>(null);
  const [amount, setAmount] = useState("");
  const [payDate, setPayDate] = useState(() => new Date().toISOString().slice(0, 10));

  async function load() {
    if (!id) return;
    const data = await apiJson<Invoice>(`/api/invoices/${id}`);
    setInv(data);
  }

  useEffect(() => {
    void load();
  }, [id]);

  async function addPayment() {
    if (!id || !amount) return;
    await apiJson("/api/payments", {
      method: "POST",
      body: JSON.stringify({
        invoice_id: Number(id),
        amount,
        payment_date: payDate,
        note: null,
      }),
    });
    setAmount("");
    await load();
  }

  if (!inv) {
    return <p className="text-muted-foreground">Загрузка…</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <Link to="/clients/invoices" className="text-sm text-primary underline">
          ← К списку счетов
        </Link>
        <h1 className="mt-2 text-2xl font-semibold">Счёт {inv.number}</h1>
        <p className="text-muted-foreground">
          Статус: {inv.status}. Сумма: {inv.total_amount}. Дата: {inv.issue_date}
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Позиции</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Описание</TableHead>
                <TableHead>Кол-во</TableHead>
                <TableHead>Цена</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {inv.lines.map((l) => (
                <TableRow key={l.id}>
                  <TableCell>{l.description}</TableCell>
                  <TableCell>{l.quantity}</TableCell>
                  <TableCell>{l.unit_price}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Платежи</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Дата</TableHead>
                <TableHead>Сумма</TableHead>
                <TableHead>Комментарий</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {inv.payments.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>{p.payment_date}</TableCell>
                  <TableCell>{p.amount}</TableCell>
                  <TableCell>{p.note ?? "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="grid gap-3 md:grid-cols-3 md:items-end">
            <div className="space-y-1">
              <Label>Сумма платежа</Label>
              <Input value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Дата</Label>
              <Input type="date" value={payDate} onChange={(e) => setPayDate(e.target.value)} />
            </div>
            <Button onClick={() => void addPayment()}>Добавить платёж</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
