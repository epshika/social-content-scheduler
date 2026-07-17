# Social Content Automation Scheduler

A workspace tool where teams compose posts, connect (mock) social accounts, schedule content, and track background publish jobs in real time.

Built as a practical, portfolio-grade fullstack project — not a generic dashboard. It combines UI workflow (calendar + list views, media upload, drafts) with real backend responsibility (OAuth-style mock connections, a Redis-backed job queue, retries with exponential backoff, and realtime status updates over WebSockets).

**Category:** Fullstack · **Difficulty:** Intermediate+ · **Data:** MongoDB + Redis

---

## Why this project isn't a generic CRUD dashboard

Most "scheduler" side-projects are a form and a table. This one forces you to handle the same problems a real social-media tool (Buffer, Hootsuite, Later) has to solve:

- Posts don't publish instantly — they go through a **queue**, and queues fail. Jobs are retried with exponential backoff and every attempt is logged.
- A post can be scheduled for **multiple accounts** at once, and each one succeeds or fails independently.
- Status has to update **live** in the UI without a page refresh (Socket.IO), because "did it actually post?" is the whole point of the product.
- Access is **workspace-scoped RBAC** (Owner / Admin / Member / Viewer) — a Viewer can watch the calendar but can't touch a draft.

## Stack

| Layer | Choice |
|---|---|
| Frontend | Next.js 14 (App Router) + Tailwind CSS |
| Backend | Node.js + Express |
| Database | MongoDB (Mongoose) |
| Queue | Redis + BullMQ |
| Realtime | Socket.IO |
| Auth | JWT access + refresh tokens, bcrypt password hashing |
| File upload | Multer (local disk storage, swappable for S3/R2) |

The backend framework is intentionally swappable — NestJS, FastAPI, or Spring Boot would all work here. What matters is the responsibility: auth, RBAC, queues, and realtime status, not the exact framework.

## Features

**Workspaces & RBAC**
- Create a workspace, invite teammates by email, assign roles (Owner, Admin, Member, Viewer)
- Role-gated UI and API — Viewers get read-only access everywhere

**Social accounts (mocked)**
- "Connect" a mock Twitter/Instagram/LinkedIn account via a simulated OAuth handshake
- Each connected account is scoped to the workspace, not the user

**Compose & schedule**
- Draft → Scheduled → Published/Failed lifecycle
- Upload media (images), pick one or more connected accounts, pick a publish time
- Calendar view and list view of all posts, filterable by status and account

**Background publishing**
- Scheduled posts are enqueued as BullMQ jobs and picked up by a separate worker process
- Simulated publish failures are retried automatically with exponential backoff
- Every job transition (queued → processing → published/failed) is written to an audit log and pushed to the browser over Socket.IO

## Project structure

```
social-content-scheduler/
├── backend/                 # Express API + BullMQ worker
│   ├── src/
│   │   ├── config/          # Mongo + Redis connections
│   │   ├── models/          # User, Workspace, Membership, SocialAccount, Post, AuditLog
│   │   ├── middleware/      # auth, RBAC guards, multer upload
│   │   ├── routes/          # auth, workspaces, accounts, posts, media
│   │   ├── queues/          # BullMQ queue definitions
│   │   ├── workers/         # publish worker (run as its own process)
│   │   └── sockets/         # Socket.IO job-status broadcaster
│   └── server.js
├── frontend/                 # Next.js dashboard
│   ├── app/
│   └── components/
├── docker-compose.yml         # Mongo + Redis for local dev
└── README.md
```

## Running it locally

**1. Start Mongo + Redis**
```bash
docker compose up -d
```

**2. Backend**
```bash
cd backend
cp .env.example .env
npm install
npm run dev        # API server, http://localhost:4000
npm run worker      # in a second terminal — the publish worker
```

**3. Frontend**
```bash
cd frontend
cp .env.local.example .env.local
npm install
npm run dev         # http://localhost:3000
```

Sign up, create a workspace, connect a mock social account, and schedule a post — you'll see it move from **Scheduled → Publishing → Published** live on the dashboard as the worker processes the queued job.

## What this project demonstrates

- JWT access/refresh rotation and workspace-scoped RBAC
- Modeling multi-tenant data (users, orgs, memberships, roles)
- Designing a job queue with retries instead of a synchronous "fake publish" button
- Realtime UI updates driven by backend events, not polling
- Media upload handling and validation
- Structuring a fullstack repo with a clean API/worker/frontend separation

## License

MIT — built as a learning/portfolio project.
