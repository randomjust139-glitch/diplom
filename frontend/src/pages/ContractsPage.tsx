import { useEffect, useState } from "react";

import { apiJson } from "@/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Contract = {
  id: number;
  counterparty_id: number;
  number: string;
  title: string;
  signed_at: string | null;
  valid_from: string | null;
  valid_to: string | null;
};

type Counterparty = { id: number; name: string };

export function ContractsPage() {
  const [rows, setRows] = useState<Contract[]>([]);
  const [cps, setCps] = useState<Counterparty[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Contract | null>(null);
  const [counterpartyId, setCounterpartyId] = useState<string>("");
  const [number, setNumber] = useState("");
  const [title, setTitle] = useState("");

  async function load() {
    const [cs, cp] = await Promise.all([apiJson<Contract[]>("/api/contracts"), apiJson<Counterparty[]>("/api/counterparties")]);
    setRows(cs);
    setCps(cp);
  }

  useEffect(() => {
    void load();
  }, []);

  function startCreate() {
    setEditing(null);
    setCounterpartyId(cps[0] ? String(cps[0].id) : "");
    setNumber("");
    setTitle("");
    setOpen(true);
  }

  function startEdit(row: Contract) {
    setEditing(row);
    setCounterpartyId(String(row.counterparty_id));
    setNumber(row.number);
    setTitle(row.title);
    setOpen(true);
  }

  async function save() {
    const cid = Number(counterpartyId);
    const body = { counterparty_id: cid, number, title, signed_at: null, valid_from: null, valid_to: null };
    if (editing) {
      await apiJson(`/api/contracts/${editing.id}`, { method: "PUT", body: JSON.stringify(body) });
    } else {
      await apiJson("/api/contracts", { method: "POST", body: JSON.stringify(body) });
    }
    setOpen(false);
    await load();
  }

  async function remove(id: number) {
    if (!confirm("Удалить договор?")) return;
    await apiJson(`/api/contracts/${id}`, { method: "DELETE" });
    await load();
  }

  const cpName = (id: number) => cps.find((c) => c.id === id)?.name ?? id;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Договоры</h1>
        <div className="flex items-center gap-2">
          <Button onClick={startCreate}>Добавить</Button>
          <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editing ? "Редактирование" : "Новый договор"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 py-2">
              <div className="space-y-1">
                <Label>Контрагент</Label>
                <Select value={counterpartyId} onValueChange={setCounterpartyId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Выберите" />
                  </SelectTrigger>
                  <SelectContent>
                    {cps.map((c) => (
                      <SelectItem key={c.id} value={String(c.id)}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Номер</Label>
                <Input value={number} onChange={(e) => setNumber(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Название</Label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} />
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
      <Card>
        <CardHeader>
          <CardTitle>Список</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Номер</TableHead>
                <TableHead>Контрагент</TableHead>
                <TableHead>Название</TableHead>
                <TableHead className="text-right">Действия</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>{r.number}</TableCell>
                  <TableCell>{cpName(r.counterparty_id)}</TableCell>
                  <TableCell>{r.title}</TableCell>
                  <TableCell className="space-x-2 text-right">
                    <Button size="sm" variant="outline" onClick={() => startEdit(r)}>
                      Изменить
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => void remove(r.id)}>
                      Удалить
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
