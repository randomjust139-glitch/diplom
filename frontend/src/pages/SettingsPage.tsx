import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getStoredUser } from "@/auth-storage";

const apiUrl = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000";

export function SettingsPage() {
  const user = getStoredUser();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Настройки</h1>
        <p className="text-muted-foreground">Параметры подключения и учётная запись.</p>
      </div>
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
  );
}
