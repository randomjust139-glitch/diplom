import { useEffect, useState } from "react";

import { apiJson } from "@/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Analyst = {
  id: number;
  full_name: string;
  grade: string;
  daily_rate: string;
  utilization_pct: string;
  placement: string;
  contract_id: number | null;
};

type ContractRow = { id: number; number: string };

const GRADE_LABEL: Record<string, string> = {
  junior: "Junior",
  middle: "Middle",
  senior: "Senior",
  lead: "Lead",
};

export function AnalystsPage() {
  const [rows, setRows] = useState<Analyst[]>([]);
  const [contracts, setContracts] = useState<ContractRow[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Analyst | null>(null);
  const [fullName, setFullName] = useState("");
  const [grade, setGrade] = useState("middle");
  const [dailyRate, setDailyRate] = useState("420");
  const [util, setUtil] = useState("70");
  const [placement, setPlacement] = useState("project");
  const [contractId, setContractId] = useState<string>("");

  async function load() {
    const [a, c] = await Promise.all([apiJson<Analyst[]>("/api/analysts"), apiJson<ContractRow[]>("/api/contracts")]);
    setRows(a);
    setContracts(c);
  }

  useEffect(() => {
    void load();
  }, []);

  function startCreate() {
    setEditing(null);
    setFullName("");
    setGrade("middle");
    setDailyRate("420");
    setUtil("70");
    setPlacement("project");
    setContractId(contracts[0] ? String(contracts[0].id) : "");
    setOpen(true);
  }

  function startEdit(row: Analyst) {
    setEditing(row);
    setFullName(row.full_name);
    setGrade(row.grade);
    setDailyRate(row.daily_rate);
    setUtil(row.utilization_pct);
    setPlacement(row.placement);
    setContractId(row.contract_id != null ? String(row.contract_id) : "");
    setOpen(true);
  }

  async function save() {
    const body = {
      full_name: fullName,
      grade,
      daily_rate: dailyRate,
      utilization_pct: util,
      placement,
      contract_id: placement === "bench" ? null : contractId ? Number(contractId) : null,
    };
    if (editing) {
      await apiJson(`/api/analysts/${editing.id}`, { method: "PUT", body: JSON.stringify(body) });
    } else {
      await apiJson("/api/analysts", { method: "POST", body: JSON.stringify(body) });
    }
    setOpen(false);
    await load();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Аналитики</h1>
          <p className="text-sm text-muted-foreground">Грейды, ставки, утилизация и закрепление за договорами.</p>
        </div>
        <Button onClick={startCreate}>Добавить</Button>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Список</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ФИО</TableHead>
                <TableHead>Грейд</TableHead>
                <TableHead className="text-right">Ставка / день</TableHead>
                <TableHead className="text-right">Утилизация %</TableHead>
                <TableHead>Размещение</TableHead>
                <TableHead>Договор</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>{r.full_name}</TableCell>
                  <TableCell>{GRADE_LABEL[r.grade] ?? r.grade}</TableCell>
                  <TableCell className="text-right tabular-nums">{r.daily_rate}</TableCell>
                  <TableCell className="text-right tabular-nums">{r.utilization_pct}</TableCell>
                  <TableCell>{r.placement === "project" ? "Проект" : "Скамейка"}</TableCell>
                  <TableCell>
                    {r.contract_id != null ? contracts.find((c) => c.id === r.contract_id)?.number ?? r.contract_id : "—"}
                  </TableCell>
                  <TableCell>
                    <Button variant="outline" size="sm" onClick={() => startEdit(r)}>
                      Изменить
                    </Button>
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
            <DialogTitle>{editing ? "Аналитик" : "Новый аналитик"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label>ФИО</Label>
              <Input value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Грейд</Label>
              <Select value={grade} onValueChange={setGrade}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="junior">Junior</SelectItem>
                  <SelectItem value="middle">Middle</SelectItem>
                  <SelectItem value="senior">Senior</SelectItem>
                  <SelectItem value="lead">Lead</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Ставка за день</Label>
              <Input value={dailyRate} onChange={(e) => setDailyRate(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Утилизация, %</Label>
              <Input value={util} onChange={(e) => setUtil(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Размещение</Label>
              <Select value={placement} onValueChange={setPlacement}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="project">Проект</SelectItem>
                  <SelectItem value="bench">Скамейка</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {placement === "project" ? (
              <div className="space-y-1">
                <Label>Договор</Label>
                <Select value={contractId} onValueChange={setContractId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Выберите" />
                  </SelectTrigger>
                  <SelectContent>
                    {contracts.map((c) => (
                      <SelectItem key={c.id} value={String(c.id)}>
                        {c.number}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}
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
