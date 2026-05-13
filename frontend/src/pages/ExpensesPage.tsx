import { useEffect, useState } from "react";

import { apiJson } from "@/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Expense = {
  id: number;
  category: string;
  description: string;
  amount: string;
  expense_date: string;
  note: string | null;
  counterparty_id: number | null;
};

type Cp = { id: number; name: string };

export function ExpensesPage() {
  const [rows, setRows] = useState<Expense[]>([]);
  const [cps, setCps] = useState<Cp[]>([]);
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState("ФОТ");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [expDate, setExpDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [cpId, setCpId] = useState<string>("__none__");

  async function load() {
    const [e, c] = await Promise.all([apiJson<Expense[]>("/api/expenses"), apiJson<Cp[]>("/api/counterparties")]);
    setRows(e);
    setCps(c);
  }

  useEffect(() => {
    void load();
  }, []);

  function startCreate() {
    setCategory("ФОТ");
    setDescription("");
    setAmount("");
    setExpDate(new Date().toISOString().slice(0, 10));
    setCpId("__none__");
    setOpen(true);
  }

  async function save() {
    await apiJson("/api/expenses", {
      method: "POST",
      body: JSON.stringify({
        category,
        description,
        amount,
        expense_date: expDate,
        note: null,
        counterparty_id: cpId === "__none__" ? null : Number(cpId),
      }),
    });
    setOpen(false);
    await load();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold">Расходы</h2>
          <p className="text-sm text-muted-foreground">Статьи затрат; при необходимости привязка к контрагенту.</p>
        </div>
        <Button onClick={startCreate}>Новый расход</Button>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Журнал</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Дата</TableHead>
                <TableHead>Категория</TableHead>
                <TableHead>Описание</TableHead>
                <TableHead className="text-right">Сумма</TableHead>
                <TableHead>Контрагент</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>{r.expense_date}</TableCell>
                  <TableCell>{r.category}</TableCell>
                  <TableCell className="max-w-xs truncate">{r.description}</TableCell>
                  <TableCell className="text-right tabular-nums">{r.amount}</TableCell>
                  <TableCell>
                    {r.counterparty_id != null ? cps.find((c) => c.id === r.counterparty_id)?.name ?? r.counterparty_id : "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Расход</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label>Категория</Label>
              <Input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="ФОТ, Аренда, …" />
            </div>
            <div className="space-y-1">
              <Label>Описание</Label>
              <Input value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Сумма</Label>
              <Input value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Дата</Label>
              <Input type="date" value={expDate} onChange={(e) => setExpDate(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Контрагент (опционально)</Label>
              <Select value={cpId} onValueChange={setCpId}>
                <SelectTrigger>
                  <SelectValue placeholder="Нет" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Нет</SelectItem>
                  {cps.map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
  );
}
