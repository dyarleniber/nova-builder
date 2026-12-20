# nova-builder

SaaS that helps small business owners manage social media content with AI. Passwordless magic-link sign-in, guided onboarding, brand kit, and AI-assisted post generation.

This is a **pnpm workspace** orchestrated by **Nx**. Requires **Node.js >= 24** and **pnpm >= 11**.

## Architecture

```
┌─────────────┐     ┌──────────────────────┐     ┌──────────────┐
│  apps/web   │────▶│      apps/api        │────▶│ MongoDB      │
│  Next.js    │     │ Express + Better Auth│     │ Redis        │
└─────────────┘     │                      │────▶│ R2 (S3)      │
                    │  enqueues jobs ──────┼──┐  │ Resend       │
                    └──────────────────────┘  │  │ Gemini       │
                                              ▼  └──────────────┘
                                    ┌──────────────────┐
                                    │   apps/worker    │
                                    │ BullMQ consumers │
                                    └──────────────────┘
```

- **Web** — Next.js App Router UI. Talks only to the API; no secrets beyond `NEXT_PUBLIC_API_BASE_URL`.
- **API** — Express REST API. Hosts Better Auth (magic link), validates requests, writes to MongoDB, enqueues background jobs on Redis, uses R2 for uploads, Resend for email, Gemini for some AI calls.
- **Worker** — Long-running BullMQ process. Consumes ingestion, classification, and generation jobs. Shares MongoDB, Redis, R2, and Gemini with the API.

Auth uses session cookies. In production, web and API must share a root domain (e.g. `app.example.com` + `api.example.com`) so cookies work across both.

## Repository structure

```
nova-builder/
├── apps/
│   ├── web/              # Next.js frontend
│   ├── api/              # Express REST API + Better Auth
│   └── worker/           # BullMQ background workers
├── packages/
│   ├── types/            # Shared TypeScript types (@nova-builder/types)
│   ├── validators/       # Shared Zod schemas (@nova-builder/validators)
│   ├── eslint-config/    # Shared ESLint flat config
│   └── tsconfig/         # Shared TypeScript base configs
├── docs/                 # Product / backend / frontend plans
├── docker-compose.yml    # Local MongoDB, Redis, MinIO
└── AGENTS.md             # Conventions for contributors and AI agents
```

Env var lists live in each app’s `.env.example`. Never commit real `.env` files.

## Local setup

### Prerequisites

- Node.js 24+ (see `.nvmrc`)
- pnpm 11+
- [Podman](https://podman.io/) with Compose (scripts use `podman compose`; Docker Compose may work if you alias accordingly)

### Steps

1. **Clone and install**

    ```bash
    git clone <repo-url> nova-builder
    cd nova-builder
    pnpm install
    ```

2. **Create env files**

    ```bash
    cp apps/api/.env.example apps/api/.env
    cp apps/web/.env.example apps/web/.env
    cp apps/worker/.env.example apps/worker/.env
    ```

3. **Add a Gemini API key** in `apps/api/.env` and `apps/worker/.env`  
   Get one at [Google AI Studio](https://aistudio.google.com/apikey).  
   Leave the other defaults as-is for local MinIO / MongoDB / Redis.

4. **Start local infrastructure** (MongoDB replica set, Redis, MinIO)

    ```bash
    pnpm services:up
    ```

5. **Start all apps**

    ```bash
    pnpm dev
    ```

    - Web: http://localhost:3000
    - API: http://localhost:3001
    - Worker: runs in the same `pnpm dev` process group

6. **Sign in**

    Open http://localhost:3000/sign-in, enter any email, then copy the magic-link `url` from the API terminal (`DEV magic link — paste this URL…`) into your browser.

### Local services

| Service       | URL / notes                                                      |
| ------------- | ---------------------------------------------------------------- |
| MinIO console | http://localhost:9001 — user `minioadmin`, password `minioadmin` |
| Stop infra    | `pnpm services:down`                                             |
| Wipe volumes  | `pnpm services:reset`                                            |

### Common commands

```bash
pnpm build        # build all packages and apps
pnpm lint         # lint everything
pnpm typecheck    # typecheck everything
pnpm test         # run tests
pnpm format       # Prettier

# Single package
pnpm exec nx run @nova-builder/api:build
pnpm exec nx run @nova-builder/web:dev
```

Contributor conventions (apps, packages, testing) live in [`AGENTS.md`](AGENTS.md).

## Deploy

Intended stack for testing / production:

| Piece                  | Host          |
| ---------------------- | ------------- |
| Frontend (`apps/web`)  | Vercel        |
| API (`apps/api`)       | Railway       |
| Worker (`apps/worker`) | Railway       |
| Redis                  | Railway Redis |
| Database               | MongoDB Atlas |
| Object storage         | Cloudflare R2 |
| Email                  | Resend        |
| AI                     | Google Gemini |

### Before you start

Provision:

1. **MongoDB Atlas** — cluster + DB user + network access (allow Railway; `0.0.0.0/0` is fine for early testing). Connection string like `mongodb+srv://…/nova-builder`.
2. **Cloudflare R2** — bucket, API token (access key + secret), public URL (custom domain or R2 public URL). Set bucket CORS so your web origin can `PUT` via presigned URLs.
3. **Resend** — API key + verified sending domain.
4. **Gemini** — API key from AI Studio.

**Domain / auth:** Full magic-link login needs web and API on the same root domain, e.g. `https://app.yourdomain.com` and `https://api.yourdomain.com`, with `AUTH_COOKIE_DOMAIN=.yourdomain.com`. Default `*.vercel.app` + `*.up.railway.app` hostnames are fine for API/worker/Redis smoke tests, but session cookies will not work across those two platforms.

**Code gaps to address before full browser E2E:**

- Production CORS: the API currently allows localhost only (`apps/api/src/server.ts`). Deployed web → API calls need CORS for your web origin(s).
- Add your R2 public hostname to `images.remotePatterns` in `apps/web/next.config.ts` if it is not already listed.

Canonical env lists: `apps/api/.env.example`, `apps/worker/.env.example`, `apps/web/.env.example`.

### 1. Railway — Redis

In a Railway project: **New → Database → Redis**. Note the `REDIS_URL` (or reference it from other services).

### 2. Railway — API

New service from this repo (root directory = repo root).

**Build**

```bash
pnpm install --frozen-lockfile && pnpm exec nx run @nova-builder/api:build
```

**Start**

```bash
pnpm exec nx run @nova-builder/api:start
```

**Health check:** `GET /health`

**Environment variables**

| Variable                                    | Notes                                                               |
| ------------------------------------------- | ------------------------------------------------------------------- |
| `NODE_ENV`                                  | `production`                                                        |
| `PORT`                                      | e.g. `3001` (or Railway’s assigned port)                            |
| `API_BASE_URL`                              | Public API URL, e.g. `https://api.yourdomain.com`                   |
| `TRUSTED_ORIGINS`                           | Comma-separated web origins, e.g. `https://app.yourdomain.com`      |
| `BETTER_AUTH_SECRET`                        | Random string, min 32 characters                                    |
| `AUTH_COOKIE_DOMAIN`                        | `.yourdomain.com` (empty only if not using cross-subdomain cookies) |
| `MONGODB_URI`                               | Atlas connection string                                             |
| `REDIS_URL`                                 | Railway Redis URL                                                   |
| `R2_ENDPOINT`                               | `https://<ACCOUNT_ID>.r2.cloudflarestorage.com`                     |
| `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` | R2 API token                                                        |
| `R2_BUCKET_NAME`                            | Bucket name                                                         |
| `R2_PUBLIC_URL`                             | Public base URL for objects                                         |
| `EMAIL_TRANSPORT`                           | `resend`                                                            |
| `RESEND_API_KEY` / `EMAIL_FROM`             | Resend credentials                                                  |
| `GEMINI_API_KEY`                            | Gemini key                                                          |

Attach a custom domain when ready (e.g. `api.yourdomain.com`).

### 3. Railway — Worker

Second service from the same repo. No public domain required.

**Build**

```bash
pnpm install --frozen-lockfile && pnpm exec nx run @nova-builder/worker:build
```

**Start**

```bash
pnpm exec nx run @nova-builder/worker:start
```

**Environment variables**

| Variable         | Notes        |
| ---------------- | ------------ |
| `NODE_ENV`       | `production` |
| `MONGODB_URI`    | Same as API  |
| `REDIS_URL`      | Same as API  |
| `R2_*`           | Same as API  |
| `GEMINI_API_KEY` | Same as API  |

Worker does not need auth or Resend variables.

### 4. Vercel — Web

Import the GitHub repo.

- Framework: Next.js
- Ensure shared packages build before the web app (Nx `dependsOn: ["^build"]`). Typical approach from repo root:

    ```bash
    pnpm install --frozen-lockfile && pnpm exec nx run @nova-builder/web:build
    ```

- **Env:** `NEXT_PUBLIC_API_BASE_URL=https://api.yourdomain.com` (set at **build** time; redeploy after changing it)

Attach custom domain when ready (e.g. `app.yourdomain.com`).

### 5. DNS (when using a custom domain)

| Host              | Points to        |
| ----------------- | ---------------- |
| `app`             | Vercel           |
| `api`             | Railway API      |
| Assets (optional) | R2 custom domain |

### Env matrix

| Variable                                             | Vercel | Railway API | Railway Worker |
| ---------------------------------------------------- | :----: | :---------: | :------------: |
| `NEXT_PUBLIC_API_BASE_URL`                           |   ✓    |             |                |
| `API_BASE_URL`, `TRUSTED_ORIGINS`, auth, email       |        |      ✓      |                |
| `MONGODB_URI`, `REDIS_URL`, `R2_*`, `GEMINI_API_KEY` |        |      ✓      |       ✓        |

### Smoke checks

1. `GET https://api…/health` → OK
2. Sign-in magic link (needs shared domain + CORS)
3. Upload an asset (R2 + bucket CORS)
4. Trigger generation (worker + Redis + Gemini)
5. `GET https://api…/health/workers` → workers reachable

## CI

PRs and pushes to `main` run lint, typecheck, test, and build via `.github/workflows/ci.yml` (`nx affected`). There is no deploy workflow yet — deploy from Vercel and Railway connected to the repo.
