# Nabd | ???

![ Nabd ? Bin Faraj](docs/brand/social-preview.png)

[Project overview on Bin Faraj](https://binfaraj.tashgil.com/en/#project-nabd) ? Former repository name: `fitpulse-platform`.

**Evidence note:** This README describes the source repository; it is not independent production acceptance or proof of live customer outcomes.

> A SaaS gym and personal-training engine: a modular monolith exposing a JWT-secured Express 5 + TypeScript API, a Next.js 14 client, a Stripe-backed subscription/billing core, and a BullMQ-over-Redis background job pipeline that owns failed-payment recovery (dunning).

## At a Glance

| | |
| --- | --- |
| Domain | Health & fitness subscription SaaS |
| Architecture | Modular monolith — Express API + Next.js client, two deployable units |
| Backend | Node.js 20 · Express 5 · TypeScript (strict, ESM) · Zod-validated config |
| Frontend | Next.js 14 App Router · React 18 · Tailwind CSS 3 |
| Database | PostgreSQL 16 via Prisma 7 (driver adapter) |
| Payments | Stripe Checkout, Customer Portal, signed webhooks, dunning |
| Jobs | BullMQ over Redis 7 — billing + dunning workers at boot |
| Quality | Vitest suites, strict `tsc` build, CI typecheck / tests / lint |
| Security | Split access/refresh JWTs, role guards, bcryptjs, helmet, pino logging |

## What It Solves

- Gyms and trainers need subscription billing without losing revenue to failed renewals; the dunning pipeline automatically retries failed payments (`invoices.pay`, bounded at 3 attempts) before suspending a subscription and voiding the invoice.
- Coaches publish programs and gated content (video lessons, downloadable nutrition PDFs) that clients unlock based on live subscription state.
- Operators need one source of truth for money; signed Stripe webhooks drive idempotent upserts so invoice and subscription state always reflect the payment provider.
- Both the frontend and internal services are covered by role-aware authorization (COACH / CLIENT) enforced at the JWT and data layers.
- Teams need runnable infrastructure; Docker Compose provisions PostgreSQL 16 + Redis 7 and boot-time workers make the job pipeline self-starting.

## Architecture

```mermaid
flowchart LR
    Client[Next.js 14 client] -->|JWT| API[Express 5 + TypeScript API]
    API --> Auth[JWT guards + COACH/CLIENT role scope]
    API --> DB[(PostgreSQL 16 via Prisma)]
    API --> Jobs[BullMQ billing + dunning queues]
    Jobs --> Redis[(Redis 7)]
    API --> Stripe[Stripe Checkout / Customer Portal]
    Stripe -->|signed webhooks| API
    Jobs -->|invoices.pay dunning| Stripe
    CI[GitHub Actions] -. typecheck / tests / lint .-> API
```

## Engineering Highlights

- **Idempotent payment reconciliation** — signed Stripe webhooks upsert on `stripeSubId` / `stripeInvoiceId`, so delivery retries cannot double-count money.
- **Bounded dunning ledger** — per-invoice attempts with a unique `(invoiceId, attemptNumber)` constraint, 3 attempts, then terminal `SUSPENDED` + `VOID`.
- **Split-session auth** — short-lived JWT access tokens plus refresh tokens signed with a distinct secret.
- **Strict runtime validation** — a Zod environment schema fails fast at boot when required configuration is missing.
- **Observability** — pino structured logs with request-ID correlation and a centralized `AppError` handler.

## Tech Stack

[![CI](https://github.com/wehamed/nabd/actions/workflows/ci.yml/badge.svg)](https://github.com/wehamed/nabd/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/wehamed/nabd?style=flat-square)](https://github.com/wehamed/nabd/releases)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-20-339933?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-5-000000?style=flat-square&logo=express&logoColor=white)](https://expressjs.com/)
[![Next.js](https://img.shields.io/badge/Next.js-14-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?style=flat-square&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![Redis](https://img.shields.io/badge/Redis-7-DC382D?style=flat-square&logo=redis&logoColor=white)](https://redis.io/)
[![BullMQ](https://img.shields.io/badge/BullMQ-5-C62828?style=flat-square)](https://docs.bullmq.io/)
[![Stripe](https://img.shields.io/badge/Stripe-22-635BFF?style=flat-square&logo=stripe&logoColor=white)](https://stripe.com/)
[![Zod](https://img.shields.io/badge/Zod-4-3E67B1?style=flat-square&logo=zod&logoColor=white)](https://zod.dev/)
[![Vitest](https://img.shields.io/badge/Vitest-4-6E9F18?style=flat-square&logo=vitest&logoColor=white)](https://vitest.dev/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker&logoColor=white)](https://www.docker.com/)
[![CI](https://img.shields.io/badge/CI-GitHub%20Actions-2088FF?style=flat-square&logo=githubactions&logoColor=white)](.github/workflows/ci.yml)
[![license](https://img.shields.io/badge/license-MIT%20License%20%C2%A9%202026%20Hamed%20Elaraby-3DA639?style=flat-square)](LICENSE)

## Architecture Overview

FitPulse-Platform is a modular monolith with two deployable units: a Node.js/Express API (all logic under `src/`) and a Next.js client under `frontend/`. Feature modules (`auth`, `plans`, `subscriptions`, `billing`, `dunning`, `programs`, `webhooks`) each encapsulate HTTP routes plus a service layer; cross-cutting concerns (Zod-validated config, pino logging, JWT guards, error handler, request-ID correlation) are isolated in `src/config`, `src/middleware`, and `src/shared`.

- **Tenancy model** — single-organization, role-scoped isolation (`COACH`/`CLIENT` enums enforced at the JWT and Prisma layers), not tenant-siloed schemas.
- **API layer** — REST under `/api/v1`, role-aware access control (`authenticate` + `requireRole`), internal service-to-service calls gated by an API key, Swagger UI generated from swagger-jsdoc annotations.
- **Background job pipeline** — BullMQ queues (`billing`, `dunning`) over Redis 7 with workers spawned at boot; `invoice.payment_failed` webhooks enqueue dunning work with automatic BullMQ retry.
- **Scheduling & recovery** — the dunning worker performs a bounded (3-attempt) retry ledger per invoice via Stripe `invoices.pay`, then transitions the subscription to `SUSPENDED` and voids the invoice at exhaustion.
- **Payment reconciliation** — signed Stripe webhooks drive subscription and invoice state as the source of truth, using idempotent upserts keyed on `stripeSubId`/`stripeInvoiceId`.

## Core Capabilities & Key Technical Specifications

- **Authentication** — registration, login, email verification and password-reset flows; bcryptjs password hashing; short-lived JWT access tokens plus refresh tokens signed with a distinct secret (`src/middleware/jwt.ts`).
- **Authorization** — `requireRole("COACH" | "CLIENT")` middleware; `requireApiKey` for internal routes.
- **Stripe subscriptions** — checkout session completion, customer portal, subscription lifecycle transitions (trialing/active/past-due/canceled), webhook auto-provisioning of customers via `ensureUser`.
- **Dunning** — `MAX_ATTEMPTS = 3`, per-invoice `PaymentAttempt` ledger with unique `(invoiceId, attemptNumber)`, terminal `SUSPENDED` + `VOID` state.
- **Content delivery** — coach-authored programs containing ordered `Video` entries and downloadable `NutritionPlan` PDFs; client access gated behind subscription state.
- **Data model** — PostgreSQL 16 via Prisma 7 with the `@prisma/adapter-pg` driver adapter; CUID primary keys, domain enums (`SubscriptionStatus`, `InvoiceStatus`, `BillingInterval`, `PaymentAttemptStatus`), unique constraints on Stripe foreign IDs.
- **Validation** — Zod 4 schema for environment configuration; the process exits at boot if required variables are missing (`src/config/env.ts`).
- **Observability** — pino structured logging with per-request correlation IDs and a centralized `AppError`-aware error handler.
- **Runtime correctness** — ESM (`"type": "module"`), typed `tsx` dev runner, strict `tsc` production build.

## Stack & Infrastructure Matrix

| Layer | Technology | Specification |
| --- | --- | --- |
| Language | TypeScript | `^6.0.3`, strict, ESM |
| Backend runtime | Node.js | 20+ (CI pins Node 20, `ubuntu-latest`) |
| Backend framework | Express | `^5.2.1`, `helmet` 8 + `cors` |
| Frontend | Next.js 14 App Router | React 18, Tailwind CSS 3, TypeScript |
| Database | PostgreSQL 16 | `@prisma/adapter-pg` driver adapter |
| ORM / migrations | Prisma 7 | `^7.8.0`, `prisma.config.ts`, versioned migrations |
| Queue broker | Redis 7 | `redis:7-alpine` (compose), ioredis `^5.11.1` |
| Job processing | BullMQ 5 | `billing` + `dunning` queues, boot-time workers |
| Payments | Stripe 22 | Checkout, Customer Portal, signed webhooks |
| Auth | JWT | `jsonwebtoken` 9, access/refresh split, bcryptjs |
| Validation | Zod | `^4.4.3`, env + request schemas |
| Logging / docs | Pino 10 / Swagger | swagger-jsdoc + swagger-ui-express |
| Testing | Vitest 4 | unit/integration suites (`src/tests/`) |
| Containerization | Docker / docker-compose | backend `Dockerfile`, Postgres 16 + Redis 7 |
| CI/CD | GitHub Actions | typecheck, Prisma generate, tests, frontend lint |

## Getting Started / Setup & Deployment

Prerequisites: Node.js 20+, Docker (for local Postgres/Redis), and a Stripe account in test mode.

```bash
# 1. Install dependencies
npm install

# 2. Configure environment (then fill secrets in .env)
cp .env.example .env

# 3. Provision local infrastructure (PostgreSQL 16 + Redis 7)
docker-compose up -d

# 4. Generate the Prisma client and apply migrations
npm run db:generate
npm run db:migrate

# 5. Start the API in watch mode (http://localhost:3001, health: /health)
npm run dev

# 6. Start the frontend dev server (http://localhost:3000)
cd frontend
npm install
npm run dev
cd ..
```

Production build and tests (from repository root):

```bash
npm run build          # tsc -> dist/
npm run start          # node dist/app.js
npm test               # vitest run
npm run test:watch     # vitest (watch mode)
```

Frontend (in `frontend/`): `npm run build`, `npm run start`, `npm run lint`.

Stripe webhook wiring (test mode) — replay signed events into the local API:

```bash
stripe listen --forward-to localhost:3001/api/v1/webhooks/stripe
```

Copy the printed `whsec_...` secret into `STRIPE_WEBHOOK_SECRET` in `.env`. The webhook route consumes the raw body and verifies the signature via `stripe.webhooks.constructEvent`.

Key environment variables (full contract in `.env.example`): `DATABASE_URL`, `REDIS_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `FRONTEND_URL`, `INTERNAL_API_KEY`, and SMTP settings for transactional email.

## Security & Governance

- Webhook endpoints verify Stripe signatures against `STRIPE_WEBHOOK_SECRET`; the raw-body middleware preserves payload integrity for `constructEvent`.
- Password hashes stored via bcryptjs; access and refresh tokens signed with independent secrets.
- Role-based authorization (`requireRole`) and an `INTERNAL_API_KEY` guard for service-to-service routes; 401/403 typed errors on failure.
- Helmet security headers and CORS configured on the Express application.
- All environment secrets validated by Zod at startup; the process refuses to boot with invalid config; `.env` is git-ignored and never committed.
- Idempotent payment reconciliation via unique Stripe foreign IDs and `upsert` semantics — replaying webhooks is safe.
- Structured logging with correlation IDs supports audit and traceability; centralized error handler prevents stack leakage.
- Responsible-disclosure policy documented in `SECURITY.md`; release history in `CHANGELOG.md`.

## License

MIT License — Copyright © 2026 Hamed Elaraby.
