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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Counterparty = { id: number; name: string; inn: string | null; notes: string | null };

export function CounterpartiesPage() {
  const [rows, setRows] = useState<Counterparty[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Counterparty | null>(null);
  const [name, setName] = useState("");
  const [inn, setInn] = useState("");
  const [notes, setNotes] = useState("");

  async function load() {
    const data = await apiJson<Counterparty[]>("/api/counterparties");
    setRows(data);
  }

  useEffect(() => {
    void load();
  }, []);

  function startCreate() {
    setEditing(null);
    setName("");
    setInn("");
    setNotes("");
    setOpen(true);
  }

  function startEdit(row: Counterparty) {
    setEditing(row);
    setName(row.name);
    setInn(row.inn ?? "");
    setNotes(row.notes ?? "");
    setOpen(true);
  }

  async function save() {
    if (editing) {
      await apiJson(`/api/counterparties/${editing.id}`, {
        method: "PUT",
        body: JSON.stringify({ name, inn: inn || null, notes: notes || null }),
      });
    } else {
      await apiJson("/api/counterparties", {
        method: "POST",
        body: JSON.stringify({ name, inn: inn || null, notes: notes || null }),
      });
    }
    setOpen(false);
    await load();
  }

  async function remove(id: number) {
    if (!confirm("Удалить контрагента?")) return;
    await apiJson(`/api/counterparties/${id}`, { method: "DELETE" });
    await load();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Контрагенты</h1>
        <div className="flex items-center gap-2">
          <Button onClick={startCreate}>Добавить</Button>
          <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editing ? "Редактирование" : "Новый контрагент"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 py-2">
              <div className="space-y-1">
                <Label>Название</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>ИНН</Label>
                <Input value={inn} onChange={(e) => setInn(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Заметки</Label>
                <Input value={notes} onChange={(e) => setNotes(e.target.value)} />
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
                <TableHead>ID</TableHead>
                <TableHead>Название</TableHead>
                <TableHead>ИНН</TableHead>
                <TableHead className="text-right">Действия</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>{r.id}</TableCell>
                  <TableCell>{r.name}</TableCell>
                  <TableCell>{r.inn ?? "—"}</TableCell>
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
