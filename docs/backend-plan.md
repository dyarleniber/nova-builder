# Backend Feature & Endpoint Plan — Social Media AI Manager

## How to use this document with Claude Code

Each endpoint is numbered (B1.1, B1.2…) and grouped by domain. The frontend plan (`frontend-plan.md`) references these IDs in the "Backend:" notes for each feature. Build one domain at a time. Within a domain, build endpoints in the order listed.

For each endpoint, the spec includes: **method**, **path**, **purpose**, **inputs**, **outputs**, **side effects**, and **notes**. Side effects (job enqueues, external API calls, emails) are called out explicitly so they don't get forgotten.

Phasing legend:

- **[MVP]** — required for first usable version
- **[POST-MVP]** — second iteration
- **[LATER]** — defer

The MVP backend does NOT yet integrate with Instagram for publishing. It generates content, manages it, and supports a manual share flow. Instagram OAuth and publishing are post-MVP because Meta app review takes 4–8 weeks.

---

## Cross-cutting concerns (apply everywhere)

- **X1. Authentication middleware [MVP]** — every protected route checks for a valid session/token and rejects with 401 otherwise.
- **X2. Workspace scoping [MVP]** — every protected route resolves the active workspace ID from the session and scopes all queries to it. Cross-workspace data leakage is a P0 bug. Every database collection that holds workspace data must have a `workspaceId` field and every query must filter on it.
- **X3. Input validation [MVP]** — every endpoint validates body, query, and params before any business logic runs. Reject with 400 on validation failure with structured error messages.
- **X4. Error handling [MVP]** — standardized error response shape: `{ error: { code, message, details? } }`. Log unexpected errors with request context. Never leak stack traces to clients.
- **X5. Rate limiting [MVP]** — per-user rate limits on expensive endpoints (especially anything that calls an LLM or image generator). Per-workspace daily caps on AI generations to prevent runaway cost.
- **X6. Audit logging [MVP]** — every state-changing action on posts (create, edit, approve, reject, publish, delete) writes an audit log entry with user ID, timestamp, action type, and a diff or payload snapshot. Surfaced in the post detail history (F4.2).
- **X7. Job queue [MVP]** — long-running work (website scraping, content generation, image generation, scheduled publishing) goes through a background job system, never blocks an HTTP request. The HTTP endpoint returns immediately with a job ID; the client polls or subscribes for completion.
- **X8. Generation event logging [MVP]** — every AI call (text, image, embedding) is logged to a `generation_events` collection with: inputs, prompts used, model, output, latency, cost estimate, success/failure, and the post or job it belongs to. Invaluable for debugging quality issues and tracking spend.
- **X9. Webhooks for job completion [MVP]** — workers can notify the API (or the API can poll the queue) so endpoints like "is this post done generating?" return current status without the client hammering the database.
- **X10. Encryption of secrets [MVP]** — OAuth tokens and any third-party credentials stored at rest must be encrypted with a key managed outside the database.
- **X11. Soft deletes [MVP]** — posts, assets, and brand entities are soft-deleted (a `deletedAt` timestamp). Hard delete only after a grace period or on explicit user action.
- **X13. Email delivery (Resend) [MVP]** — every outbound email flows through a single `Emailer` adapter at `infrastructure/email/resendClient.ts` wrapping the Resend SDK. The interface is small: `sendTemplated({ to, template, data })`. Templates live in `infrastructure/email/templates/` as React Email (`@react-email/components`) components or plain HTML strings — pick one convention and stay with it. All product email (welcome, daily approval digest, weekly report, publish-failure notifications) **and** magic-link emails go through this adapter; magic-links are invoked from Better Auth's `sendMagicLink` callback (see B1 setup) which calls `sendTemplated({ template: 'magic-link', data: { url } })`. No webhooks, no second email path.
- **X14. Object storage (Cloudflare R2) [MVP]** — all binary assets (uploads, AI-generated images, scraped images, thumbnails) live in Cloudflare R2 (S3-compatible — no Cloudflare-specific SDK needed). Use `@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner` configured against the R2 endpoint, wrapped in `infrastructure/storage/r2Storage.ts` exposing a minimal `Storage` interface with `putObject`, `getSignedDownloadUrl`, `getSignedUploadUrl`, `deleteObject`. `lib/`, `routes/`, and workers depend only on the interface so we can swap providers later. Client uploads use **pre-signed PUT URLs** — the browser uploads directly to R2; the API never proxies file bytes (see B4.1a / B4.1b for the endpoint flow). Thumbnails are generated in a worker job and stored under a `thumbnails/` key prefix in the same bucket. Public read URLs use either an R2 public bucket binding or signed download URLs — pick one per environment.
- **X15. AI provider abstraction [MVP]** — every call to a text or image model goes through `infrastructure/ai/text/` and `infrastructure/ai/image/`. Each exposes a provider-neutral interface and a factory that selects the adapter from `AI_TEXT_PROVIDER` / `AI_IMAGE_PROVIDER` env vars.
    - **Text** — `TextGenerator.generate({ prompt, system?, temperature?, maxTokens?, jsonSchema? }) => Promise<TextGenerationResult>`. Initial adapter: `vertexTextGenerator.ts` using `@google-cloud/vertexai` (Gemini family). The factory takes a tier — `createTextGenerator({ tier: 'fast' | 'quality' })` — so the multi-stage pipeline (X12) can use a cheaper model for the critic step without knowing the model name. Every call writes a `generation_events` row (X8) automatically — the adapter does this, not the caller.
    - **Image** — `ImageGenerator.generate({ prompt, referenceImageUrls?, aspectRatio?, negativePrompt? }) => Promise<{ buffer, mimeType, providerMetadata }>`. Initial adapter: `vertexImageGenerator.ts` using Vertex AI Imagen. The adapter returns a raw buffer; persisting to R2 (via X14) and creating the `assets` row is the caller's responsibility — keeps the AI layer storage-agnostic.
    - **Rules for both** — `lib/`, `routes/`, and workers may only import from `infrastructure/ai/text` and `infrastructure/ai/image`, never the underlying SDK. Provider quirks (Vertex safety settings, future OpenAI tool calls, Anthropic XML wrapping) live inside the adapter. Tests mock the interface, not the SDK; adapter integration tests are guarded behind an env flag so CI doesn't burn credits. The frontend never sees a provider name.
- **X16. Credentials and environment variables [MVP]** — every integration is configured via environment variables loaded and Zod-validated in `src/config.ts`. The **canonical list of required variables lives in `apps/api/.env.example`** (and `apps/web/.env.example` for the frontend); this plan and the AGENTS files do not enumerate them. When you add an integration, add its variables to `.env.example` with a one-line comment, validate them in `config.ts`, and reference them through the `Config` object — never read `process.env` directly outside `config.ts`. Missing/invalid values fail startup loudly; no silent defaults for secrets. The frontend `.env.example` contains no auth secret, database, AI, R2, or Resend credentials.

---

## B1. Authentication and user management

**Auth model:** passwordless magic link only. No passwords, no username, no social providers. Auth is provided by **Better Auth** hosted **inside this API**, not by any external service. The `magicLink`, `jwt`, and `bearer` plugins are enabled. `emailAndPassword` is disabled.

Separation of concerns:

- **`apps/api`** (this service) — runs Better Auth in-process, owns every collection in MongoDB (including `user`, `session`, `verification`, `jwks` managed by Better Auth), sends magic-link emails via Resend in the `sendMagicLink` callback, and exposes `/api/auth/*` plus our product endpoints (`/me`, `/posts`, …).
- **`apps/web`** — pure frontend. Uses `createAuthClient` from `better-auth/react` against `/api/auth/*` for sign-in and to obtain a short-lived JWT (via the `jwt` plugin) that it attaches as a Bearer token to all other API calls. Never connects to MongoDB.

What the API exposes for auth:

- `POST /api/auth/sign-in/magic-link` — Better Auth, with our `sendMagicLink` callback firing Resend.
- `GET  /api/auth/verify-magic-link` — Better Auth verification endpoint that the link in the email points at; sets the session cookie and redirects to the frontend `callbackURL`.
- `POST /api/auth/sign-out` — Better Auth.
- `GET  /api/auth/get-session` — Better Auth; the frontend middleware uses this to gate routes.
- `GET  /api/auth/token` — `jwt` plugin; returns `{ token }` for the current session, valid 15 minutes.
- `GET  /api/auth/jwks` — `jwt` plugin; the JWKS our own `requireAuth` middleware (and any future microservice) uses for networkless verification.
- `POST /api/auth/change-email`, `GET /api/auth/verify-email-change`, etc. — Better Auth handles email changes natively.

Do **not** hand-roll any of the above. The `/api/auth/*` surface is owned entirely by Better Auth.

What the API owns beyond Better Auth, for user/workspace context:

- `requireAuth` middleware (X1) — verifies the Bearer JWT against the local JWKS (`/api/auth/jwks`) using `jose`. Attaches `req.userId` (the Better Auth user id, from the JWT's `sub` claim).
- `databaseHooks.user.create.after` in `auth.ts` — calls `lib/bootstrapWorkspaceForUser` to create the default workspace + onboarding state and send the welcome email. **Idempotent**.
- `/me` endpoint — hydrates the frontend with user + workspace + onboarding context (and re-runs the bootstrap as a safety net if it hasn't happened yet).

The user table is the standard Better Auth `user` collection (`id`, `email`, `emailVerified`, `name`, `image`, `createdAt`, `updatedAt`) **extended** via Better Auth's `user.additionalFields` with our product fields (`locale`, `timezone`, `notificationPreferences`, `lastSeenAt`). No separate `user_profiles` or mirror collection.

#### Setup (one-time)

The Better Auth configuration lives in `src/auth.ts`. Mount the handler **before** `express.json()` because Better Auth needs the raw body:

```typescript
// src/auth.ts
import { betterAuth } from 'better-auth';
import { mongodbAdapter } from 'better-auth/adapters/mongodb';
import { magicLink, jwt, bearer } from 'better-auth/plugins';
import { mongoClient } from './database.js';
import { sendMagicLinkEmail, sendWelcomeEmail } from './infrastructure/email/index.js';
import { bootstrapWorkspaceForUser } from './lib/bootstrapWorkspaceForUser.js';
import { config } from './config.js';

export const auth = betterAuth({
    secret: config.auth.secret,
    baseURL: config.api.baseUrl,
    trustedOrigins: config.web.trustedOrigins,
    database: mongodbAdapter(mongoClient().db(), { client: mongoClient() }),
    emailAndPassword: { enabled: false },
    user: {
        additionalFields: {
            locale: { type: 'string', required: false, defaultValue: 'en' },
            timezone: { type: 'string', required: false, defaultValue: 'UTC' },
            notificationPreferences: { type: 'string', required: false /* serialized JSON */ },
            lastSeenAt: { type: 'date', required: false }
        }
    },
    advanced: {
        crossSubDomainCookies: {
            enabled: Boolean(config.auth.cookieDomain),
            domain: config.auth.cookieDomain // e.g. ".example.com" in prod; unset in dev
        }
    },
    plugins: [
        magicLink({
            expiresIn: 60 * 15,
            sendMagicLink: async ({ email, url }) => {
                await sendMagicLinkEmail({ to: email, url });
            }
        }),
        jwt({ jwt: { expirationTime: '15m', issuer: config.api.baseUrl } }),
        bearer()
    ],
    databaseHooks: {
        user: {
            create: {
                after: async (user) => {
                    await bootstrapWorkspaceForUser(user.id, user.email);
                    await sendWelcomeEmail({ to: user.email });
                }
            }
        }
    }
});
```

```typescript
// src/server.ts (excerpt)
import { toNodeHandler } from 'better-auth/node';
import { auth } from './auth.js';

app.all('/api/auth/*', toNodeHandler(auth));
app.use(express.json()); // must come AFTER the Better Auth mount
```

The protected-route middleware verifies the Bearer JWT against the local JWKS endpoint Better Auth auto-mounts at `/api/auth/jwks`:

```typescript
// src/infrastructure/auth/requireAuth.ts
import * as jose from 'jose';
import { config } from '../../config.js';

const JWKS = jose.createRemoteJWKSet(new URL(`${config.api.baseUrl}/api/auth/jwks`));

export const requireAuth = async (req, res, next) => {
    const bearer = req.headers.authorization?.replace(/^Bearer\s+/, '');
    if (!bearer) return res.status(401).json({ error: { code: 'UNAUTHENTICATED' } });

    try {
        const { payload } = await jose.jwtVerify(bearer, JWKS, { issuer: config.api.baseUrl });
        req.userId = payload.sub as string;
        next();
    } catch {
        res.status(401).json({ error: { code: 'UNAUTHENTICATED' } });
    }
};
```

`lib/bootstrapWorkspaceForUser.ts` is a single idempotent function (creates the default workspace + onboarding state if they don't exist). The same function is called by the Better Auth `user.create.after` hook and by `/me` as a safety net (B1.1). Both code paths are no-ops on the second call.

### B1.1. Get current user [MVP]

- **GET** `/me`
- **Inputs**: none (Bearer JWT only)
- **Outputs**: `{ user, workspace, onboarding }` — user (id, email, name, image, locale, timezone, notificationPreferences), the active workspace, and onboarding completion status
- **Side effects**: if no workspace exists for this user, calls `bootstrapWorkspaceForUser` (same idempotent function the `databaseHooks.user.create.after` hook uses). Updates `lastSeenAt`.
- **Notes**: the frontend calls this on every app load to hydrate the session. Idempotent — repeated calls do not recreate anything.

### B1.2. Update profile [MVP]

- **PATCH** `/me`
- **Inputs**: `name` (optional), `image` (optional asset URL), `locale`, `timezone`, `notificationPreferences` (all optional)
- **Outputs**: updated user object
- **Side effects**: updates the Better Auth `user` row directly (`auth.api.updateUser({ ... })`). Writes audit log entry.
- **Notes**: email changes are **not** accepted here. The frontend uses Better Auth's built-in change-email flow (`authClient.changeEmail({ newEmail })`), which sends a verification link to the new address through the same `sendMagicLink` pipeline.

### B1.3. Active workspace context [MVP]

- Not a public endpoint — implementation note. Until multi-workspace lands (B10), each user deterministically maps to a single workspace. The `requireWorkspace` middleware resolves it on every request. Cross-workspace data leakage is a P0 bug — see X2.

> All sign-in, sign-out, session, JWT, and email-change endpoints are served by Better Auth itself under `/api/auth/*` — they are not enumerated as `Bx.x` items because there's no code to write for them beyond the Better Auth configuration in `src/auth.ts`. See `apps/api/AGENTS.md` for that configuration.

---

## B2. Onboarding state

The onboarding flow needs to persist progress so the user can resume. Onboarding state is a single document per workspace tracking which step they're on and what's been completed.

### B2.1. Get onboarding state [MVP]

- **GET** `/onboarding`
- Returns: current step, completed steps, any partial data not yet committed to brand kit (e.g. answers in progress).

### B2.2. Update onboarding state [MVP]

- **PATCH** `/onboarding`
- **Inputs**: current step, partial answers (optional)
- Persists progress without yet committing to the canonical brand kit. Useful for resumability.

### B2.3. Ingest website [MVP]

- **POST** `/onboarding/ingest-website`
- **Inputs**: URL
- **Outputs**: job ID
- **Side effects**: enqueues a scraping + analysis job. The job:
    1. Fetches the website (handles redirects, common bot blocks)
    2. Extracts text, images, color palette, fonts used
    3. Runs LLM analysis to derive business name, description, products/services, tone, audience
    4. Categorizes extracted images by best guess (product / place / team / general)
    5. Writes results into the onboarding state as "proposed" brand kit fields
- **Notes**: must time out gracefully (≤ 90s) and return a partial result if some steps fail. Hostile or unreadable sites return a clear "couldn't read your site" error so the frontend can fall back to the questionnaire.

### B2.4. Get website ingestion status [MVP]

- **GET** `/onboarding/ingest-website/:jobId`
- Returns: status (pending/running/done/failed), progress percentage, current step description ("reading site", "analyzing images"…), result payload when done.

### B2.5. Complete onboarding [MVP]

- **POST** `/onboarding/complete`
- Marks onboarding as done. Triggers the initial content generation job (B6.1) and returns its job ID.
- Validates that required brand kit fields are present; rejects with a structured error listing missing fields if not.

---

## B3. Brand kit

The brand kit is the canonical source of truth for content generation. Every field is editable independently after onboarding.

### B3.1. Get brand kit [MVP]

- **GET** `/brand-kit`
- Returns the full brand kit for the active workspace.

### B3.2. Update brand kit [MVP]

- **PATCH** `/brand-kit`
- **Inputs**: any subset of brand kit fields (business basics, visual identity, tone, audience, competitors)
- Partial updates are supported. Saves immediately. Returns the updated kit.

### B3.3. Submit questionnaire answers [MVP]

- **POST** `/brand-kit/from-questionnaire`
- **Inputs**: full questionnaire payload from F2.4
- Creates or replaces the brand kit fields with the questionnaire answers. Used when the user finishes the guided flow.

### B3.4. Update guidelines [MVP]

- **PATCH** `/brand-kit/guidelines`
- **Inputs**: words to always use, words to avoid, extra instructions (all optional strings/arrays)
- Stored as a separate sub-document since guidelines change more often than core brand info.

### B3.5. List products and services [MVP]

- **GET** `/brand-kit/products`
- Returns array of products/services.

### B3.6. Create product or service [MVP]

- **POST** `/brand-kit/products`
- **Inputs**: name, description, features (array), price (optional), promotions (optional), associated asset IDs (optional), "promote in next campaign" flag
- Returns created product.

### B3.7. Update product [MVP]

- **PATCH** `/brand-kit/products/:productId`

### B3.7b. Delete product [MVP]

- **DELETE** `/brand-kit/products/:productId`

### B3.8. Reference posts library [POST-MVP]

- **POST** `/brand-kit/reference-posts` — add an example post the user likes
- **GET** `/brand-kit/reference-posts` — list
- **DELETE** `/brand-kit/reference-posts/:id`
- Each reference post: URL or uploaded image + free-text "what I like about this".

---

## B4. Assets

### B4.1a. Request upload URL [MVP]

- **POST** `/assets/upload-url`
- **Inputs**: `filename`, `mimeType`, `sizeBytes`, optional `category`, `tags`, `caption`
- **Outputs**: `{ assetId, uploadUrl, headers, publicUrl }` — pre-signed R2 PUT URL plus the asset row in `pending` state
- **Side effects**: writes a `pending` asset row, mints a short-lived pre-signed PUT URL via the R2 storage adapter (X14).
- **Notes**: file bytes never proxy through the API. The browser PUTs directly to R2.

### B4.1b. Confirm upload [MVP]

- **POST** `/assets/:assetId/confirm`
- **Inputs**: none (the client calls this after the R2 PUT succeeds)
- **Outputs**: finalized asset record with URL, thumbnail URL (may still be generating), dimensions, detected category if not provided
- **Side effects**: flips the asset row from `pending` to `ready`; enqueues a thumbnail job, a classification job (suggest category if not provided), and an embedding job (cheap to do now even though similarity features are post-MVP).

### B4.2. List assets [MVP]

- **GET** `/assets`
- **Query**: category, tags, search, page, limit, sort
- Paginated list.

### B4.3. Get asset [MVP]

- **GET** `/assets/:assetId`
- Returns full asset detail including a list of posts that use it.

### B4.4. Update asset [MVP]

- **PATCH** `/assets/:assetId`
- **Inputs**: category, tags, caption

### B4.5. Delete asset [MVP]

- **DELETE** `/assets/:assetId`
- Soft delete. Rejects (or warns) if the asset is used in published posts. For scheduled posts, automatically detaches the asset.

### B4.6. Bulk import from website [MVP]

- **POST** `/assets/import-from-website`
- **Inputs**: website URL (usually called automatically during onboarding B2.3, but exposed as a standalone endpoint so users can re-import)
- **Outputs**: job ID
- **Side effects**: scrapes images from the site, deduplicates, categorizes, and adds them to the asset library.

### B4.7. Generated images record [MVP]

- AI-generated images are stored as assets too, but with a `source: "generated"` flag and a reference to the generation event.
- No separate endpoint — they're written by the content generation pipeline (B6).

---

## B5. Content strategy

### B5.1. Get strategy [MVP]

- **GET** `/strategy`
- Returns: cadence, platforms, goals, content pillars with weights, important dates.

### B5.2. Update strategy [MVP]

- **PATCH** `/strategy`
- **Inputs**: any subset.

### B5.3. Submit strategy questionnaire [MVP]

- **POST** `/strategy/from-questionnaire`
- Used at end of onboarding (F2.7).
- Initializes content pillars based on selections, sets cadence, etc.

### B5.4. List important dates [MVP]

- **GET** `/strategy/important-dates`

### B5.5. CRUD important dates [MVP]

- **POST** `/strategy/important-dates`
- **PATCH** `/strategy/important-dates/:id`
- **DELETE** `/strategy/important-dates/:id`
- Each date: name, date, type (promote/celebrate/remind), description.

### B5.6. List content pillars [POST-MVP]

- **GET** `/strategy/pillars`

### B5.7. CRUD content pillars [POST-MVP]

- **POST/PATCH/DELETE** `/strategy/pillars[/:id]`
- Each pillar: name, description, weight, example post structures.

### B5.8. Suggest important dates [POST-MVP]

- **GET** `/strategy/important-dates/suggest`
- **Query**: country, industry
- Returns suggested holidays and industry-relevant dates the user can add with one click.

---

## B6. Content generation (the core)

This is the heart of the product. These endpoints are the most expensive (LLM + image calls) and the most quality-sensitive.

### B6.1. Generate initial content week [MVP]

- **POST** `/generate/initial-week`
- **Outputs**: job ID
- **Side effects**: enqueues a job that:
    1. Reads brand kit, strategy, assets, guidelines
    2. Plans the week — for each scheduled post slot, picks a content pillar, an angle, and an asset (or schedules image generation)
    3. For each planned post, runs the multi-stage generation pipeline (see X12 below)
    4. Writes draft posts to the database with status "needs approval"
    5. Notifies the user when complete
- Idempotent: if called again, only generates posts for unfilled future slots.

### B6.2. Preview example post [MVP]

- **POST** `/generate/preview`
- **Inputs**: optional brand kit overrides (so the user can see effect of changes before saving)
- **Outputs**: a single generated post object (not saved to DB; ephemeral)
- Used by F3.1 "Preview an example post" button.

### B6.3. Rewrite caption [MVP]

- **POST** `/generate/rewrite-caption`
- **Inputs**: post ID, instruction (free text: "make it shorter", "more playful", "add a call to action")
- **Outputs**: new caption (replaces or proposes — the endpoint returns the new text, the frontend lets the user accept or discard)
- **Side effects**: logs as a generation event linked to the post; saves the revision in post history.

### B6.4. Regenerate image [MVP]

- **POST** `/generate/image`
- **Inputs**: post ID OR (brand context + prompt context); optional reference asset(s); optional instructions
- **Outputs**: new generated image stored as asset, returned URL
- **Side effects**: creates an asset record with `source: "generated"`; attaches it to the post (or doesn't if called freestanding); logs generation event.

### B6.5. Regenerate week [MVP]

- **POST** `/generate/regenerate-week`
- **Inputs**: start date (optional, defaults to next Monday)
- **Outputs**: job ID
- **Side effects**: deletes all non-approved scheduled posts in the target week and re-runs the planning + generation pipeline.

### B6.6. Generate on-demand post [MVP]

- **POST** `/generate/on-demand`
- **Inputs**: starting point — one of:
    - `{ type: "template", templateId, params }`
    - `{ type: "prompt", text }`
    - `{ type: "asset", assetId, prompt? }`
- Also: variant count (default 3)
- **Outputs**: array of generated post drafts (saved with status "draft", not "needs approval", until the user picks one)
- **Side effects**: full generation pipeline; logs events.

### B6.7. Generate more variants [MVP]

- **POST** `/generate/on-demand/:draftId/variants`
- **Inputs**: feedback note (optional)
- Generates more options based on an existing draft + the user's feedback.

### B6.8. Feedback on a generation [MVP]

- **POST** `/generate/feedback`
- **Inputs**: post ID, feedback type (kept-as-is, edited-heavily, rejected), optional reason text
- Used to capture signal for prompt improvement and (later) per-user fine-tuning. Critical to log even if not yet used — you'll want this data in 3 months.

---

### X12. Multi-stage generation pipeline (implementation note)

Every "generate a post" operation should run as a pipeline, not a single LLM call. Implement it as a composable sequence the worker executes. **All LLM and image calls inside this pipeline must go through the abstractions in X15 — `TextGenerator` and `ImageGenerator`. The pipeline must not import the Vertex SDK directly.** Use the `quality` tier for hook/body/CTA steps and the `fast` tier for the critic step so we can swap to a cheaper model without touching pipeline code.

1. **Strategy step** — pick content pillar, angle, target outcome (educate / sell / engage), tone modulation for this post.
2. **Asset selection step** — pick the best asset for this angle from the library, or decide an image needs to be generated and write the image prompt.
3. **Hook step** — generate 3 candidate opening lines, pick the strongest.
4. **Body step** — flesh out the caption given the hook and the structural template (problem/solution, listicle, story, etc.).
5. **CTA step** — append a call to action consistent with the goal.
6. **Hashtag step** — generate hashtags grounded in the business niche.
7. **Critic step** — run a separate LLM call (cheaper model is fine) that scores the draft against the brand kit and either passes or asks for one revision pass.
8. **Image step** — generate or compose the image (asset + text overlay, or fully generated).
9. **Save** — write the post to the database with the source events linked.

Each step's output is logged as a generation event. If any step fails, the pipeline returns a partial result and flags the post as "needs human review".

---

## B7. Posts and calendar

### B7.1. List posts [MVP]

- **GET** `/posts`
- **Query**: status (multi), pillar, dateFrom, dateTo, platform, page, limit
- Used by the calendar (F4.1) and the bulk approval queue (F4.3).

### B7.2. Get post [MVP]

- **GET** `/posts/:postId`
- Returns full post including caption, hashtags, image, scheduled time, status, history/audit log, generation events.

### B7.3. Update post [MVP]

- **PATCH** `/posts/:postId`
- **Inputs**: any subset (caption, hashtags, image asset ID, scheduled time, pillar)
- **Side effects**: writes audit log entry with diff.

### B7.4. Change post status [MVP]

- **POST** `/posts/:postId/status`
- **Inputs**: new status (approve, reject, draft, unschedule)
- **Side effects**: audit log; if rejecting, optionally chains to regeneration (B6.6 variant).
- **Notes**: state transitions are validated server-side (can't approve a deleted post, etc.).

### B7.5. Delete post [MVP]

- **DELETE** `/posts/:postId`
- Soft delete.

### B7.6. Bulk approve [MVP]

- **POST** `/posts/bulk-approve`
- **Inputs**: post IDs (array) OR filter (approve all needs-approval posts in date range)
- Returns the updated posts.

### B7.7. Mark as manually shared [MVP]

- **POST** `/posts/:postId/mark-shared`
- Used in the manual share flow (F8.2). User confirms they posted it themselves outside the system; we update status to "published" and timestamp.

### B7.8. Restore deleted post [POST-MVP]

- **POST** `/posts/:postId/restore`

---

## B8. Templates

### B8.1. List templates [MVP]

- **GET** `/templates`
- **Query**: category
- Returns system templates (provided by the product) plus user-created ones (post-MVP).

### B8.2. Get template [MVP]

- **GET** `/templates/:templateId`
- Returns the template structure (the prompt skeleton, the example, the variables it expects).

### B8.3. Create user template [POST-MVP]

- **POST** `/templates`
- **Inputs**: name, category, source post ID (template is derived from an existing post the user liked) OR explicit structure

### B8.4. Update / delete user template [POST-MVP]

- **PATCH/DELETE** `/templates/:templateId`

---

## B9. Social account integrations

### B9.1. List connected accounts [POST-MVP]

- **GET** `/social-accounts`

### B9.2. Start OAuth connection [POST-MVP]

- **GET** `/social-accounts/connect/:platform`
- Redirects to the platform's OAuth flow.

### B9.3. OAuth callback [POST-MVP]

- **GET** `/social-accounts/oauth/callback/:platform`
- Exchanges code for token, persists encrypted, validates account type (must be Business/Creator for Instagram), validates Facebook Page link, sets up token refresh schedule.

### B9.4. Disconnect account [POST-MVP]

- **DELETE** `/social-accounts/:accountId`
- Revokes locally; warns about scheduled posts that won't publish.

### B9.5. Publishing settings [POST-MVP]

- **GET/PATCH** `/social-accounts/:accountId/settings`
- Auto-publish toggle, approval lead time, default posting times.

### B9.6. Token refresh job [POST-MVP]

- Internal scheduled job (not a public endpoint) that refreshes long-lived tokens before expiry. Notifies user if refresh fails.

### B9.7. Publish post [POST-MVP]

- **POST** `/posts/:postId/publish`
- Either called by the scheduler at the post's scheduled time, or manually by the user to publish immediately. Validates account connection, uploads media, creates media container, publishes container, polls for status, updates post with platform post ID and status. Handles rate limits and transient failures with retry.

### B9.8. Get platform constraints [POST-MVP]

- **GET** `/social-accounts/constraints/:platform`
- Returns platform-specific limits the UI uses for validation: caption length, hashtag count, image aspect ratios, daily post limit, etc.

---

## B10. Workspace and team

### B10.1. Get workspace [POST-MVP]

- **GET** `/workspace`

### B10.2. Update workspace [POST-MVP]

- **PATCH** `/workspace`
- Name, settings.

### B10.3. List members [POST-MVP]

- **GET** `/workspace/members`

### B10.4. Invite member [POST-MVP]

- **POST** `/workspace/members/invite`
- Sends invite email; pending until accepted.

### B10.5. Update member role / remove [POST-MVP]

- **PATCH** `/workspace/members/:memberId`
- **DELETE** `/workspace/members/:memberId`

---

## B11. Billing [POST-MVP]

### B11.1. Get current subscription

- **GET** `/billing/subscription`

### B11.2. Update subscription (upgrade/downgrade/cancel)

- **POST** `/billing/subscription/change`

### B11.3. List invoices

- **GET** `/billing/invoices`

### B11.4. Usage report

- **GET** `/billing/usage`
- Posts generated, AI image generations, posts published — current period and historical.

### B11.5. Payment provider webhook

- **POST** `/billing/webhook`
- Handles subscription events from the payment provider; updates local subscription state.

---

## B12. Notifications

### B12.1. List notifications [MVP]

- **GET** `/notifications`
- **Query**: unread only, page, limit.

### B12.2. Mark as read [MVP]

- **POST** `/notifications/mark-read`
- **Inputs**: notification IDs (array) or "all".

### B12.3. Notification preferences [MVP]

- **GET/PATCH** `/notifications/preferences`
- Channels (email, in-app), event types (posts ready, posts published, failures, weekly digest).

---

## B13. Feedback and analytics

### B13.1. Submit feedback [MVP]

- **POST** `/feedback`
- **Inputs**: rating, text, optional screenshot URL, page/route the user was on.

### B13.2. Post engagement metrics [POST-MVP]

- **POST** `/posts/:postId/metrics`
- Webhook from a social platform OR scheduled poll updates engagement (likes, comments, reach) on a published post.

### B13.3. Workspace analytics [POST-MVP]

- **GET** `/analytics/overview`
- Returns aggregate metrics: posts published, engagement trends, top-performing pillar, top-performing post.

---

## B14. Health and system [MVP]

### B14.1. Health check

- **GET** `/health`
- Used by hosting platform for liveness checks. Verifies database connection and queue connection.

### B14.2. Worker health

- **GET** `/health/workers`
- Internal endpoint reporting queue depth, last successful job per type. Helpful for debugging.

---

## Background jobs (workers)

These run in worker processes, not in HTTP handlers. Each is a job type the queue dispatches.

- **W1. WebsiteIngestion [MVP]** — scrape + analyze website (kicked off by B2.3)
- **W2. AssetClassification [MVP]** — classify and tag an uploaded asset
- **W3. AssetEmbedding [MVP]** — compute embeddings for assets (for future similarity search)
- **W4. InitialWeekGeneration [MVP]** — full content week generation pipeline (kicked off by B6.1)
- **W5. SinglePostGeneration [MVP]** — generation pipeline for one post (used by on-demand, regenerate, etc.)
- **W6. ImageGeneration [MVP]** — image generation step
- **W7. PostScheduler [POST-MVP]** — scheduled job that runs every minute, picks up posts scheduled for "now," and enqueues PublishPost jobs
- **W8. PublishPost [POST-MVP]** — publishes a post to the connected platform (handles container creation, retries, status polling)
- **W9. TokenRefresh [POST-MVP]** — refreshes OAuth tokens approaching expiry
- **W10. MetricsPoll [POST-MVP]** — periodically fetches engagement metrics for recently published posts
- **W11. EmailDigest [MVP]** — sends the daily/weekly approval digest email
- **W12. NotificationDispatch [MVP]** — handles delivery of in-app and email notifications

Every worker job logs its inputs, outputs, duration, and outcome (link to the generation_events collection where AI calls are involved).

---

## Data model (core collections)

For Claude Code reference, these are the collections you need. Fields listed are illustrative — actual schemas should be derived from the endpoints above.

- `user` — managed by Better Auth. Core fields: `id`, `email`, `emailVerified`, `name`, `image`, `createdAt`, `updatedAt`. **Extended via `user.additionalFields`** in `src/auth.ts` with our product fields: `locale`, `timezone`, `notificationPreferences`, `lastSeenAt`, `deletedAt`. There is no separate mirror collection.
- `session`, `account`, `verification`, `jwks` — managed by Better Auth. Do not write to them directly; use the Better Auth API (`auth.api.*`) if you need to.
- `workspaces` — id, name, ownerId, settings, createdAt
- `workspace_members` — workspaceId, userId, role, invitedAt, joinedAt
- `onboarding_states` — workspaceId, currentStep, completedSteps, partialAnswers, completedAt
- `brand_kits` — workspaceId, business basics, visual identity, tone, audience, competitors, guidelines (or guidelines as a sub-document)
- `products` — id, workspaceId, name, description, features, price, promotions, associatedAssetIds, promoteFlag
- `assets` — id, workspaceId, r2Key, r2ThumbnailKey, publicUrl, thumbnailUrl, mimeType, sizeBytes, category, tags, caption, source (uploaded/generated/scraped), dimensions, embedding, generationEventId (for AI-generated), createdAt
- `reference_posts` — id, workspaceId, url, imageUrl, notes
- `strategies` — workspaceId, cadence, platforms, goals, pillars[], importantDates[]
- `content_pillars` — id, workspaceId, name, description, weight, exampleStructures
- `important_dates` — id, workspaceId, name, date, type, description
- `templates` — id, workspaceId (null for system templates), name, category, structure, exampleOutput
- `posts` — id, workspaceId, platform, status, scheduledAt, publishedAt, caption, hashtags, imageAssetId, pillarId, source (auto/on-demand/template), generationEventIds[], parentPostId (for regenerations)
- `post_revisions` — postId, version, fields changed, by, at — for the history sidebar
- `audit_logs` — workspaceId, actorId, action, targetType, targetId, payload, at
- `social_accounts` — id, workspaceId, platform, externalAccountId, encryptedTokens, tokenExpiresAt, accountMetadata, settings
- `generation_events` — id, workspaceId, postId (nullable), step, model, prompt, output, tokensUsed, costEstimate, latencyMs, success, at
- `jobs` — managed by the queue, but worth knowing about: id, type, payload, status, attempts, lastError, createdAt
- `feedback` — id, userId, workspaceId, rating, text, route, at
- `notifications` — id, workspaceId, userId, type, payload, readAt, createdAt

---

## Build order summary (recommended sequence for Claude Code)

1. **Foundations** — Better Auth setup in `src/auth.ts` mounted on Express (`magicLink`, `jwt`, `bearer` plugins, MongoDB adapter, `databaseHooks.user.create.after` calling `bootstrapWorkspaceForUser`), `requireAuth` middleware verifying JWTs against `/api/auth/jwks` (X1), Resend client (X13, called by `sendMagicLink` and product emails), `/me` + lazy bootstrap safety net (B1.1, B1.2), R2 storage adapter (X14), AI text + image abstractions with Vertex adapters (X15), cross-cutting middleware (X1–X5)
2. **Onboarding state** — B2.1, B2.2
3. **Brand kit basics** — B3.1, B3.2, B3.3, B3.4 (no AI yet)
4. **Products** — B3.5–B3.7b
5. **Asset upload and listing** — B4.1a, B4.1b, B4.2–B4.5
6. **Strategy basics** — B5.1–B5.5
7. **Website ingestion job + endpoint** — B2.3, B2.4, B4.6, W1, W2, W3
8. **Content generation pipeline** — X12 + W4 + W5 + W6, then expose endpoints in the order B6.2, B6.6, B6.1, B6.3, B6.4, B6.5, B6.7, B6.8
9. **Posts CRUD** — B7.1–B7.5
10. **Bulk operations and manual share** — B7.6, B7.7
11. **Templates** — B8.1, B8.2
12. **Notifications** — B12 + W11, W12
13. **Feedback and health** — B13.1, B14
14. **Audit log surfacing** — wire X6 into every state change above (or do it as part of each endpoint as you build)
15. **Post-MVP: social accounts, publishing, billing, team** — B9, B10, B11, W7–W10

Ship after step 14. Real users, real money, real feedback. Then post-MVP.
