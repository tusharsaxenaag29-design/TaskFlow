# TaskFlow

> Collaborative Kanban project management with AI-powered task assistance.

TaskFlow is a full-stack web application that lets teams manage work on interactive Kanban boards. Members drag-and-drop tasks, track progress on a live dashboard, and optionally use Groq LLM AI to parse natural-language tasks, break goals into subtasks, and generate weekly status summaries. The AI is optional — the app runs fully without it.

---

## Features

- **Kanban boards** — Drag-and-drop tasks across columns with optimistic UI and atomic server-side position management.
- **Role-based access control** — OWNER: full project admin; MEMBER: create tasks, comment, delete own tasks.
- **AI task assistance** (requires Groq API key)
  - **Quick-Add** — Describe a task in natural language; AI returns structured fields (title, priority, column, assignee, due date).
  - **Goal Breakdown** — Decompose a milestone into 4–8 actionable subtasks with a 10-second Undo toast.
  - **Smart Suggestions** — Real-time priority and label suggestions while you type.
  - **Weekly Summary** — Executive status brief referencing only real project tasks.
- **Dashboard & Analytics** — Task counts by status, priority distribution, member workload, overdue tasks (Recharts).
- **Activity log** — Append-only, paginated audit trail of every project action.
- **PWA** — Installable on mobile and desktop, offline application shell via Service Worker.
- **Dark / Light theme** — System preference detected, user toggle persisted.
- **Security** — JWT access tokens (15 min) + rotating httpOnly refresh tokens (7 days, SHA-256 hashed in DB), Helmet, CORS, Zod validation, structured error logging.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Client** | React 18 · Vite · Tailwind CSS · Zustand · @hello-pangea/dnd · Recharts · Axios · vite-plugin-pwa |
| **Server** | Node.js 20 · Express · Prisma · PostgreSQL 15+ · Zod · JWT · bcrypt · Helmet · express-rate-limit · groq-sdk |
| **Tests** | Jest + Supertest (API · 54 tests) · Vitest + React Testing Library + axe-core (UI · 16 tests) · k6 (load) |
| **Infra** | Render (API + DB) · Vercel (client) · GitHub Actions CI |

---

## Local Development

### Prerequisites

- Node.js v20+
- PostgreSQL 15+ running locally on port 5432
- npm v9+

### Setup

```bash
# 1. Clone
git clone <repo-url>
cd TaskFlow

# 2. Create the local database
createdb -U postgres taskflow

# 3. Server
cd taskflow/server
npm install
cp .env.example .env          # fill in DATABASE_URL for local PG (see .env.example)
npx prisma generate
npx prisma migrate deploy
npm run seed:dev              # loads demo data (blocked in production)
npm run dev                   # starts on http://localhost:5000

# 4. Client (new terminal)
cd taskflow/client
npm install
cp .env.example .env          # set VITE_API_URL=http://localhost:5000/api
npm run dev                   # starts on http://localhost:5173
```

Open **http://localhost:5173**.

### Demo login (local only)

| Email | Password | Role |
|---|---|---|
| `demo@taskflow.com` | `demo1234` | Owner of *Alpha Platform*, Member of *Beta Mobile App* & *Design System* |
| `alice@taskflow.com` | `demo1234` | Member of *Alpha Platform* |
| `bob@taskflow.com` | `demo1234` | Member of *Alpha Platform* |

> These accounts are created by `npm run seed:dev`. They are not available in production and are not shown anywhere in the app UI.

---

## Environment Variables

### Server (`taskflow/server/.env`)

| Variable | Required | Default | Description |
|---|---|---|---|
| `DATABASE_URL` | Yes | — | Neon pooled connection string (`*-pooler.*?sslmode=require`) or local PG URL |
| `DIRECT_URL` | Prod only | falls back to `DATABASE_URL` | Neon direct (non-pooled) URL for Prisma migrations |
| `JWT_ACCESS_SECRET` | Yes | — | ≥ 32 random chars. In production must not contain placeholder text. |
| `JWT_REFRESH_SECRET` | Yes | — | ≥ 32 random chars. Same constraint. |
| `PORT` | No | `5000` | Express listen port |
| `CLIENT_URL` | Yes (prod) | `http://localhost:5173` | Allowed CORS origin and cookie domain |
| `NODE_ENV` | No | `development` | Set to `production` on host |
| `GROQ_API_KEY` | No | — | Groq API key. If empty, AI features return 503; rest of app works normally. |
| `GROQ_MODEL` | No | `llama-3.3-70b-versatile` | Model for parse-task, breakdown, suggest |
| `GROQ_MODEL_SUMMARY` | No | `llama-3.3-70b-versatile` | Model for weekly summary |
| `AI_ENABLED` | No | `true` | Set `false` to disable AI routes without removing the key |
| `AI_RATE_LIMIT_PER_HOUR` | No | `30` | Max AI calls per user per hour |
| `SERVE_DOCS` | No | `false` | Set `true` to expose `/api/docs/openapi.yaml` |

### Client (`taskflow/client/.env`)

| Variable | Required | Description |
|---|---|---|
| `VITE_API_URL` | Yes | Full URL to the Express API, e.g. `http://localhost:5000/api` or `https://taskflow-api.onrender.com/api` |

---

## Testing

```bash
# API integration tests (54 tests — auth, RBAC, task moves, AI mock)
cd taskflow/server
npm test

# UI unit + accessibility tests (16 tests — components, axe-core WCAG AA)
cd taskflow/client
npm test

# k6 load test (requires k6: https://k6.io)
# 20 VUs · 30 s · asserts p95 < 1 000 ms
k6 run taskflow/tests/load/k6-script.js
```

---

## Deployment

### Render (API + managed PostgreSQL)

1. Push to GitHub.
2. Create a **New Blueprint** on [Render](https://render.com) pointing to this repo — `render.yaml` configures the Node.js service and PostgreSQL 15 database automatically.
3. Set the following environment variables in the Render dashboard (secrets that cannot be in `render.yaml`):

| Variable | Notes |
|---|---|
| `DATABASE_URL` | Neon pooled connection string — or leave as the Render-managed PG URL auto-injected by the blueprint |
| `DIRECT_URL` | Neon direct connection string for `prisma migrate deploy` |
| `JWT_ACCESS_SECRET` | Generate: `openssl rand -hex 32` |
| `JWT_REFRESH_SECRET` | Generate: `openssl rand -hex 32` |
| `GROQ_API_KEY` | From [console.groq.com](https://console.groq.com) — leave empty to run without AI |
| `CLIENT_URL` | Your Vercel frontend URL, e.g. `https://taskflow.vercel.app` |
| `NODE_ENV` | `production` |

4. The build command (`render.yaml` line 7) runs `npx prisma migrate deploy` automatically — **never** `migrate dev` or `db push` in production.
5. Health check: `GET /api/health` → `{ status: "ok", ai: true|false }`.

### Vercel (client)

1. Import this repo in [Vercel](https://vercel.com).
2. Set **Root Directory** to `taskflow/client`.
3. Add environment variable `VITE_API_URL` = your production Render API URL.
4. `taskflow/client/vercel.json` handles SPA rewrites automatically.

---

## Security Notes

- **JWT** — 15-minute access tokens in memory; 7-day rotating refresh tokens stored as SHA-256 hashes in the database (`httpOnly Secure SameSite=strict` cookie). Logout and password change revoke all refresh tokens.
- **Cookies** — `Secure` + `httpOnly` + `SameSite=strict` enforced in production. `trust proxy` enabled on Render.
- **Rate limiting** — 5 login attempts/min per IP; 30 AI calls/user/hour; 5 weekly summaries/project/hour.
- **CORS** — Restricted to `CLIENT_URL` only; no wildcard in production.
- **Env validation** — On startup in `NODE_ENV=production`, the server refuses to start if `JWT_ACCESS_SECRET` or `JWT_REFRESH_SECRET` are missing, shorter than 32 characters, or contain placeholder text.
- **AI isolation** — The AI module has no Prisma access and never writes data. User text is wrapped in a delimited block; the system prompt labels it as data, not instructions.
- **Error responses** — Stack traces are never sent to the client in production; they are logged server-side only (pino-compatible structured logger).
- **Logging** — Only method, path, status, and duration are logged. Request bodies, tokens, and AI prompt text are never logged.
