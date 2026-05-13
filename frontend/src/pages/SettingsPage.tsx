import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getStoredUser } from "@/auth-storage";
import { ServicesPage } from "@/pages/ServicesPage";

const apiUrl = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000";

type SettingsTab = "general" | "services";

export function SettingsPage() {
  const user = getStoredUser();
  const [tab, setTab] = useState<SettingsTab>("general");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Настройки</h1>
        <p className="text-muted-foreground">Учётная запись и справочники, используемые при выставлении счетов.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant={tab === "general" ? "default" : "outline"} onClick={() => setTab("general")}>
          Общие
        </Button>
        <Button type="button" size="sm" variant={tab === "services" ? "default" : "outline"} onClick={() => setTab("services")}>
          Номенклатура услуг
        </Button>
      </div>

      {tab === "general" ? (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Пользователь</CardTitle>
              <CardDescription>Текущая сессия</CardDescription>
            </CardHeader>
            <CardContent className="text-sm">
              <p>
                <span className="text-muted-foreground">Логин:</span> {user?.email}
              </p>
              <p>
                <span className="text-muted-foreground">Роль:</span> {user?.role}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>API</CardTitle>
              <CardDescription>Базовый URL задаётся переменной окружения при сборке фронтенда</CardDescription>
            </CardHeader>
            <CardContent>
              <code className="rounded bg-muted px-2 py-1 text-sm">{apiUrl}</code>
            </CardContent>
          </Card>
        </div>
      ) : (
        <ServicesPage embedded />
      )}
    </div>
  );
}
