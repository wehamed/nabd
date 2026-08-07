# FitPulse-Platform

**A production-grade fitness training and gym subscription platform** — a full-stack application with an Express + TypeScript API, a Next.js frontend, Stripe-powered subscriptions, and background job processing.

[![License: MIT](https://img.shields.io/badge/license-MIT-brightgreen)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-brightgreen)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-brightgreen)](https://nodejs.org/)
[![Next.js](https://img.shields.io/badge/Next.js-14-brightgreen)](https://nextjs.org/)
[![Prisma](https://img.shields.io/badge/Prisma-7-brightgreen)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-brightgreen)](https://www.postgresql.org/)
[![Stripe](https://img.shields.io/badge/Stripe-Subscriptions-brightgreen)](https://stripe.com/)
[![CI](https://img.shields.io/badge/CI-GitHub%20Actions-brightgreen)](.github/workflows/ci.yml)

FitPulse-Platform lets fitness coaches publish training programs, manage pricing plans, and run subscriptions — while clients browse plans, subscribe, and access their training content. Payments, billing, and failed-payment recovery (dunning) are handled end-to-end with Stripe.

---

## Features

- **Authentication & account management** — registration, login, JWT access/refresh tokens, email verification, and password reset.
- **Coach & client roles** — coaches create and manage training programs, videos, and nutrition plans; clients subscribe and access gated content.
- **Pricing plans** — CRUD for subscription plans with configurable pricing via `plans` module.
- **Stripe subscriptions & billing** — checkout sessions, customer portal, subscription lifecycle, and invoice handling.
- **Automatic dunning** — background jobs recover failed payments and manage subscription states.
- **Stripe webhooks** — signed event handling for subscription and payment lifecycle events.
- **Background job processing** — BullMQ + Redis queues (`jobs/`) for durable, retried work.
- **Production-grade API design** — request correlation IDs, centralized error handling, pino structured logging, and Zod-validated environment configuration.
- **Swagger/OpenAPI documentation** served via Swagger UI.
- **Tests** — Vitest unit/integration suite for core modules (dunning, plans).
- **CI pipeline** — typecheck, Prisma client generation, tests, and frontend linting on every push/PR (GitHub Actions).

## Tech Stack

| Layer       | Technology                                                          |
| ----------- | ------------------------------------------------------------------- |
| Frontend    | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS         |
| Backend     | Node.js, Express 5, TypeScript                                      |
| Database    | PostgreSQL 16 with Prisma ORM 7 (driver adapter)                    |
| Auth        | JWT (access + refresh tokens), bcryptjs                             |
| Payments    | Stripe (subscriptions, checkout, customer portal, webhooks)         |
| Jobs        | BullMQ + ioredis (Redis)                                            |
| Validation  | Zod (request + environment validation)                              |
| Logging     | Pino structured logging                                             |
| Docs        | Swagger UI / swagger-jsdoc                                          |
| Testing     | Vitest                                                              |
| Container   | Docker + docker-compose                                             |

## Architecture

FitPulse-Platform follows a modular monolith with a clear separation between a **Node.js/Express API backend** and a **Next.js frontend**.

### Backend (Express + TypeScript)

The API lives under `src/` and is organized into feature **modules**. Each module encapsulates its own HTTP routes (`routes.ts`) and business logic (`service.ts`), keeping concerns isolated and testable:

- `auth` — authentication, JWT issuance, email verification.
- `plans` — subscription plan management.
- `subscriptions` — Stripe checkout, portal, and subscription state.
- `billing` — invoices and billing operations.
- `dunning` — recovery of failed payments (service-only; driven by background jobs).
- `programs` — training programs, videos, and nutrition plans (coach + client-facing routes).
- `webhooks` — signed Stripe webhook ingestion.

Cross-cutting infrastructure lives in `src/middleware/` (auth guards, error handler, request ID, JWT helpers), `src/shared/` (Prisma client, pino logger, errors, shared types), and `src/config/` (Zod-validated environment). Durable, retried background work (e.g., dunning sweeps) is handled by BullMQ in `src/jobs/` (`queue.ts` + `workers.ts`).

### Frontend (Next.js)

The `frontend/` directory is a Next.js 14 application using the App Router, styled with Tailwind CSS. It renders the landing page, pricing, auth pages, and a role-aware dashboard, and communicates with the backend through a typed API client in `frontend/lib/api.ts`.

### Data flow

```
Next.js frontend ──HTTP──▶ Express API (src/)
                              │
                  ┌───────────┼─────────────┐
                  ▼           ▼             ▼
               Prisma     Stripe API     BullMQ + Redis
              PostgreSQL  (billing,        (jobs)
                            webhooks)
```

## Project Structure

```
FitPulse-Platform/
├── src/                            # Express + TypeScript backend
│   ├── app.ts                      # Application entry point
│   ├── config/
│   │   └── env.ts                  # Zod-validated environment config
│   ├── middleware/
│   │   ├── auth.ts                 # Auth guards (coach/client roles)
│   │   ├── errorHandler.ts         # Centralized error handling
│   │   ├── jwt.ts                  # JWT sign/verify helpers
│   │   └── requestId.ts            # Per-request correlation IDs
│   ├── modules/                    # Feature modules (routes + service)
│   │   ├── auth/                   # Registration, login, JWT, email
│   │   ├── billing/                # Invoices & billing
│   │   ├── dunning/                # Failed-payment recovery (jobs)
│   │   ├── plans/                  # Pricing plans
│   │   ├── programs/               # Training programs, videos, nutrition
│   │   ├── subscriptions/          # Stripe subscriptions & checkout
│   │   └── webhooks/               # Stripe webhook handling
│   ├── routes/
│   │   └── index.ts                # Aggregates all API routes under /api/v1
│   ├── shared/
│   │   ├── errors.ts               # Error classes
│   │   ├── logger.ts               # Pino logger
│   │   ├── prisma.ts               # Prisma client singleton
│   │   └── types.ts                # Shared type definitions
│   ├── jobs/
│   │   ├── queue.ts                # BullMQ queue definitions
│   │   └── workers.ts              # Background job workers
│   └── tests/
│       ├── dunning.test.ts         # Dunning module tests
│       └── plans.test.ts           # Plans module tests
├── prisma/
│   ├── migrations/                 # Versioned SQL migrations
│   ├── schema.prisma               # Database schema
│   └── seed.ts                     # Seed data
├── frontend/                       # Next.js frontend
│   ├── app/                        # App Router pages (landing, pricing, auth, dashboard)
│   ├── components/                 # Shared UI components
│   └── lib/
│       └── api.ts                  # API client
├── scripts/                        # Auxiliary scripts
├── .github/
│   └── workflows/
│       └── ci.yml                  # CI pipeline
├── docker-compose.yml              # Local PostgreSQL + Redis
├── Dockerfile                      # Backend container
├── prisma.config.ts
├── vitest.config.ts
├── tsconfig.json
├── .env.example
└── package.json
```

## Getting Started

### Prerequisites

- **Node.js** 20+ (CI runs on Node 20)
- **PostgreSQL** 16+ (local install or via `docker-compose.yml`)
- **Redis** (optional — required only for background job queues)
- A **Stripe** account in test mode (for subscriptions, billing, and webhooks)

### 1. Clone & install

```bash
git clone https://github.com/your-org/FitPulse-Platform.git
cd FitPulse-Platform
npm install
```

### 2. Configure environment variables

Copy the example environment file and fill in your values:

```bash
cp .env.example .env
```

Key variables — see the [Environment Variables](#environment-variables) table below for the full list:

```
PORT=3001
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/fitness_platform
JWT_SECRET=...
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

> **Tip:** Use `docker-compose up -d` to spin up a local PostgreSQL and Redis instance matching the default `.env` values.

### 3. Prepare the database

```bash
npx prisma migrate dev
```

### 4. Run the backend

```bash
npm run dev
```

The API starts at `http://localhost:3001` (health check: `http://localhost:3001/health`).

### 5. Run the frontend

```bash
cd frontend
npm install
npm run dev
```

The app is served at `http://localhost:3000`.

### 6. Wire up Stripe webhooks (test mode)

```bash
stripe listen --forward-to localhost:3001/api/v1/webhooks/stripe
```

Copy the printed `whsec_...` signing secret into `STRIPE_WEBHOOK_SECRET` in `.env`.

## Scripts

All scripts run from the repository root unless noted otherwise.

| Script            | Command                    | Description                                        |
| ----------------- | -------------------------- | -------------------------------------------------- |
| `dev`             | `tsx watch src/app.ts`     | Start the backend in watch mode                    |
| `build`           | `tsc`                      | Compile TypeScript to `dist/`                      |
| `start`           | `node dist/app.js`         | Run the compiled backend in production             |
| `test`            | `vitest run`               | Run the test suite once                            |
| `test:watch`      | `vitest`                   | Run tests in watch mode                            |
| `db:generate`     | `prisma generate`          | Generate the Prisma client                         |
| `db:push`         | `prisma db push`           | Push the Prisma schema to the database             |
| `db:migrate`      | `prisma migrate dev`       | Create and apply a development migration           |

### Frontend scripts (in `frontend/`)

| Script  | Command      | Description                             |
| ------- | ------------ | --------------------------------------- |
| `dev`   | `next dev`   | Start the Next.js dev server            |
| `build` | `next build` | Production build of the frontend        |
| `start` | `next start` | Run the production frontend build       |
| `lint`  | `next lint`  | Lint the frontend codebase              |

## Environment Variables

Configuration is validated at startup with Zod in `src/config/env.ts`; the app exits if a required variable is missing.

| Variable               | Description                                            | Required |
| ---------------------- | ------------------------------------------------------ | -------- |
| `PORT`                 | Port for the API server (default `3001`)               | No       |
| `NODE_ENV`             | Runtime environment (`development`/`production`/`test`) | No       |
| `DATABASE_URL`         | PostgreSQL connection string                           | **Yes**  |
| `REDIS_URL`            | Redis connection URL for BullMQ job queues             | No       |
| `INTERNAL_API_KEY`     | Internal/API key for service-to-service calls          | No       |
| `JWT_SECRET`           | Secret used to sign access tokens                      | **Yes**  |
| `JWT_REFRESH_SECRET`   | Secret used to sign refresh tokens                     | **Yes**  |
| `STRIPE_SECRET_KEY`    | Stripe API key (use `sk_test_...` in development)      | **Yes**  |
| `STRIPE_WEBHOOK_SECRET`| Stripe webhook signing secret (`whsec_...`)            | **Yes**  |
| `STRIPE_PRICE_ID`      | Default Stripe price ID for the monthly subscription   | No       |
| `FRONTEND_URL`         | Frontend origin for redirects/CORS (default `http://localhost:3000`) | No |
| `SMTP_HOST`            | SMTP host for email sending                            | No       |
| `SMTP_PORT`            | SMTP port                                              | No       |
| `SMTP_USER`            | SMTP username                                          | No       |
| `SMTP_PASS`            | SMTP password                                          | No       |
| `EMAIL_FROM`           | Sender address for outgoing emails                     | No       |

## API

The API is served under `/api/v1` with Swagger documentation available through the running server. Modules expose:

| Area          | Routes (prefix)                     |
| ------------- | ----------------------------------- |
| Auth          | `/api/v1/auth`                      |
| Plans         | `/api/v1/plans`                     |
| Subscriptions | `/api/v1/subscriptions`             |
| Billing       | `/api/v1/invoices`                  |
| Webhooks      | `/api/v1/webhooks/stripe`           |
| Programs      | `/api/v1/programs`                  |
| Client access | `/api/v1/client/programs`           |

## Testing

```bash
npm test          # run the Vitest suite once
npm run test:watch
```

CI (GitHub Actions) runs typechecking (`npm run build`), Prisma client generation, the Vitest suite, and frontend linting on every push/PR to `main` — see `.github/workflows/ci.yml`.

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) first and open an issue or pull request. See [CHANGELOG.md](CHANGELOG.md) for release notes.

## Security

Report security vulnerabilities privately — see [SECURITY.md](SECURITY.md) for the responsible-disclosure policy.

## License

This project is released under the [MIT License](LICENSE).
