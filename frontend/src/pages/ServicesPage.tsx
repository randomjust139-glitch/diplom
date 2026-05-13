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

type ServiceItem = {
  id: number;
  code: string;
  name: string;
  description: string | null;
  default_unit_price: string;
};

type ServicesPageProps = {
  /** Встроено в «Настройки», без крупного заголовка страницы */
  embedded?: boolean;
};

export function ServicesPage({ embedded = false }: ServicesPageProps) {
  const [rows, setRows] = useState<ServiceItem[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ServiceItem | null>(null);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("0");

  async function load() {
    const data = await apiJson<ServiceItem[]>("/api/service-items");
    setRows(data);
  }

  useEffect(() => {
    void load();
  }, []);

  function startCreate() {
    setEditing(null);
    setCode("");
    setName("");
    setDescription("");
    setPrice("0");
    setOpen(true);
  }

  function startEdit(row: ServiceItem) {
    setEditing(row);
    setCode(row.code);
    setName(row.name);
    setDescription(row.description ?? "");
    setPrice(row.default_unit_price);
    setOpen(true);
  }

  async function save() {
    if (editing) {
      await apiJson(`/api/service-items/${editing.id}`, {
        method: "PUT",
        body: JSON.stringify({
          code,
          name,
          description: description || null,
          default_unit_price: price,
        }),
      });
    } else {
      await apiJson("/api/service-items", {
        method: "POST",
        body: JSON.stringify({
          code,
          name,
          description: description || null,
          default_unit_price: price,
        }),
      });
    }
    setOpen(false);
    await load();
  }

  async function remove(id: number) {
    if (!confirm("Удалить услугу?")) return;
    await apiJson(`/api/service-items/${id}`, { method: "DELETE" });
    await load();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        {embedded ? (
          <h2 className="text-lg font-semibold tracking-tight">Номенклатура услуг</h2>
        ) : (
          <h1 className="text-2xl font-semibold">Услуги</h1>
        )}
        <div className="flex items-center gap-2">
          <Button onClick={startCreate}>Добавить</Button>
          <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editing ? "Редактирование" : "Новая услуга"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 py-2">
              <div className="space-y-1">
                <Label>Код</Label>
                <Input value={code} onChange={(e) => setCode(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Название</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Описание</Label>
                <Input value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Цена по умолчанию</Label>
                <Input value={price} onChange={(e) => setPrice(e.target.value)} />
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
                <TableHead>Код</TableHead>
                <TableHead>Название</TableHead>
                <TableHead>Цена</TableHead>
                <TableHead className="text-right">Действия</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>{r.code}</TableCell>
                  <TableCell>{r.name}</TableCell>
                  <TableCell>{r.default_unit_price}</TableCell>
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
