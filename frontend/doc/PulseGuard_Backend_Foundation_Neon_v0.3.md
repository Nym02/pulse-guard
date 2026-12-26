# PulseGuard — Backend Foundation & Practical Learning Guide

**Version:** 0.3 — Neon and single-deployment revision | **Status:** Implementation guide / untested reference | **Goal:** Learn backend engineering and launch a small monitoring product incrementally.

This guide implements the foundation of V0.1, not the entire PRD/SRS/SDD. The first milestone is a working REST API for authentication, owner-only companies and monitor configuration. The next milestone adds scheduled HTTP checks, incident transitions and Discord alerts. Do not expose the monitoring worker publicly until the launch security gates are satisfied.

## 1. Roadmap and stack

| Step | Implementation | Learning |
|---|---|---|
| 1 | Node.js, npm, TypeScript | Runtime, modules, scripts, compilation |
| 2 | Hosted PostgreSQL, optional Redis | TLS, cloud networking, credentials |
| 3 | Prisma schema and migrations | SQL, relationships, constraints, indexes |
| 4 | Express application | HTTP, middleware, routing, lifecycle |
| 5 | Validation, errors and logs | Runtime safety, observability |
| 6 | Authentication | Argon2id, sessions, cookies, CSRF |
| 7 | Company module | CRUD, tenant isolation, authorization |
| 8 | Monitor module | REST API design, nested routes |
| 9 | Tests and build | Unit/integration testing, debugging |
| 10 | Monitoring engine (next phase) | HTTP scheduling, concurrency, retries; BullMQ lab |
| 11 | Deployment (after launch gates) | Free hosting, HTTPS, backups, CI/CD |

Stack: Node.js 24 LTS, Express 5, TypeScript 5.9, Prisma 6.19.3 (compatibility baseline), Zod, Argon2id, Pino, Vitest, Supertest. Hosted PostgreSQL: Neon Free. Frontend: React + Vite + TypeScript. Frontend and Express backend share one Render Free web service. Scheduling: cron-job.org. Redis: optional Upstash Free; BullMQ is a local learning lab, not a required live worker. Docker is optional. No paid plans, domains, trials requiring payment or automatic upgrades. Free quotas and provider terms can change; suspend features rather than incur costs.

## 2. Architecture and files

Modular monolith: HTTP request → middleware → route → controller → service → Prisma → PostgreSQL. Controllers translate HTTP input/output; services own business logic and authorization. Shared infrastructure clients are reused per process. The first hosted release uses a protected scheduled HTTP batch endpoint. Independent BullMQ workers are a later/local learning exercise. No generic repositories, microservices or dependency injection framework initially.

```text
pulseguard/
├── apps/
│   ├── web/                          # React/Vite, later; dist served by Express
│   └── server/
│       ├── prisma/
│       │   ├── schema.prisma
│       │   ├── migrations/           # generated
│       │   └── seed.ts               # optional, later
│       ├── src/
│       │   ├── config/env.ts
│       │   ├── entrypoints/api.ts
│       │   ├── lib/
│       │   │   ├── prisma.ts
│       │   │   └── logger.ts
│       │   ├── middleware/
│       │   │   ├── authenticate.ts
│       │   │   ├── validate.ts
│       │   │   ├── csrf.ts
│       │   │   ├── error-handler.ts
│       │   │   └── not-found.ts
│       │   ├── modules/
│       │   │   ├── auth/
│       │   │   │   ├── auth.schema.ts
│       │   │   │   ├── auth.service.ts
│       │   │   │   ├── auth.controller.ts
│       │   │   │   └── auth.routes.ts
│       │   │   ├── company/
│       │   │   │   ├── company.schema.ts
│       │   │   │   ├── company.service.ts
│       │   │   │   ├── company.controller.ts
│       │   │   │   └── company.routes.ts
│       │   │   ├── monitor/
│       │   │   │   ├── monitor.schema.ts
│       │   │   │   ├── monitor.service.ts
│       │   │   │   ├── monitor.controller.ts
│       │   │   │   └── monitor.routes.ts
│       │   │   └── health/health.routes.ts
│       │   ├── shared/errors/app-error.ts
│       │   ├── shared/utils/session-token.ts
│       │   ├── types/express.d.ts
│       │   ├── routes/index.ts
│       │   └── app.ts
│       ├── tests/unit/session-token.test.ts
│       ├── tests/integration/health.test.ts
│       ├── .env
│       ├── .env.example
│       ├── package.json
│       └── tsconfig.json
├── docs/                            # PRD, SRS, SDD, this guide
├── compose.yaml                     # optional local queue lab
├── .gitignore
└── README.md
```

Later files: `lib/redis.ts`, `entrypoints/worker.ts`, `entrypoints/scheduler.ts`, `queues/monitor.queue.ts`, `queues/notification.queue.ts`, `jobs/monitor.scheduler.ts`, `jobs/monitor.processor.ts`, incident and notification modules, optional Dockerfile for local labs. Do not create empty abstractions now.

## 3. Hosted PostgreSQL setup (Neon Free)

Install Node.js 24, Git, VS Code, Postman/Bruno and optionally DBeaver. Docker is not required for the foundation.

1. Visit https://console.neon.tech/ and choose the Free plan; do not upgrade or enable paid services.
2. Create `pulseguard-prod` and `pulseguard-dev` projects, preferably in a region near Render. Use an additional disposable `pulseguard-test` project for tests and a separate disposable database or project for migration shadow work. Projects are isolated and have individual compute allowances; account-wide limits still apply. Use schema-only or synthetic data in nonproduction.
3. In each project's Connect dialog select the appropriate database and role. Copy both the pooled connection (hostname containing `-pooler`) and direct connection. Keep passwords private. Use a restricted runtime role and separate migration role where feasible, granting only required schema/table privileges.
4. Configure the development environment with the following placeholders. Preserve the provider's TLS settings and verify certificate handling; never disable verification. URL-encode credentials.

```dotenv
DATABASE_URL="postgresql://USER:PASSWORD@DEV-POOLER-HOST/neondb?sslmode=require&sslaccept=strict&connection_limit=3&connect_timeout=15"
DIRECT_URL="postgresql://MIGRATION_USER:PASSWORD@DEV-DIRECT-HOST/neondb?sslmode=require&sslaccept=strict&connect_timeout=15"
SHADOW_DATABASE_URL="postgresql://SHADOW_USER:PASSWORD@SHADOW-DIRECT-HOST/neondb?sslmode=require&sslaccept=strict"
```

`DATABASE_URL` handles runtime queries through the pooler. `DIRECT_URL` handles Prisma 6 migration operations. The shadow database is disposable and must never contain production or development records. Use `prisma migrate dev` only in development; use `prisma migrate deploy` against test and production. If permissions prevent shadow creation, use the dedicated shadow URL or a disposable local migration database. For deployed tooling, supply an isolated shadow URL if required by the pinned Prisma version; production migrations never use it. In DBeaver use the direct host, database, role and password with TLS verification. Run `SELECT current_database(), current_user, version();`.

Neon Free currently offers 100 projects, 100 CU-hours per project/month, 1 GB storage per project subject to 20 GB account total, and scale-to-zero after five idle minutes. References: https://neon.com/pricing and https://neon.com/blog/neon-free-plan-1-gb-per-project. Prisma connection guide: https://www.prisma.io/docs/orm/overview/databases/neon. Verify limits in the console before deployment. Keep projects on Free; do not enable automatic upgrades.

Compute budget: 96 monitoring batches/day at 15-minute intervals. If each batch leaves compute active for about six minutes including the idle window, at 0.25 CU the estimate is 72 CU-hours in 30 days, before dashboard usage, retries and autoscaling. Continuous minimum compute would use 180 CU-hours. These are estimates, not guarantees. Observe actual usage weekly and at launch; at 70% of quota reduce frequency or pause scheduled work if projected usage exceeds the allowance; at 90% pause scheduled monitoring until reset. Avoid database-backed keepalive checks and unnecessary polling. A liveness endpoint must not query the database. Use readiness only for targeted diagnostics, not frequent platform checks.

Redis is not needed for CRUD. Optional: create an Upstash Free Redis database at https://console.upstash.com/ and use its TLS URL or REST credentials as appropriate. Never add a payment method; https://upstash.com/docs/redis/howto/upgrade-database explains automatic plan changes. For learning BullMQ, use local Redis via Docker or WSL; do not run a polling worker against a quota-limited hosted Redis by default.

Learning: remote database connections, TLS, database roles, connection pooling, cloud quotas, SQL, environment separation, secret management.

## 4. Node.js project initialization

From the root create `apps/server`, navigate there and run:

```sh
npm init -y
npm install express@5 zod dotenv helmet cookie-parser express-rate-limit argon2 pino pino-http @prisma/client@6.19.3
npm install -D typescript@5.9 tsx @types/node @types/express@5 @types/cookie-parser prisma@6.19.3 vitest supertest @types/supertest
```

Express handles HTTP; Zod validates runtime input; dotenv loads environment variables; Helmet sets security headers; cookie-parser reads cookies; rate-limit controls abuse; Argon2 hashes passwords; Pino logs structured events; Prisma accesses PostgreSQL. Development tools compile, run and test TypeScript. Commit the npm lockfile.

### `package.json`

Merge these fields into the npm-generated file, keeping dependencies and devDependencies.

```json
{
  "name": "@pulseguard/server",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "tsx watch src/entrypoints/api.ts",
    "build": "tsc",
    "start": "node dist/entrypoints/api.js",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:watch": "vitest",
    "db:generate": "prisma generate",
    "db:migrate": "prisma migrate dev",
    "db:deploy": "prisma migrate deploy",
    "db:studio": "prisma studio"
  }
}
```

### `tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "rootDir": "./src",
    "outDir": "./dist",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "sourceMap": true,
    "noUncheckedIndexedAccess": true,
    "forceConsistentCasingInFileNames": true
  },
  "include": ["src/**/*.ts"],
  "exclude": ["node_modules", "dist"]
}
```

NodeNext models Node's module resolution. Use `.js` extensions in relative TS imports because compiled output runs as JavaScript ESM. `strict` catches type errors, source maps aid debugging, and tsx runs TypeScript in development without a separate compile step.

### `.env` (inside apps/server)

```dotenv
NODE_ENV=development
PORT=4000
APP_ORIGIN=http://localhost:4000
DATABASE_URL="postgresql://USER:PASSWORD@DEV-POOLER-HOST/neondb?sslmode=require&sslaccept=strict&connection_limit=3&connect_timeout=15"
DIRECT_URL="postgresql://MIGRATION_USER:PASSWORD@DEV-DIRECT-HOST/neondb?sslmode=require&sslaccept=strict&connect_timeout=15"
SHADOW_DATABASE_URL="postgresql://SHADOW_USER:PASSWORD@SHADOW-DIRECT-HOST/neondb?sslmode=require&sslaccept=strict"
# REDIS_URL=rediss://USER:PASSWORD@HOST:PORT  # optional
SESSION_TTL_HOURS=168
LOG_LEVEL=debug
```

### `.env.example`

```dotenv
NODE_ENV=development
PORT=4000
APP_ORIGIN=http://localhost:4000
DATABASE_URL="postgresql://USER:PASSWORD@DEV-POOLER-HOST/neondb?sslmode=require&sslaccept=strict&connection_limit=3&connect_timeout=15"
DIRECT_URL="postgresql://MIGRATION_USER:PASSWORD@DEV-DIRECT-HOST/neondb?sslmode=require&sslaccept=strict&connect_timeout=15"
SHADOW_DATABASE_URL="postgresql://SHADOW_USER:PASSWORD@SHADOW-DIRECT-HOST/neondb?sslmode=require&sslaccept=strict"
# REDIS_URL=rediss://USER:PASSWORD@HOST:PORT  # optional
SESSION_TTL_HOURS=168
LOG_LEVEL=info
```

### `.gitignore` (root)

```gitignore
node_modules/
dist/
coverage/
.env
.env.*
!.env.example
*.log
.DS_Store
```

Never commit secrets. Configure APP_ORIGIN to the actual browser origin when adding React; use the Vite development proxy and same-origin Express hosting. Postman requests that modify state must include the configured Origin header.

### `src/config/env.ts`

```ts
import "dotenv/config";
import { z } from "zod";
const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  APP_ORIGIN: z.string().url(),
  DATABASE_URL: z.string().min(1),
  DIRECT_URL: z.string().min(1),
  REDIS_URL: z.string().min(1).optional(),
  SESSION_TTL_HOURS: z.coerce.number().int().positive().default(168),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info")
});
const result = schema.safeParse(process.env);
if (!result.success) {
  console.error("Invalid environment configuration", result.error.flatten().fieldErrors);
  process.exit(1);
}
export const env = result.data;
```

`process.env` holds strings or undefined. Zod converts numeric strings and validates configuration. Fail fast instead of starting a broken server.

## 5. Prisma database schema

User 1:N Session; User 1:N Company; Company 1:N Monitor; Monitor 1:N CheckResult. Owner-only workspaces now; membership/RBAC later. Current monitor state and historical checks are separate. AlertChannel, Incident and outbox models will be introduced with the monitoring engine.

### `prisma/schema.prisma`

```prisma
generator client {
  provider = "prisma-client-js"
}
datasource db {
  provider = "postgresql"
  url = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
  shadowDatabaseUrl = env("SHADOW_DATABASE_URL")
}
enum MonitorStatus {
  UNKNOWN
  UP
  PENDING_DOWN
  DOWN
}
model User {
  id String @id @default(uuid())
  name String
  email String @unique
  passwordHash String
  companies Company[]
  sessions Session[]
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  @@map("users")
}
model Session {
  id String @id @default(uuid())
  tokenHash String @unique
  userId String
  expiresAt DateTime
  createdAt DateTime @default(now())
  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
  @@index([userId])
  @@index([expiresAt])
  @@map("sessions")
}
model Company {
  id String @id @default(uuid())
  name String
  slug String @unique
  ownerId String
  owner User @relation(fields: [ownerId], references: [id], onDelete: Cascade)
  monitors Monitor[]
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  @@index([ownerId])
  @@map("companies")
}
model Monitor {
  id String @id @default(uuid())
  companyId String
  name String
  url String
  intervalSeconds Int @default(900)
  timeoutMs Int @default(5000)
  expectedStatus Int @default(200)
  isActive Boolean @default(true)
  status MonitorStatus @default(UNKNOWN)
  consecutiveFailures Int @default(0)
  consecutiveSuccesses Int @default(0)
  lastCheckedAt DateTime?
  company Company @relation(fields: [companyId], references: [id], onDelete: Cascade)
  checkResults CheckResult[]
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  @@index([companyId])
  @@index([isActive])
  @@map("monitors")
}
model CheckResult {
  id String @id @default(uuid())
  monitorId String
  success Boolean
  statusCode Int?
  latencyMs Int?
  error String?
  checkedAt DateTime @default(now())
  monitor Monitor @relation(fields: [monitorId], references: [id], onDelete: Cascade)
  @@index([monitorId, checkedAt])
  @@map("check_results")
}
```

Primary keys identify records; foreign keys enforce relationships; unique constraints prevent duplicate emails/slugs; cascade deletion removes dependent records. Indexes speed reads but cost storage/writes. Nullable fields represent unknown values. `@@map` sets SQL table names.

```sh
npx prisma generate
npx prisma migrate dev --name init
npx prisma studio
```

Read generated `prisma/migrations/.../migration.sql` to learn actual SQL. Commit migrations. Use `prisma migrate deploy` in production; never use `migrate reset` there. `prisma migrate status` shows migration state. Prisma is a typed database interface, not a replacement for SQL.

### `src/lib/prisma.ts`

```ts
import { PrismaClient } from "@prisma/client";
import { env } from "../config/env.js";
export const prisma = new PrismaClient({
  log: env.NODE_ENV === "development" ? ["warn", "error"] : ["error"]
});
```

One client per process reuses its connection pool rather than creating a connection/client per request. Account for aggregate pool sizes when workers are added.

## 6. Express foundation

### `src/lib/logger.ts`

```ts
import pino from "pino";
import { env } from "../config/env.js";
export const logger = pino({
  level: env.LOG_LEVEL,
  redact: {
    paths: ["req.headers.authorization", "req.headers.cookie", "res.headers.set-cookie", "password", "passwordHash", "token"],
    censor: "[REDACTED]"
  }
});
```

Structured logs have searchable fields: `logger.info({ monitorId, latency }, "Check completed")`. Redaction helps but is not a substitute for avoiding secret-bearing payloads and URLs in logs.

### `src/app.ts`

```ts
import express from "express";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";
import { logger } from "./lib/logger.js";
import { csrf } from "./middleware/csrf.js";
import { apiRouter } from "./routes/index.js";
import { notFound } from "./middleware/not-found.js";
import { errorHandler } from "./middleware/error-handler.js";
export const app = express();
app.disable("x-powered-by");
app.use(pinoHttp({ logger }));
app.use(helmet());
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());
app.use(csrf);
app.use("/api/v1", apiRouter);
app.use(notFound);
app.use(errorHandler);
```

Middleware executes in registration order. Parse cookies before authenticating, set size limits before business logic, mount error handlers last. The API prefix enables versioning. Keep app creation separate from listening so Supertest can import the application.

### `src/entrypoints/api.ts`

```ts
import { app } from "../app.js";
import { env } from "../config/env.js";
import { prisma } from "../lib/prisma.js";
import { logger } from "../lib/logger.js";
async function bootstrap() {
  await prisma.$connect();
  const server = app.listen(env.PORT, () => logger.info({ port: env.PORT }, "PulseGuard API started"));
  server.on("error", (err) => { logger.fatal({ err }, "HTTP server failed"); process.exit(1); });
  let shuttingDown = false;
  function shutdown(signal: string) {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ signal }, "Shutting down");
    const timeout = setTimeout(() => process.exit(1), 10000);
    timeout.unref();
    server.close(async (error) => {
      try { await prisma.$disconnect(); clearTimeout(timeout); process.exit(error ? 1 : 0); }
      catch { process.exit(1); }
    });
  }
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}
bootstrap().catch((err) => { logger.fatal({ err }, "Startup failed"); process.exit(1); });
```

Connect before listening. SIGINT (Ctrl+C) and SIGTERM (deployment) initiate graceful shutdown: stop accepting requests, drain active requests, disconnect database, exit. A timeout bounds shutdown duration.

## 7. Errors and runtime validation

### `src/shared/errors/app-error.ts`

```ts
export class AppError extends Error {
  constructor(public readonly statusCode: number, public readonly code: string, message: string) {
    super(message);
    this.name = "AppError";
  }
}
```

Business errors carry HTTP status, machine-readable code and safe human-readable message.

### `src/middleware/error-handler.ts`

```ts
import type { ErrorRequestHandler } from "express";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { AppError } from "../shared/errors/app-error.js";
import { logger } from "../lib/logger.js";
export const errorHandler: ErrorRequestHandler = (error, req, res, next) => {
  if (res.headersSent) { next(error); return; }
  if (error instanceof AppError) {
    res.status(error.statusCode).json({ success: false, error: { code: error.code, message: error.message } }); return;
  }
  if (error instanceof ZodError) {
    res.status(400).json({ success: false, error: { code: "VALIDATION_ERROR", message: "Invalid input", details: error.issues.map(i => ({ field: i.path.join("."), message: i.message })) } }); return;
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    res.status(409).json({ success: false, error: { code: "RESOURCE_CONFLICT", message: "A unique value already exists" } }); return;
  }
  if (error?.type === "entity.parse.failed" || error?.type === "entity.too.large") {
    const large = error.type === "entity.too.large";
    res.status(large ? 413 : 400).json({ success: false, error: { code: large ? "PAYLOAD_TOO_LARGE" : "INVALID_JSON", message: large ? "Request body is too large" : "Invalid JSON request body" } }); return;
  }
  logger.error({ errorName: error?.name, requestId: req.id }, "Unexpected request error");
  res.status(500).json({ success: false, error: { code: "INTERNAL_SERVER_ERROR", message: "Something went wrong" } });
};
```

Express recognizes four-argument error handlers. Express 5 forwards rejected async handler promises automatically. Do not expose internal exception details to clients. Prisma P2002 represents a unique constraint violation.

### `src/middleware/not-found.ts`

```ts
import type { RequestHandler } from "express";
export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ success: false, error: { code: "ROUTE_NOT_FOUND", message: "Requested endpoint does not exist" } });
};
```

### `src/middleware/validate.ts`

```ts
import type { RequestHandler } from "express";
import type { ZodType } from "zod";
export function validate(schema: ZodType): RequestHandler {
  return (req, _res, next) => { req.body = schema.parse(req.body); next(); };
}
```

TypeScript types disappear at runtime. Zod protects against malformed incoming JSON. The validation function is a higher-order function whose returned closure remembers the schema. This reusable middleware is an alternative; the controllers below parse input directly, so it is not wired in yet.

Response format: `{ "success": true, "data": ... }` or `{ "success": false, "error": { "code": "...", "message": "..." } }`. HTTP 200 read, 201 create, 204 no body, 400 invalid input, 401 unauthenticated, 403 forbidden, 404 missing/inaccessible, 409 conflict, 413 oversized, 429 rate limited, 500 unexpected error, 503 unavailable.

### `src/modules/health/health.routes.ts`

```ts
import { Router } from "express";
import { prisma } from "../../lib/prisma.js";
export const healthRouter = Router();
healthRouter.get("/live", (_req, res) => {
  res.json({ success: true, data: { status: "alive", uptime: process.uptime() } });
});
healthRouter.get("/ready", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ success: true, data: { status: "ready", database: "connected" } });
  } catch {
    res.status(503).json({ success: false, error: { code: "DATABASE_UNAVAILABLE", message: "Service is not ready" } });
  }
});
```

Liveness tests the process; readiness tests the ability to serve requests. Redis and worker health checks come later.

## 8. Authentication

Database-backed sessions are selected over JWTs for straightforward revocation and logout. Registration hashes passwords; login verifies the hash, generates a random token, stores only its SHA-256 hash and returns the original in an HTTP-only cookie. Protected requests look up the session and its expiration. Logout deletes the session. JWTs instead usually carry signed claims and need a separate strategy for immediate revocation.

### `src/modules/auth/auth.schema.ts`

```ts
import { z } from "zod";
export const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254).transform(v => v.toLowerCase()),
  password: z.string().min(12).max(128)
}).strict();
export const loginSchema = z.object({
  email: z.string().trim().email().max(254).transform(v => v.toLowerCase()),
  password: z.string().min(1).max(128)
}).strict();
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
```

`z.infer` derives static types from runtime schemas. Normalize emails consistently. Strict objects reject unexpected properties.

### `src/shared/utils/session-token.ts`

```ts
import { randomBytes, createHash } from "node:crypto";
export function generateSessionToken() {
  return randomBytes(32).toString("hex");
}
export function hashSessionToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
```

Random 256-bit tokens have high entropy; SHA-256 is suitable for lookup hashes of such tokens. Human passwords have lower entropy and need a deliberately expensive password hash such as Argon2id. Hashing is not reversible encryption.

### `src/modules/auth/auth.service.ts`

```ts
import argon2 from "argon2";
import { prisma } from "../../lib/prisma.js";
import { env } from "../../config/env.js";
import { AppError } from "../../shared/errors/app-error.js";
import { generateSessionToken, hashSessionToken } from "../../shared/utils/session-token.js";
import type { RegisterInput, LoginInput } from "./auth.schema.js";
export async function registerUser(input: RegisterInput) {
  const passwordHash = await argon2.hash(input.password, { type: argon2.argon2id });
  return prisma.user.create({
    data: { name: input.name, email: input.email, passwordHash },
    select: { id: true, name: true, email: true, createdAt: true }
  });
}
export async function loginUser(input: LoginInput) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user || !(await argon2.verify(user.passwordHash, input.password))) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }
  const token = generateSessionToken();
  const expiresAt = new Date(Date.now() + env.SESSION_TTL_HOURS * 60 * 60 * 1000);
  await prisma.session.create({ data: { tokenHash: hashSessionToken(token), userId: user.id, expiresAt } });
  return { token, expiresAt, user: { id: user.id, name: user.name, email: user.email } };
}
export async function logoutUser(token: string) {
  await prisma.session.deleteMany({ where: { tokenHash: hashSessionToken(token) } });
}
```

The database enforces email uniqueness even during concurrent registration. `select` excludes password hashes from output. Login returns a generic error, but its timing can still disclose account existence; address that before open registration. Logout is idempotent because deleting zero matching records succeeds. Add session cleanup and consider verification/reset before unrestricted public signups.

### `src/modules/auth/auth.controller.ts`

```ts
import type { RequestHandler } from "express";
import { env } from "../../config/env.js";
import { registerUser, loginUser, logoutUser } from "./auth.service.js";
import { registerSchema, loginSchema } from "./auth.schema.js";
const cookieOptions = {
  httpOnly: true, secure: env.NODE_ENV === "production", sameSite: "lax" as const, path: "/"
};
export const register: RequestHandler = async (req, res) => {
  const user = await registerUser(registerSchema.parse(req.body));
  res.status(201).json({ success: true, data: user });
};
export const login: RequestHandler = async (req, res) => {
  const result = await loginUser(loginSchema.parse(req.body));
  res.cookie("pg_session", result.token, { ...cookieOptions, expires: result.expiresAt });
  res.json({ success: true, data: result.user });
};
export const logout: RequestHandler = async (req, res) => {
  const token = req.cookies.pg_session;
  if (typeof token === "string") await logoutUser(token);
  res.clearCookie("pg_session", cookieOptions);
  res.status(204).send();
};
export const getMe: RequestHandler = (req, res) => {
  res.json({ success: true, data: req.user });
};
```

Controllers handle HTTP, not database operations. `httpOnly` prevents ordinary JavaScript access to the cookie; `secure` requires HTTPS in production; `sameSite` limits cross-site transmission; expiry bounds session lifetime. Cookies alone do not eliminate XSS or CSRF.

### `src/types/express.d.ts`

```ts
export {};
declare global {
  namespace Express {
    interface Request {
      user?: { id: string; name: string; email: string };
    }
  }
}
```

Declaration merging augments Express's request type; this does not populate the property at runtime.

### `src/middleware/authenticate.ts`

```ts
import type { RequestHandler } from "express";
import { prisma } from "../lib/prisma.js";
import { AppError } from "../shared/errors/app-error.js";
import { hashSessionToken } from "../shared/utils/session-token.js";
export const authenticate: RequestHandler = async (req, _res, next) => {
  const token = req.cookies.pg_session;
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) {
    throw new AppError(401, "UNAUTHENTICATED", "Please log in");
  }
  const session = await prisma.session.findUnique({
    where: { tokenHash: hashSessionToken(token) },
    include: { user: { select: { id: true, name: true, email: true } } }
  });
  if (!session || session.expiresAt <= new Date()) {
    throw new AppError(401, "INVALID_SESSION", "Session is invalid or expired");
  }
  req.user = session.user;
  next();
};
```

Authentication identifies the user, but authorization decides whether that user can access a specific resource. The session lookup is a database read for each protected request.

### `src/middleware/csrf.ts`

```ts
import type { RequestHandler } from "express";
import { env } from "../config/env.js";
import { AppError } from "../shared/errors/app-error.js";
const safeMethods = new Set(["GET", "HEAD", "OPTIONS"]);
export const csrf: RequestHandler = (req, _res, next) => {
  if (safeMethods.has(req.method)) { next(); return; }
  if (req.get("origin") !== env.APP_ORIGIN) {
    throw new AppError(403, "INVALID_ORIGIN", "Request origin is not allowed");
  }
  next();
};
```

Strict origin checking protects state-changing requests in the same-origin browser architecture. Do not change data through GET endpoints. Postman must include the Origin header. Future inbound webhooks and heartbeat endpoints need separately authenticated routes, not a blanket exception.

### `src/modules/auth/auth.routes.ts`

```ts
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { register, login, logout, getMe } from "./auth.controller.js";
import { authenticate } from "../../middleware/authenticate.js";
export const authRouter = Router();
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false,
  message: { success: false, error: { code: "RATE_LIMIT_EXCEEDED", message: "Too many requests" } }
});
authRouter.post("/register", authLimiter, register);
authRouter.post("/login", authLimiter, login);
authRouter.post("/logout", logout);
authRouter.get("/me", authenticate, getMe);
```

The rate limiter protects against excessive authentication attempts on a single process. Production reverse proxy trust must be set to the actual topology; shared rate limiting and account-based controls are future improvements.

## 9. Company module and tenant isolation

Every company is owned by a user. Always derive owner identity from the authenticated session, not the request body. Scope every resource query to the authorized tenant. This prevents broken object-level authorization (BOLA/IDOR).

### `src/modules/company/company.schema.ts`

```ts
import { z } from "zod";
export const createCompanySchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().min(3).max(60).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
}).strict();
export const updateCompanySchema = z.object({ name: z.string().trim().min(2).max(100) }).strict();
export type CreateCompanyInput = z.infer<typeof createCompanySchema>;
```

The slug is URL-safe and globally unique via the database. Only name updates are supported in the foundation.

### `src/modules/company/company.service.ts`

```ts
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../shared/errors/app-error.js";
import type { CreateCompanyInput } from "./company.schema.js";
export function createCompany(userId: string, input: CreateCompanyInput) {
  return prisma.company.create({ data: { ...input, ownerId: userId } });
}
export function getCompanies(userId: string) {
  return prisma.company.findMany({ where: { ownerId: userId }, orderBy: { createdAt: "desc" } });
}
export async function requireCompany(userId: string, companyId: string) {
  const company = await prisma.company.findFirst({ where: { id: companyId, ownerId: userId } });
  if (!company) throw new AppError(404, "COMPANY_NOT_FOUND", "Company not found");
  return company;
}
export async function updateCompany(userId: string, companyId: string, name: string) {
  const result = await prisma.company.updateMany({ where: { id: companyId, ownerId: userId }, data: { name } });
  if (!result.count) throw new AppError(404, "COMPANY_NOT_FOUND", "Company not found");
}
```

Owner filters are part of database queries. `updateMany` returns a count, allowing us to reject unauthorized or missing resources without exposing their existence. Company deletion is deferred until scheduled-job cleanup is designed.

### `src/modules/company/company.controller.ts`

```ts
import type { RequestHandler } from "express";
import { z } from "zod";
import * as service from "./company.service.js";
import { createCompanySchema, updateCompanySchema } from "./company.schema.js";
export const create: RequestHandler = async (req, res) => {
  const company = await service.createCompany(req.user!.id, createCompanySchema.parse(req.body));
  res.status(201).json({ success: true, data: company });
};
export const list: RequestHandler = async (req, res) => {
  res.json({ success: true, data: await service.getCompanies(req.user!.id) });
};
export const get: RequestHandler = async (req, res) => {
  const id = z.string().uuid().parse(req.params.companyId);
  res.json({ success: true, data: await service.requireCompany(req.user!.id, id) });
};
export const update: RequestHandler = async (req, res) => {
  const id = z.string().uuid().parse(req.params.companyId);
  const input = updateCompanySchema.parse(req.body);
  await service.updateCompany(req.user!.id, id, input.name);
  res.status(204).send();
};
```

`req.user!` is a non-null assertion, not runtime validation; these controllers must always be behind authentication. Validate UUID route params as well as body fields.

### `src/modules/company/company.routes.ts`

```ts
import { Router } from "express";
import * as controller from "./company.controller.js";
import { authenticate } from "../../middleware/authenticate.js";
export const companyRouter = Router();
companyRouter.use(authenticate);
companyRouter.get("/", controller.list);
companyRouter.post("/", controller.create);
companyRouter.get("/:companyId", controller.get);
companyRouter.patch("/:companyId", controller.update);
```

Router-level middleware applies authentication to all following routes. Workspace switching is a frontend selection of an authorized company, not a global server-side current-company variable.

## 10. Monitor module

Only configuration CRUD is implemented in this phase. Fixed 15-minute interval and GET-only checks are planned for the first monitoring worker. No outbound request is executed here.

### `src/modules/monitor/monitor.schema.ts`

```ts
import { z } from "zod";
const monitorUrl = z.string().max(2048).url().refine(value => {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password;
  } catch { return false; }
}, "Only HTTP/HTTPS URLs without credentials are allowed");
export const createMonitorSchema = z.object({
  name: z.string().trim().min(2).max(100),
  url: monitorUrl,
  timeoutMs: z.number().int().min(2000).max(5000).default(5000),
  expectedStatus: z.number().int().min(100).max(599).default(200)
}).strict();
export const updateMonitorSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  url: monitorUrl.optional(),
  timeoutMs: z.number().int().min(2000).max(5000).optional(),
  expectedStatus: z.number().int().min(100).max(599).optional(),
  isActive: z.boolean().optional()
}).strict();
export type CreateMonitorInput = z.infer<typeof createMonitorSchema>;
export type UpdateMonitorInput = z.infer<typeof updateMonitorSchema>;
```

Create defaults do not belong in PATCH: omitted fields must remain unchanged. Use separate optional fields to avoid default insertion during partial updates. The URL syntax check is NOT complete SSRF protection. The worker must validate DNS, IPv4/IPv6, private/reserved destinations, redirects and the actual connection before executing requests.

### `src/modules/monitor/monitor.service.ts`

```ts
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../shared/errors/app-error.js";
import { requireCompany } from "../company/company.service.js";
import type { CreateMonitorInput, UpdateMonitorInput } from "./monitor.schema.js";
export async function createMonitor(userId: string, companyId: string, input: CreateMonitorInput) {
  await requireCompany(userId, companyId);
  return prisma.monitor.create({ data: { ...input, companyId, intervalSeconds: 900 } });
}
export async function getMonitors(userId: string, companyId: string) {
  await requireCompany(userId, companyId);
  return prisma.monitor.findMany({
    where: { companyId, company: { ownerId: userId } }, orderBy: { createdAt: "desc" }, take: 100
  });
}
export async function getMonitor(userId: string, companyId: string, monitorId: string) {
  const monitor = await prisma.monitor.findFirst({ where: { id: monitorId, companyId, company: { ownerId: userId } } });
  if (!monitor) throw new AppError(404, "MONITOR_NOT_FOUND", "Monitor not found");
  return monitor;
}
export async function updateMonitor(userId: string, companyId: string, monitorId: string, input: UpdateMonitorInput) {
  const result = await prisma.monitor.updateMany({ where: { id: monitorId, companyId, company: { ownerId: userId } }, data: input });
  if (!result.count) throw new AppError(404, "MONITOR_NOT_FOUND", "Monitor not found");
}
export async function deleteMonitor(userId: string, companyId: string, monitorId: string) {
  const result = await prisma.monitor.deleteMany({ where: { id: monitorId, companyId, company: { ownerId: userId } } });
  if (!result.count) throw new AppError(404, "MONITOR_NOT_FOUND", "Monitor not found");
}
```

Relational filters restrict every operation to a company owned by the user. Limit list sizes and introduce real pagination later. The worker phase must handle configuration changes, job cancellation, stale results and monitor quotas. The current code does not guarantee queue/database consistency because no jobs exist yet.

### `src/modules/monitor/monitor.controller.ts`

```ts
import type { RequestHandler } from "express";
import { z } from "zod";
import * as service from "./monitor.service.js";
import { createMonitorSchema, updateMonitorSchema } from "./monitor.schema.js";
const companyParams = z.object({ companyId: z.string().uuid() });
const monitorParams = companyParams.extend({ monitorId: z.string().uuid() });
export const create: RequestHandler = async (req, res) => {
  const { companyId } = companyParams.parse(req.params);
  const monitor = await service.createMonitor(req.user!.id, companyId, createMonitorSchema.parse(req.body));
  res.status(201).json({ success: true, data: monitor });
};
export const list: RequestHandler = async (req, res) => {
  const { companyId } = companyParams.parse(req.params);
  res.json({ success: true, data: await service.getMonitors(req.user!.id, companyId) });
};
export const get: RequestHandler = async (req, res) => {
  const { companyId, monitorId } = monitorParams.parse(req.params);
  res.json({ success: true, data: await service.getMonitor(req.user!.id, companyId, monitorId) });
};
export const update: RequestHandler = async (req, res) => {
  const { companyId, monitorId } = monitorParams.parse(req.params);
  await service.updateMonitor(req.user!.id, companyId, monitorId, updateMonitorSchema.parse(req.body));
  res.status(204).send();
};
export const remove: RequestHandler = async (req, res) => {
  const { companyId, monitorId } = monitorParams.parse(req.params);
  await service.deleteMonitor(req.user!.id, companyId, monitorId);
  res.status(204).send();
};
```

Controllers validate URL parameters and body payloads, then delegate to the service. PATCH changes only supplied fields; DELETE returns 204 with no body.

### `src/modules/monitor/monitor.routes.ts`

```ts
import { Router } from "express";
import * as controller from "./monitor.controller.js";
import { authenticate } from "../../middleware/authenticate.js";
export const monitorRouter = Router({ mergeParams: true });
monitorRouter.use(authenticate);
monitorRouter.get("/", controller.list);
monitorRouter.post("/", controller.create);
monitorRouter.get("/:monitorId", controller.get);
monitorRouter.patch("/:monitorId", controller.update);
monitorRouter.delete("/:monitorId", controller.remove);
```

`mergeParams: true` preserves `companyId` from the parent router. Nested resource URLs express the company-monitor relationship.

## 11. Central router

### `src/routes/index.ts`

```ts
import { Router } from "express";
import { authRouter } from "../modules/auth/auth.routes.js";
import { companyRouter } from "../modules/company/company.routes.js";
import { monitorRouter } from "../modules/monitor/monitor.routes.js";
import { healthRouter } from "../modules/health/health.routes.js";
export const apiRouter = Router();
apiRouter.use("/health", healthRouter);
apiRouter.use("/auth", authRouter);
apiRouter.use("/companies/:companyId/monitors", monitorRouter);
apiRouter.use("/companies", companyRouter);
```

The router is the central registration point for feature modules. All paths below have prefix `/api/v1`.

| Method | Path | Auth |
|---|---|---|
| GET | /health/live | No |
| GET | /health/ready | No |
| POST | /auth/register | No |
| POST | /auth/login | No |
| POST | /auth/logout | Cookie if present |
| GET | /auth/me | Yes |
| GET | /companies | Yes |
| POST | /companies | Yes |
| GET | /companies/:companyId | Yes |
| PATCH | /companies/:companyId | Yes |
| GET | /companies/:companyId/monitors | Yes |
| POST | /companies/:companyId/monitors | Yes |
| GET | /companies/:companyId/monitors/:monitorId | Yes |
| PATCH | /companies/:companyId/monitors/:monitorId | Yes |
| DELETE | /companies/:companyId/monitors/:monitorId | Yes |

## 12. Run and manually test

From `apps/server`, after migration, run `npm run dev`. Open `http://localhost:4000/api/v1/health/live` and `/api/v1/health/ready`. Use Postman with cookie retention. For mutations supply `Content-Type: application/json` and `Origin: http://localhost:4000`.

1. POST `/auth/register`: `{"name":"Demo User","email":"demo@example.com","password":"LocalDemoPassword123!"}` → 201.
2. POST `/auth/login`: `{"email":"demo@example.com","password":"LocalDemoPassword123!"}` → 200 and Set-Cookie.
3. GET `/auth/me` → 200; no password or session hash in body.
4. POST `/companies`: `{"name":"Acme Software","slug":"acme-software"}` → 201. Copy its ID.
5. GET `/companies` → list.
6. POST `/companies/COMPANY_ID/monitors`: `{"name":"GitHub API","url":"https://api.github.com","timeoutMs":5000,"expectedStatus":200}` → 201. Copy monitor ID. No request to GitHub is executed yet.
7. GET `/companies/COMPANY_ID/monitors` → list.
8. PATCH `/companies/COMPANY_ID/monitors/MONITOR_ID`: `{"isActive":false}` → 204; verify other fields unchanged. Set true to resume.
9. DELETE `/companies/COMPANY_ID/monitors/MONITOR_ID` → 204.
10. POST `/auth/logout` → 204; GET `/auth/me` now returns 401.
11. Register a second account and confirm the first account's company/monitor cannot be accessed or modified.

## 13. Automated tests

### `tests/unit/session-token.test.ts`

```ts
import { describe, it, expect } from "vitest";
import { generateSessionToken, hashSessionToken } from "../../src/shared/utils/session-token.js";
describe("Session token utilities", () => {
  it("generates unique tokens", () => expect(generateSessionToken()).not.toBe(generateSessionToken()));
  it("generates 64 hex characters", () => expect(generateSessionToken()).toMatch(/^[a-f0-9]{64}$/));
  it("hashes consistently", () => { const t = generateSessionToken(); expect(hashSessionToken(t)).toBe(hashSessionToken(t)); });
  it("does not return the original token", () => { const t = generateSessionToken(); expect(hashSessionToken(t)).not.toBe(t); });
});
```

Unit tests isolate pure functions. These are sanity checks, not proof of cryptographic security.

### `tests/integration/health.test.ts`

```ts
import { describe, it, expect, afterAll } from "vitest";
import request from "supertest";
import { app } from "../../src/app.js";
import { prisma } from "../../src/lib/prisma.js";
describe("Health endpoints", () => {
  it("returns liveness", async () => {
    const response = await request(app).get("/api/v1/health/live");
    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe("alive");
  });
  it("returns database readiness", async () => {
    const response = await request(app).get("/api/v1/health/ready");
    expect(response.status).toBe(200);
    expect(response.body.data.database).toBe("connected");
  });
});
afterAll(async () => { await prisma.$disconnect(); });
```

Integration tests exercise real HTTP middleware and database connectivity. For data-changing tests, create a dedicated database and ensure the test process points to it before importing app modules:

Create an isolated `pulseguard-test` Neon project and use its dedicated credentials. Override both runtime and direct URLs, since migrations use the direct URL.

PowerShell (from `apps/server`):

```powershell
$env:DATABASE_URL="postgresql://TEST_USER:PASSWORD@TEST-POOLER-HOST/neondb?sslmode=require&sslaccept=strict"
$env:DIRECT_URL="postgresql://TEST_MIGRATION_USER:PASSWORD@TEST-DIRECT-HOST/neondb?sslmode=require&sslaccept=strict"
$env:NODE_ENV="test"
npx prisma migrate deploy
npm test
Remove-Item Env:DATABASE_URL
Remove-Item Env:DIRECT_URL
Remove-Item Env:NODE_ENV
```

Never reset or clean production data in tests. Add an explicit test database guard before destructive test cleanup. Use unique fixture emails/slugs.

### Test checklist (remaining integration tests)

- [ ] Valid registration, invalid payload, duplicate email.
- [ ] Valid login, bad credentials, authentication rate limiting.
- [ ] Protected endpoints reject missing/expired session.
- [ ] Logout invalidates the session.
- [ ] Invalid origin rejected on mutations.
- [ ] Owner creates/lists/updates companies.
- [ ] Second account cannot access company or monitor IDs belonging to first.
- [ ] Monitor creation, edit, pause/resume and deletion.
- [ ] PATCH does not reset omitted timeout or expected status.
- [ ] Invalid monitor URL and malformed IDs rejected.
- [ ] Invalid JSON and oversized body rejected.
- [ ] Database readiness fails appropriately on database outage.

```sh
npm test
npm run typecheck
npm run build
npm start
```

The test examples are not a complete suite. No npm install, compilation or live database integration test has been executed for this guide.

## 14. SQL exercises alongside Prisma

Use psql or DBeaver to understand the generated schema and SQL, not only ORM methods.

```sql
-- Join monitors with companies
SELECT m.id, m.name, m.status, c.name AS company_name
FROM monitors m INNER JOIN companies c ON m."companyId" = c.id;

-- Count monitors per company, including empty companies
SELECT c.name, COUNT(m.id) AS total_monitors
FROM companies c LEFT JOIN monitors m ON m."companyId" = c.id
GROUP BY c.id, c.name;

-- Average successful check latency (after worker is implemented)
SELECT "monitorId", AVG("latencyMs") AS avg_latency
FROM check_results WHERE success = true GROUP BY "monitorId";

-- Inspect query execution and index usage
EXPLAIN ANALYZE SELECT * FROM check_results
WHERE "monitorId" = 'YOUR_MONITOR_ID' ORDER BY "checkedAt" DESC LIMIT 100;
```

Practice SELECT, INSERT, UPDATE, DELETE, WHERE, JOIN, GROUP BY, COUNT, AVG, MIN/MAX, ORDER BY, LIMIT/OFFSET, indexes, constraints and EXPLAIN ANALYZE. Learn transactions, isolation levels and locks during incident processing. Understand that a small table may use a sequential scan even when indexed.

## 15. Learning checkpoints and commit sequence

| Milestone | Build | Explain in your own words | Suggested commit |
|---|---|---|---|
| Infrastructure | npm, TS, Docker | runtime, process, modules, images/containers, ports/volumes | chore: initialize backend and local infrastructure |
| Database | schema, migration, Prisma client | PK/FK, unique constraints, relations, indexes, SQL, pooling | feat: add initial prisma schema |
| HTTP | app, entrypoint, health, errors | middleware order, routes, async errors, lifecycle | feat: initialize express application |
| Auth | registration, session, logout | hashing vs encryption, cookie flags, CSRF, revocation | feat: implement session authentication |
| Companies | owner-only workspace APIs | authentication vs authorization, BOLA, relational filtering | feat: implement company management |
| Monitors | nested CRUD, validation | PATCH, runtime types, status codes, SSRF boundaries | feat: implement monitor configuration APIs |
| Verification | tests, build, security checks | isolation, debugging, failure modes | test: verify foundation APIs |

### Interview questions and answers

| Question | Answer |
|---|---|
| What is Node.js? | A JavaScript runtime based on V8, with asynchronous I/O and system interfaces. |
| Why Express? | Simplifies HTTP routing, middleware and response handling. |
| What is middleware? | A request-processing function that responds, passes control onward or forwards an error. |
| Why controllers and services? | Separate HTTP transport from business logic. |
| Why not TypeScript alone? | Static types disappear at runtime; untrusted inputs must be validated. |
| What is an ORM? | Application-level abstraction over database records and operations. |
| Migration? | A versioned database schema change. |
| Index? | A structure that speeds lookups at storage and write cost. |
| Connection pooling? | Reusing a managed group of database connections. |
| Auth vs authorization? | Identity vs resource permissions. |
| Hashing vs encryption? | One-way transformation vs reversible transformation with a key. |
| Argon2id? | Memory-hard password hashing designed to raise cracking costs. |
| HttpOnly cookie? | Not directly readable through ordinary browser JavaScript cookie APIs. |
| CSRF? | A browser is induced to submit unwanted authenticated requests. |
| Multi-tenancy? | Multiple customers share an application with isolated data/permissions. |
| IDOR/BOLA? | Accessing another user's resource because object authorization is missing. |
| Idempotency? | Repeating an operation has the same intended effect. |
| Docker volumes? | Persist data independently of containers. |
| Graceful shutdown? | Stop new work, drain or safely interrupt work, release resources. |
| Liveness vs readiness? | Process running vs capable of serving requests. |

## 16. Next phase — zero-cost monitoring engine and deployment

Production V0.1: a scheduler sends an authenticated POST every 15 minutes to `/internal/jobs/check-monitors` on Express. Use cron-job.org (https://cron-job.org/en/faq/), not a perpetual Node timer. It has a 30-second request timeout, while Render cold starts can take around a minute. Therefore missed runs are expected; do not claim an SLA or use this as the sole monitor for critical services. Use real scheduled work, not dummy keep-alive requests. Verify provider policies and availability before launch. Optional fallback: QStash signed schedules at 15-minute cadence (96 initial deliveries/day, verify current quota and retry/timeout settings at https://upstash.com/pricing/qstash).

New files: `modules/monitoring/probe.ts`, `monitoring.service.ts`, `monitoring.routes.ts`, `jobs/check-due-monitors.ts`, `middleware/internal-auth.ts`, `modules/notification/discord.ts`, `jobs/retention.ts`. Separate the internal scheduler route from browser CSRF middleware; authenticate it with a high-entropy server-only secret (or verified QStash signature), constant-time comparison, and rate limiting. Never expose the secret in frontend code or logs. Persist due times and unique scheduled check IDs in PostgreSQL, claim due work using transactions/leases, bound concurrency, discard stale results, and record missing checks separately from outages. Add incident and outbox tables before sending durable notifications. Complete DNS/IP/redirect SSRF protections before executing any user-supplied URL. Invite-only beta, 5 monitors globally, fixed 900-second interval, 5-second timeout, 7-day raw retention initially. 5 monitors × 96 checks/day = 480 rows/day; 3,360 over 7 days. Two failures mean about 15–30 minutes to confirm under normal scheduling, potentially much longer after missed runs. No billing upgrade if quotas are exceeded: pause new monitors and report missed checks.

Learn queues and BullMQ separately using local Redis, then reuse the same monitoring service in a worker when a sustainable free host is available. Optional hosted Redis cache/rate limiting only after measuring quota.

### Single Render deployment (frontend + backend)

Use one GitHub repository, one Render Free web service and one HTTPS origin. React/Vite runs separately in development, with Vite proxying `/api` to `http://localhost:4000`; set APP_ORIGIN=http://localhost:5173 for browser requests. In production Express serves the compiled Vite assets and REST API. No Vercel deployment is needed.

From the repository root, Render build command (after both apps have committed lockfiles):

```sh
npm --prefix apps/web ci --include=dev && npm --prefix apps/web run build && npm --prefix apps/server ci --include=dev && npm --prefix apps/server run db:generate && npm --prefix apps/server run build
```

Start command: `cd apps/server && npm start`. Set `NODE_ENV=production`, `APP_ORIGIN` to the exact Render HTTPS origin, Neon production pooled and direct URLs and any required isolated shadow URL. Render supplies PORT. Apply `prisma migrate deploy` from a trusted environment using the production direct URL before deploying schema-dependent code. Never run migrate dev in production. Keep runtime secrets server-only. Set proxy trust according to Render's actual topology. Use `/api/v1/health/live` for frequent health checks so Neon can sleep. All durable state belongs in PostgreSQL, not Render's ephemeral disk.

When the React app exists, add this to `app.ts` after API and internal job routers but before the global not-found and error handlers; import `path` from `node:path` and `existsSync` from `node:fs`. This assumes the start command above and Vite's default dist directory:

```ts
const webDist = path.resolve(process.cwd(), "../web/dist");
if (env.NODE_ENV === "production" && existsSync(webDist)) {
  app.use(express.static(webDist));
  app.get("/{*splat}", (req, res, next) => {
    if (/^\/(api|internal)(\/|$)/.test(req.path) || !req.accepts("html")) {
      next();
      return;
    }
    res.sendFile(path.join(webDist, "index.html"));
  });
}
```

Keep API responses uncached when authenticated. Test direct navigation to dashboard routes, cookies, logout and API 404 responses. Use the free provider subdomain; no custom domain or paid voice integration. GitHub Actions only within free allowance. See https://render.com/docs/free.

Render sleeps after 15 idle minutes and cron-job.org times out after 30 seconds. A 15-minute schedule is therefore especially vulnerable to cold starts. Do not use fake keepalive traffic. Verify actual scheduled executions; if unreliable, use a free scheduler with a longer request deadline after verifying its current limits, or launch the public demo with manual checks until scheduling is reliable. Neither alternative guarantees continuous uptime. Do not label missed runs as target failures.

## 17. Additional topics and launch gates

The original six learning requirements should also cover API documentation, dependency lockfiles, security, error handling, logging, debugging, Git, migration strategy, configuration, performance, retention, testing, backups and deployment. Keep the first release small; advanced incident UI, public status page, SSL, heartbeat, full RBAC, additional channels and voice escalation follow incrementally.

Before any public monitoring release:

- [ ] Complete SSRF protection, DNS rebinding prevention, redirect policy, egress controls and bounded requests/responses; test hostile destinations.
- [ ] Add per-user/company monitor quotas and request/worker rate controls; prevent abusive outbound traffic.
- [ ] Secure production secrets, database permissions and network access; configure HTTPS and proxy trust.
- [ ] Complete auth security and session cleanup; choose invite-only access or implement appropriate verification/recovery and abuse controls for open signups.
- [ ] Implement persistent scheduling and safe worker restart; avoid duplicate incidents and handle stale results.
- [ ] Persist notification events and retry failures; protect webhook credentials.
- [ ] Add retention cleanup, database backups and restore verification.
- [ ] Run integration, tenant-isolation, security and failure tests; verify build and migration deployment.
- [ ] Verify single Render free deployment, same-origin routing, health checks, logging, CI/CD, quota limits and cold-start behavior.

## 18. Foundation definition of done

- [ ] Hosted PostgreSQL is connected; Redis is optional.
- [ ] Prisma client and migrations work; generated SQL understood.
- [ ] Registration, login, logout, protected routes work.
- [ ] Multiple owner-only companies can be created and selected.
- [ ] Monitor configuration can be created, edited, paused, resumed and deleted.
- [ ] Cross-tenant access fails.
- [ ] Error and success responses are consistent.
- [ ] Health endpoints reflect availability.
- [ ] Critical tests pass, TypeScript builds and code is committed.

**Important scope notes:** This is a consolidated Markdown version of the preceding backend foundation guide, with compact code formatting and explanations. Small refinements are included: explicit PATCH schema without create defaults, defensive URL parsing, consistent company authorization for monitor lists, Redis noeviction and HTTP server error handling. The implementation is untested in this response. The seed, optional local Dockerfile, worker code, Redis client, incident/notification schema, full tests and production setup are deferred. The selected versions, owner-only tenancy, session authentication and fixed 15-minute interval are proposed design choices. Hosting is proposed as Neon Free and one Render Free web service; signup, region availability, TLS and deployment have not been tested. The foundation is not a deployable public monitoring product by itself.

**Next step:** Start with infrastructure, then database and Express health endpoints. Do not paste the entire implementation at once; run and understand each milestone before proceeding.
