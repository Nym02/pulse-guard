# PulseGuard — Website & API Uptime Monitoring

A full-stack monitoring platform that automatically checks endpoint availability, tracks response times, and helps you investigate failures through a dedicated dashboard.

**Built with:** Next.js, TypeScript, Express, PostgreSQL, Prisma, Redis and BullMQ.

---

## Table of Contents

- [Screenshots](#screenshots)
- [Features](#features)
- [System Architecture](#system-architecture)
- [Engineering Highlights](#engineering-highlights)
- [Tech Stack](#tech-stack)
- [Data Model](#data-model)
- [API Reference](#api-reference)
- [Local Setup](#local-setup)
- [Project Structure](#project-structure)
- [Testing and Verification](#testing-and-verification)
- [Roadmap](#roadmap)

---

## Screenshots

![PulseGuard monitoring dashboard](docs/screenshots/dashboard.png)

![Monitor details and check history](docs/screenshots/details.png)

> Screenshots use simulated monitoring data in the local application.

## Features

- **Automated uptime monitoring:** Schedule recurring checks at intervals from 30 seconds to 24 hours.
- **Monitoring dashboard:** Search monitors and view their UP, DOWN or pending status.
- **Response history:** Inspect HTTP status codes, latency and the latest 20 check results.
- **Manual checks:** Trigger an immediate check without consuming an automatic attempt.
- **Authentication:** Account registration, login and user-scoped monitor management.
- **Background processing:** Scheduled checks continue independently of the browser.

## System Architecture

```mermaid
flowchart TD
    UI[Next.js Dashboard] --> API[Express API]
    API --> DB[(PostgreSQL)]
    API -->|Schedule change signal| R[(Redis / BullMQ)]
    DB -->|Monitor configuration| S[Schedule Reconciliation]
    S -->|Recurring schedules| R
    R -->|Due jobs| W[Background Worker]
    W -->|Reserve automatic attempt| DB
    W --> C[Shared Check Service]
    API -->|Manual check| C
    C --> H[Validate DNS and send pinned HTTP request]
    H -->|Save status and history atomically| DB
```

### Monitoring workflow

1. A user creates a monitor with a public URL and check interval (default: 60 seconds).
2. The worker reconciles schedules against PostgreSQL at startup and checks for changes every 15 seconds.
3. BullMQ delivers due jobs to the worker, which atomically reserves an automatic attempt.
4. The shared check service validates DNS addresses and sends an HTTP request with a five-second timeout.
5. The service saves the monitor status and check history in one database transaction.
6. The dashboard refreshes its overview every 15 seconds without triggering additional checks.

**Check semantics:** HTTP 2xx is UP; non-2xx responses, DNS errors and timeouts are DOWN. Redirects are not followed. Latency includes DNS resolution and time to response headers. The detail view displays the latest 20 results, including results from before a URL edit.

## Engineering Highlights

| Challenge | Implementation |
| --- | --- |
| Concurrent monitor creation | Account-row locking and a database transaction enforce the three-monitor limit. [Controller](server/src/controllers/monitor.controller.ts) |
| Concurrent jobs exhausting the check budget | A conditional database increment atomically reserves an attempt before execution. [Service](server/src/modules/monitor/monitor.service.ts) |
| Worker restarts and missing schedules | PostgreSQL is the source of truth; reconciliation creates, updates and removes BullMQ schedules. When no monitors qualify, scans are throttled unless the Redis schedule version changes. [Scheduler](server/src/queues/monitor.scheduler.ts) |
| Server-side request forgery (SSRF) | DNS resolution rejects the entire address set if any address is non-public. The HTTP client pins its lookup to a validated address. [Resolver](server/src/modules/monitor/resolve-public-addresses.ts) · [HTTP client](server/src/modules/monitor/request-pinned.ts) |
| Inconsistent status and history | Prisma transactions update the monitor and create its check result together with the same timestamp. [Service](server/src/modules/monitor/monitor.service.ts) |
| Unauthorized access | Argon2 password hashing, signed JWTs, HttpOnly cookies, origin validation and account-scoped queries. |

### Retries and concurrency

- Workers process jobs concurrently (default: 3; configurable from 1–50).
- BullMQ permits **2 total attempts** for thrown job errors, with a fixed 5-second retry delay.
- HTTP failures, DNS errors and timeouts are recorded as DOWN results rather than retried as job failures.
- A thrown error after an attempt is reserved can consume a second automatic attempt on retry.

## Tech Stack

| Layer | Technologies |
| --- | --- |
| Frontend | Next.js 16 (App Router), React 19, TypeScript |
| UI | Tailwind CSS 4, shadcn/ui, Base UI, Lucide React |
| Backend | Node.js, Express 5, TypeScript, Zod |
| Database | PostgreSQL, Prisma 7 |
| Queues and scheduling | Redis, BullMQ, ioredis |
| Authentication | JWT, Argon2, HttpOnly cookies |
| Tooling | npm, ESLint, TypeScript, Nodemon, Node.js test runner |

## Data Model

```mermaid
erDiagram
    USER ||--o{ MONITOR : owns
    MONITOR ||--o{ CHECK_RESULT : records
```

- **User:** Account and authentication information.
- **Monitor:** Target URL, check interval, automatic usage and latest status.
- **CheckResult:** Availability, HTTP status code, response latency and timestamp.

[Prisma schema](server/prisma/schema.prisma)

## API Reference

Base URL: `http://localhost:4000/api/v1`

Protected endpoints accept the `pulseguard_access` session cookie or a bearer token.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/auth/register` | Register |
| POST | `/auth/login` | Sign in |
| GET | `/auth/me` | Current user |
| POST | `/auth/logout` | Sign out |
| GET / POST | `/monitors` | List or create monitors |
| GET / PATCH / DELETE | `/monitors/:id` | Read, update or delete |
| POST | `/monitors/:id/check` | Run a manual check |
| GET | `/monitors/:id/checks` | Retrieve recent check history |
| GET | `/health/live` | API liveness |
| GET | `/health/ready` | PostgreSQL readiness |

Example monitor creation request:

```json
{
  "name": "Storefront",
  "url": "https://example.com",
  "intervalSeconds": 60
}
```

Success: HTTP `201`. Monitor limit reached: HTTP `409`.

## Local Setup

### 1. Prerequisites

- Node.js 24 and npm
- PostgreSQL
- Redis

### 2. Install dependencies

Run from the repository root in PowerShell:

```powershell
cd server
npm ci
Copy-Item .env.example .env -NoClobber

cd ../frontend
npm ci
Copy-Item .env.example .env.local -NoClobber
cd ..
```

Keep existing environment files if already configured.

### 3. Configure environment variables

**Server — `server/.env`**

```dotenv
DATABASE_URL=postgresql://user:password@localhost:5432/pulseguard
REDIS_URL=redis://localhost:6379
JWT_SECRET=replace-with-a-random-secret
FRONTEND_ORIGIN=http://localhost:3000
COOKIE_SAME_SITE=lax
MONITOR_WORKER_CONCURRENCY=3
```

Generate a JWT secret:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

**Frontend — `frontend/.env.local`**

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:4000
```

### 4. Prepare the database

Create the PostgreSQL database, then run:

```powershell
cd server
npx prisma migrate deploy
npm run db:generate
```

### 5. Start the application

Run each command in a separate terminal from its specified directory.

| Process | Directory | Command |
| --- | --- | --- |
| API | `server` | `npm run dev` |
| Background worker | `server` | `npm run worker` |
| Frontend | `frontend` | `npm run dev` |

Open [http://localhost:3000](http://localhost:3000), register, create a monitor and run a manual check.

### Production notes

- Deploy the API and background worker as separate processes sharing PostgreSQL and Redis.
- Build the server with `npm run build`; start with `node dist/index.js` and `node dist/workers/monitor.worker.js`.
- Build and start the frontend with `npm run build` and `npm start`.
- Set the frontend API URL before building, configure the exact frontend origin, and use HTTPS with `NODE_ENV=production`.
- Cross-site session cookies require `COOKIE_SAME_SITE=none` and HTTPS.

## Project Structure

```text
frontend/
  app/                     # Pages and routes
  components/dashboard/    # Monitoring UI
  lib/                     # Typed API client
server/
  prisma/                  # Schema and migrations
  src/
    controllers/           # API handlers
    modules/               # Authentication and monitoring logic
    queues/                # BullMQ and schedule reconciliation
    workers/               # Background job execution
```

## Testing and Verification

| Directory | Command |
| --- | --- |
| server | `npm run test:auth` |
| server | `npm run build` |
| frontend | `npm run lint` |
| frontend | `npm run build` |

If scheduled checks stop while manual checks still work, inspect the attempt budget, worker logs and Redis connection. The readiness endpoint checks PostgreSQL only.

## Roadmap

- Incident grouping, notifications and notification retries.
- SSL/TLS certificate monitoring: track certificate expiration dates and send advance alerts before certificates expire.
- Email verification and password recovery.
- Check-history retention, cleanup and database recovery.
- Reliability tests for worker restarts, Redis outages, concurrent checks and stale results after URL updates.

See the [backend roadmap](frontend/doc/PulseGuard_Backend_Foundation_Neon_v0.3.md) for more details.
