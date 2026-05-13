import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { apiJson } from "@/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Payment = {
  id: number;
  invoice_id: number;
  amount: string;
  payment_date: string;
  note: string | null;
};

type InvoiceSummary = { id: number; number: string };

export function PaymentsPage() {
  const [params] = useSearchParams();
  const filterInvoice = params.get("invoice_id");
  const [rows, setRows] = useState<Payment[]>([]);
  const [invoices, setInvoices] = useState<InvoiceSummary[]>([]);
  const [open, setOpen] = useState(false);
  const [invoiceId, setInvoiceId] = useState("");
  const [amount, setAmount] = useState("");
  const [payDate, setPayDate] = useState(() => new Date().toISOString().slice(0, 10));

  async function load() {
    const qs = filterInvoice ? `?invoice_id=${encodeURIComponent(filterInvoice)}` : "";
    const [pays, invs] = await Promise.all([
      apiJson<Payment[]>(`/api/payments${qs}`),
      apiJson<InvoiceSummary[]>("/api/invoices"),
    ]);
    setRows(pays);
    setInvoices(invs);
  }

  useEffect(() => {
    void load();
  }, [filterInvoice]);

  function startCreate() {
    setInvoiceId(filterInvoice ?? (invoices[0] ? String(invoices[0].id) : ""));
    setAmount("");
    setPayDate(new Date().toISOString().slice(0, 10));
    setOpen(true);
  }

  async function save() {
    await apiJson("/api/payments", {
      method: "POST",
      body: JSON.stringify({
        invoice_id: Number(invoiceId),
        amount,
        payment_date: payDate,
        note: null,
      }),
    });
    setOpen(false);
    await load();
  }

  const invLabel = (id: number) => invoices.find((i) => i.id === id)?.number ?? id;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold">Платежи</h2>
          <p className="text-sm text-muted-foreground">Оплаты по выставленным счетам.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={startCreate}>Новый платёж</Button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Платёж</DialogTitle>
              </DialogHeader>
              <div className="space-y-3 py-2">
                <div className="space-y-1">
                  <Label>Счёт</Label>
                  <Select value={invoiceId} onValueChange={setInvoiceId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Выберите" />
                    </SelectTrigger>
                    <SelectContent>
                      {invoices.map((i) => (
                        <SelectItem key={i.id} value={String(i.id)}>
                          {i.number}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Сумма</Label>
                  <Input value={amount} onChange={(e) => setAmount(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Дата</Label>
                  <Input type="date" value={payDate} onChange={(e) => setPayDate(e.target.value)} />
                </div>
              </div>
              <DialogFooter>
                <Button variant="secondary" onClick={() => setOpen(false)}>
                  Отмена
                </Button>
                <Button onClick={() => void save()}>Сохранить</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>
      {filterInvoice ? (
        <p className="text-sm text-muted-foreground">Фильтр по счёту ID {filterInvoice}</p>
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle>Список</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Счёт</TableHead>
                <TableHead>Дата</TableHead>
                <TableHead>Сумма</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>
                    <Link className="text-primary underline" to={`/clients/invoices/${r.invoice_id}`}>
                      {invLabel(r.invoice_id)}
                    </Link>
                  </TableCell>
                  <TableCell>{r.payment_date}</TableCell>
                  <TableCell>{r.amount}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
