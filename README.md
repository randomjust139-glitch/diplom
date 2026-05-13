# Soft Collection — финансовые потоки (монорепозиторий)

Демонстрационный учёт договоров, счетов и платежей для контекста **ООО «Софт коллекция»** (mock-данные в сидере).

## Структура

- `backend/` — FastAPI, SQLAlchemy 2, Alembic, SQLite, JWT.
- `frontend/` — Vite, React, TypeScript, Tailwind, shadcn/ui, React Router.

## Требования

- Python 3.11+
- Node.js 20+ (для фронтенда)

## Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\activate
python -m pip install -e ".[dev]"
mkdir data 2>$null
alembic upgrade head
python -m app.seed
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Сидер сам вызывает `alembic upgrade head` перед очисткой таблиц, поэтому `python -m app.seed` можно запускать сразу после клонирования (при пустом `data/app.db`). Отдельный шаг `alembic upgrade head` всё равно полезен перед первым запуском API, если сидер не используется.

- **SQLite файл:** `backend/data/app.db` (путь задаётся в `app/config.py`, переменная окружения `DATABASE_URL`).
- При старте API выполняется `alembic upgrade head` (миграции до актуальной версии; под pytest отключено).
- **Демо-учётные записи (только для разработки):** логин `admin`, пароль `admin`; логин `user`, пароль `user`. В продакшене смените секрет JWT и отключите сидер.
- **CORS:** разрешён origin `http://localhost:5173`.

### Тесты

```powershell
cd backend
python -m pytest
```

## Frontend

```powershell
cd frontend
npm install
npm run dev
```

После обновления зависимостей обязательно выполните `npm install` (добавлен пакет `recharts` для графиков на странице «Отчёты»).

При необходимости укажите URL API: переменная `VITE_API_URL` (по умолчанию `http://127.0.0.1:8000`).

**Разделы UI:** «Обзор»; «Финансы» (журнал операций, платежи, расходы); «Клиенты» (контрагенты, договоры, счета); «Отчёты»; «Настройки» (в т.ч. номенклатура услуг). Старые прямые URL (`/invoices`, `/cashflow` и т.д.) перенаправляются на новые.

Полный сценарий работы с приложением: см. **[USER_GUIDE.md](USER_GUIDE.md)**.

### shadcn/ui

Компоненты из экосистемы shadcn (button, card, dialog, form-паттерн на Input/Label, table, select) размещены в `frontend/src/components/ui/`. Инициализация через CLI не обязательна — зависимости уже в `package.json`.

## API

- `GET /health` — без авторизации.
- `POST /api/auth/login` — JSON `{ "email": "<логин>", "password": "<пароль>" }` (поле называется `email`, в демо это строка `admin` или `user`), ответ: `access_token`, `user`.
- Остальные маршруты под `/api/...` — заголовок `Authorization: Bearer <token>`.
- **Отчёты:** `GET /api/reports/revenue`, `GET /api/reports/monthly-inflows` — query-параметры `from_date` и `to_date` (ISO `YYYY-MM-DD`); ответ содержит `series` (массив `{ "period", "amount" }`) и `total` (для выручки и помесячно). `GET /api/reports/receivables?as_of=YYYY-MM-DD` — дебиторка на дату, поле `rows` с контрагентами.

## Заметки по безопасности

Сидер и пароли `admin`/`user` предназначены **только для локальной разработки**. Перед выкладкой смените `JWT_SECRET`, пароли и отключите открытый сидинг.
