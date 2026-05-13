import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { apiJson } from "@/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type InvoiceSummary = {
  id: number;
  contract_id: number;
  number: string;
  issue_date: string;
  due_date: string | null;
  status: string;
  total_amount: string;
};

type Contract = { id: number; number: string; title: string };

export function InvoicesPage() {
  const [rows, setRows] = useState<InvoiceSummary[]>([]);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [open, setOpen] = useState(false);
  const [contractId, setContractId] = useState("");
  const [number, setNumber] = useState("");
  const [issueDate, setIssueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [desc, setDesc] = useState("Услуга");
  const [qty, setQty] = useState("1");
  const [price, setPrice] = useState("1000");

  async function load() {
    const [inv, cs] = await Promise.all([apiJson<InvoiceSummary[]>("/api/invoices"), apiJson<Contract[]>("/api/contracts")]);
    setRows(inv);
    setContracts(cs);
  }

  useEffect(() => {
    void load();
  }, []);

  function startCreate() {
    setContractId(contracts[0] ? String(contracts[0].id) : "");
    setNumber(`INV-${Date.now()}`);
    setIssueDate(new Date().toISOString().slice(0, 10));
    setDesc("Услуга");
    setQty("1");
    setPrice("1000");
    setOpen(true);
  }

  async function save() {
    await apiJson("/api/invoices", {
      method: "POST",
      body: JSON.stringify({
        contract_id: Number(contractId),
        number,
        issue_date: issueDate,
        due_date: null,
        lines: [
          {
            service_item_id: null,
            description: desc,
            quantity: qty,
            unit_price: price,
          },
        ],
      }),
    });
    setOpen(false);
    await load();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Счета</h1>
        <div className="flex items-center gap-2">
          <Button onClick={startCreate}>Новый счёт</Button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Новый счёт</DialogTitle>
              </DialogHeader>
              <div className="space-y-3 py-2">
                <div className="space-y-1">
                  <Label>Договор</Label>
                  <Select value={contractId} onValueChange={setContractId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Выберите" />
                    </SelectTrigger>
                    <SelectContent>
                      {contracts.map((c) => (
                        <SelectItem key={c.id} value={String(c.id)}>
                          {c.number} — {c.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Номер счёта</Label>
                  <Input value={number} onChange={(e) => setNumber(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Дата выставления</Label>
                  <Input type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Описание строки</Label>
                  <Input value={desc} onChange={(e) => setDesc(e.target.value)} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label>Кол-во</Label>
                    <Input value={qty} onChange={(e) => setQty(e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label>Цена</Label>
                    <Input value={price} onChange={(e) => setPrice(e.target.value)} />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="secondary" onClick={() => setOpen(false)}>
                  Отмена
                </Button>
                <Button onClick={() => void save()}>Создать</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Список</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Номер</TableHead>
                <TableHead>Дата</TableHead>
                <TableHead>Статус</TableHead>
                <TableHead>Сумма</TableHead>
                <TableHead className="text-right">Детали</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>{r.number}</TableCell>
                  <TableCell>{r.issue_date}</TableCell>
                  <TableCell>{r.status}</TableCell>
                  <TableCell>{r.total_amount}</TableCell>
                  <TableCell className="text-right">
                    <Button asChild size="sm" variant="outline">
                      <Link to={`/clients/invoices/${r.id}`}>Открыть</Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
