# TaskFlow - AI-Assisted Team Kanban Board

TaskFlow is a collaborative project management and Kanban system featuring AI assistance powered by Groq LLMs. Built with Node.js, Express, PostgreSQL, Prisma, React, Vite, and Tailwind CSS.

---

## 🚀 Features

- **Interactive Kanban Board**: Drag-and-drop tasks across columns with optimistic UI updates and instant server-side rollback on error.
- **Accessibility First**: WCAG AA contrast compliant, accessible form labels, keyboard navigation, and "Move to..." card shortcuts for screen readers.
- **Role-Based Access Control (RBAC)**:
  - **OWNER**: Full administrative privileges over projects, columns, members, labels, and all tasks.
  - **MEMBER**: Create tasks, move cards, comment, and delete only tasks they authored.
- **Atomic Position Management**: Concurrent card reordering within single Prisma database transactions.
- **Isolated AI Module (Groq LLM)**:
  - **Quick-Add (`/ai/parse-task`)**: Natural language to structured tasks with priority, column, assignee matching, and relative date calculation.
  - **Goal Breakdown (`/ai/breakdown`)**: Decomposes high-level milestones into 4–8 actionable subtasks with a 10-second Undo toast.
  - **Smart Suggestions (`/ai/suggest`)**: Real-time debounce priority and project-scoped label suggestions.
  - **Weekly Summary (`/ai/summary`)**: Executive status briefings with validated project task references.
  - **Safe Design**: Strict JSON schema output guards, prompt-injection isolation, rate limiting (30/user/hr), and graceful fallback to manual task creation if AI is offline or disabled.
- **Progressive Web App (PWA)**: Offline application shell, installable on mobile and desktop via Service Worker.

---

## 🛠️ Technology Stack

### Client
- **Framework**: React 18 + Vite
- **Styling**: Tailwind CSS (Light / Dark theme support)
- **State Management**: Zustand
- **Drag and Drop**: `@hello-pangea/dnd`
- **Charts**: Recharts
- **HTTP Client**: Axios with automatic in-memory token refresh rotation
- **PWA**: `vite-plugin-pwa`

### Server
- **Runtime**: Node.js 20 (ES Modules)
- **Framework**: Express
- **Database & ORM**: PostgreSQL 15+ & Prisma
- **Validation**: Zod
- **Security**: Helmet, CORS, bcrypt, JWT (15-min access token + 7-day SHA-256 hashed rotating refresh token in `httpOnly` cookie)
- **Rate Limiting**: `express-rate-limit` (5 logins/min, 30 AI requests/hr, 5 summaries/hr)
- **AI Engine**: `groq-sdk` (`llama-3.3-70b-versatile`)

---

## 📋 Prerequisites

- **Node.js**: v20.x or later
- **PostgreSQL**: v15.x or later
- **npm**: v9.x or later
- **Groq API Key** *(Optional - task management operates fully without AI)*

---

## ⚡ Quick Start & Installation

Follow these exact steps from Section 12 of the documentation to run the project from a fresh clone:

### 1. Database Setup
Ensure PostgreSQL is running locally on port `5432`:
```bash
# Verify PostgreSQL is active and create database
createdb -U postgres taskflow
```

### 2. Server Setup & Database Migration
```bash
cd taskflow/server

# Install dependencies
npm install

# Configure environment variables
cp .env.example .env

# Generate Prisma client and run initial migration
npx prisma generate
npx prisma migrate deploy

# Seed database with demo accounts, projects, and tasks
node prisma/seed.js

# Start backend server (runs on http://localhost:5000)
npm run dev
```

### 3. Client Setup & Launch
Open a new terminal session:
```bash
cd taskflow/client

# Install dependencies
npm install

# Configure environment variables
cp .env.example .env

# Start frontend application (runs on http://localhost:5173)
npm run dev
```

Visit **http://localhost:5173** in your browser.

---

## 🔑 Demo Account Credentials

The database seed provides pre-configured projects, columns, tasks, labels, and activity:

| Role | Email | Password | Access |
|---|---|---|---|
| **Demo User** | `demo@taskflow.com` | `demo1234` | Owner of *Alpha Platform*, Member of *Beta Mobile App* & *Design System* |
| **Team Member** | `alice@taskflow.com` | `demo1234` | Member of *Alpha Platform* |
| **Team Member** | `bob@taskflow.com` | `demo1234` | Member of *Alpha Platform* |

> 💡 *Click the **"GLA Demo Account"** quick-fill button on the login screen to sign in instantly.*

---

## ⚙️ Environment Variables

### Server (`taskflow/server/.env`)

| Variable | Required | Default / Example | Description |
|---|---|---|---|
| `DATABASE_URL` | Yes | `postgresql://postgres:postgres@localhost:5432/taskflow` | PostgreSQL connection URL |
| `JWT_ACCESS_SECRET` | Yes | `min-32-character-random-secret` | Secret for 15-minute access JWT |
| `JWT_REFRESH_SECRET` | Yes | `min-32-character-random-secret` | Secret for rotating refresh JWT |
| `PORT` | No | `5000` | Express server port |
| `CLIENT_URL` | No | `http://localhost:5173` | Allowed origin for CORS & cookie credentials |
| `GROQ_API_KEY` | No | `gsk_...` | Groq API key for AI features |
| `GROQ_MODEL` | No | `llama-3.3-70b-versatile` | Model for parsing, breakdown, suggestions |
| `GROQ_MODEL_SUMMARY` | No | `llama-3.3-70b-versatile` | Model for project weekly summaries |
| `AI_ENABLED` | No | `true` | Toggle AI features (returns 503 if false) |
| `AI_RATE_LIMIT_PER_HOUR`| No | `30` | Max AI requests per user per hour |

### Client (`taskflow/client/.env`)

| Variable | Required | Default / Example | Description |
|---|---|---|---|
| `VITE_API_URL` | Yes | `http://localhost:5000/api` | Base URL for backend Express API |

---

## 🧪 Testing Suite

### 1. Server API & Security Tests (Jest + Supertest)
Runs 54 automated integration tests covering authentication, token rotation, project & task RBAC (every protected route has a 403 test), concurrent card moves, and AI mock validation:
```bash
cd taskflow/server
npm test
```

### 2. Client Unit & Accessibility Tests (Vitest + React Testing Library + axe-core)
Runs 16 component tests including drag-and-drop rendering, task creation/editing modal, AI dialogs, filter toolbar, and automated WCAG AA axe accessibility audits on Login, Board, and Dashboard:
```bash
cd taskflow/client
npm test
```

### 3. k6 Load Testing
Simulates 20 Virtual Users over 30 seconds testing board loading, task listing, and stats aggregation under load (asserting p95 < 1000ms):
```bash
# Requires k6 installed: https://k6.io
k6 run taskflow/tests/load/k6-script.js
```

---

## 📦 Project Structure

```
TaskFlow/
├── .github/
│   └── workflows/
│       └── ci.yml             # GitHub Actions CI (lint, audit, migrations, API & UI tests)
├── docs/
│   ├── ASSUMPTIONS.md         # Documented design decisions and assumptions
│   ├── openapi.yaml           # OpenAPI 3.0 API Specification
│   ├── TaskFlow_Full_Project_Documentation.pdf
│   └── TaskFlow_Project_Synopsis.pdf
├── render.yaml                # Render Blueprint (Web service + PostgreSQL database)
├── taskflow/
│   ├── client/                # React + Vite Frontend
│   │   ├── public/            # PWA icons & manifest assets
│   │   ├── src/
│   │   │   ├── components/    # Reusable UI (Column, TaskCard, TaskModal, QuickAddBar, etc.)
│   │   │   ├── hooks/         # Custom hooks (useBoardDnd, useSuggestions, useTheme)
│   │   │   ├── pages/         # Views (Login, Signup, Projects, Board, Dashboard, Activity)
│   │   │   ├── store/         # Zustand stores (auth, project, AI, theme, toast)
│   │   │   └── services/      # Axios API client with 401 token refresh queue
│   │   ├── vercel.json        # Vercel deployment rewrite rules
│   │   └── vite.config.js     # Vite + PWA + Vitest config
│   ├── server/                # Express + Prisma Backend
│   │   ├── prisma/
│   │   │   ├── schema.prisma  # 9 PostgreSQL tables, enums, cascades, indexes
│   │   │   ├── migrations/    # Versioned SQL migrations
│   │   │   └── seed.js        # Realistic demo seed data
│   │   ├── src/
│   │   │   ├── ai/            # Isolated Groq AI module (guard, prompts, context builder)
│   │   │   ├── controllers/   # Express route handlers
│   │   │   ├── middleware/    # auth, requireRole, validate (Zod), rateLimit, errorHandler
│   │   │   ├── routes/        # Modular API routes
│   │   │   └── app.js         # Central Express application config
│   └── tests/
│       ├── ai-fixtures/       # Recorded Groq responses for deterministic tests
│       ├── api/               # Supertest API suites (auth, projects/tasks, AI)
│       └── load/              # k6 load test script (20 VUs, p95 < 1s)
└── README.md
```

---

## 🚢 Production Deployment

### Backend on Render
1. Push this repository to GitHub.
2. In [Render](https://render.com), create a new **Blueprint** and select this repository.
3. Render reads `render.yaml`, spins up a PostgreSQL 15 database, applies Prisma migrations, and deploys the Node.js API with health checks enabled at `/api/health`.

### Frontend on Vercel
1. In [Vercel](https://vercel.com), import this repository.
2. Set root directory to `taskflow/client`.
3. Set environment variable `VITE_API_URL` to your production Render API URL (e.g. `https://taskflow-api.onrender.com/api`).
4. Vercel automatically applies SPA rewrites from `taskflow/client/vercel.json`.
