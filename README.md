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

**Domain / auth:** Full magic-link login needs web and API on the same root domain, e.g. `https://app.yourdomain.com` and `https://api.yourdomain.com`, with `AUTH_COOKIE_DOMAIN=.yourdomain.com`. Default `*.vercel.app` + `*.up.railway.app` hostnames are fine for API/worker/Redis smoke tests, but session cookies will not work across those two platforms. If the domain was bought at GoDaddy and Cloudflare now manages DNS, follow [Domain setup (GoDaddy + Cloudflare)](#5-domain-setup-godaddy--cloudflare).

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

### 5. Domain setup (GoDaddy + Cloudflare)

Use this when the domain was registered at GoDaddy and Cloudflare is now the DNS host. Leave the domain registered at GoDaddy. Do **not** change nameservers back to GoDaddy, and do **not** add these records in GoDaddy DNS.

Replace `yourdomain.com` with the real domain.

Target hostnames:

| Hostname                | Used for                      |
| ----------------------- | ----------------------------- |
| `app.yourdomain.com`    | Web app (Vercel)              |
| `api.yourdomain.com`    | API (Railway)                 |
| `assets.yourdomain.com` | Public images (Cloudflare R2) |

#### 5.1 Confirm Cloudflare owns DNS

1. In Cloudflare, open the domain → **Overview**. Status should be **Active**.
2. Copy the two Cloudflare nameservers (for example `ada.ns.cloudflare.com`).
3. In GoDaddy → domain → **Nameservers**, confirm those same Cloudflare nameservers are set.

If GoDaddy still shows GoDaddy nameservers, switch them to the Cloudflare pair and wait until Cloudflare shows **Active**. After that, create every record below in Cloudflare.

#### 5.2 Add the custom domains in Vercel and Railway first

Do this before creating DNS records, so you can copy the exact targets those dashboards show.

1. **Vercel** → project → **Settings → Domains** → add `app.yourdomain.com`. Copy the CNAME target from **View DNS configuration**.
2. **Railway** → API service → **Settings → Public Networking → Custom Domain** → add `api.yourdomain.com`. Copy both the **CNAME** target (like `xxxxx.up.railway.app`) and the **TXT** verification record. Railway will not route traffic until the TXT record is present.

The worker does not need a public domain.

#### 5.3 Create the Cloudflare DNS records

In Cloudflare → domain → **DNS → Records**, add:

| Type  | Name               | Target / value           | Proxy status    |
| ----- | ------------------ | ------------------------ | --------------- |
| CNAME | `app`              | The Vercel CNAME target  | DNS only (grey) |
| CNAME | `api`              | The Railway CNAME target | DNS only (grey) |
| TXT   | Railway’s TXT name | Railway’s TXT value      | DNS only        |

Keep `app` and `api` on **DNS only** (grey cloud) until Vercel and Railway show the domains as valid and HTTPS works. Cloudflare’s orange-cloud proxy can block certificate checks.

If a leftover `A`, `AAAA`, or `CNAME` already exists for `app` or `api`, delete it first.

Wait until:

- Vercel shows `app.yourdomain.com` as valid
- Railway shows `api.yourdomain.com` as verified
- `https://api.yourdomain.com/health` returns OK
- `https://app.yourdomain.com` loads the web app

#### 5.4 Attach the R2 assets hostname

The R2 bucket must be in the **same Cloudflare account** as the domain.

1. Cloudflare → **R2** → your bucket → **Settings → Custom Domains → Add**.
2. Enter `assets.yourdomain.com` and connect it. Cloudflare creates the DNS record.
3. Set `R2_PUBLIC_URL=https://assets.yourdomain.com` on the API and worker.
4. Allow the web origin in the bucket CORS config so the browser can `PUT` via presigned URLs:

```json
[
    {
        "AllowedOrigins": ["https://app.yourdomain.com"],
        "AllowedMethods": ["GET", "PUT", "HEAD"],
        "AllowedHeaders": ["*"],
        "MaxAgeSeconds": 3600
    }
]
```

5. Add `assets.yourdomain.com` to `images.remotePatterns` in `apps/web/next.config.ts` if it is not already listed, then redeploy the web app.

#### 5.5 Verify the sending domain in Resend

Magic-link mail in production uses Resend, which must send from your domain.

1. Resend → **Domains** → add `yourdomain.com` (or a subdomain such as `auth.yourdomain.com`).
2. Copy the DNS records Resend shows (usually DKIM, SPF, and optionally DMARC).
3. Add those records in Cloudflare DNS, not GoDaddy.
4. Wait until Resend marks the domain **Verified**.
5. Set `EMAIL_FROM` to an address on that verified domain, e.g. `Nova Builder <noreply@yourdomain.com>`.

#### 5.6 Point the apps at the custom domain

Update production env vars, then redeploy. `NEXT_PUBLIC_API_BASE_URL` is baked in at **build** time, so the Vercel project must be rebuilt after changing it.

| Where                | Variable                   | Value                           |
| -------------------- | -------------------------- | ------------------------------- |
| Vercel               | `NEXT_PUBLIC_API_BASE_URL` | `https://api.yourdomain.com`    |
| Railway API          | `API_BASE_URL`             | `https://api.yourdomain.com`    |
| Railway API          | `TRUSTED_ORIGINS`          | `https://app.yourdomain.com`    |
| Railway API          | `AUTH_COOKIE_DOMAIN`       | `.yourdomain.com`               |
| Railway API + worker | `R2_PUBLIC_URL`            | `https://assets.yourdomain.com` |

Also set the API CORS allowlist to `https://app.yourdomain.com`. The current CORS helper only allows localhost, so browser calls from the deployed web app will fail until that is updated.

#### 5.7 Check DNS from your machine

```bash
dig CNAME app.yourdomain.com +short
dig CNAME api.yourdomain.com +short
dig TXT api.yourdomain.com +short
curl -I https://api.yourdomain.com/health
```

The CNAME answers should match the Vercel and Railway targets. If `dig` returns Cloudflare IPs instead, the record is still proxied; switch it back to DNS only and retry.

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
