# Nova Builder — Phased Build Plan

## Context

The two planning documents (`docs/frontend-plan.md`, `docs/backend-plan.md`) define features independently. This plan merges them into **6 vertical phases** — each one delivers a complete, testable slice of the product. Both apps start from zero (no `package.json`, no `src/` yet in `apps/api` or `apps/web`). The worker app (`apps/worker`) is also empty scaffolding.

The goal: build one phase, test it end-to-end, then move to the next. Never move forward with dangling backend or frontend halves.

---

## Phase 1 — Foundation & Auth

> **Goal:** A user can sign up via magic link, land in the app, and sign out. Nothing else works yet.

### Backend (`apps/api`)

- Scaffold `package.json` + `tsconfig.json` (Express, MongoDB native driver, Redis BullMQ producer, Better Auth, Zod, Jose, Winston, Resend SDK, AWS S3 SDK for R2)
- `src/entryPoint.ts`, `src/server.ts`, `src/config.ts`, `src/logger.ts`, `src/database.ts`, `src/cache.ts`, `src/types.ts`
- `src/auth.ts` — Better Auth with `magicLink`, `jwt`, `bearer` plugins + MongoDB adapter + `databaseHooks.user.create.after` calling `bootstrapWorkspaceForUser` + `crossSubDomainCookies`
- `src/infrastructure/auth/requireAuth.ts` — verifies Bearer JWT against local JWKS via `jose`
- `src/infrastructure/auth/requireWorkspace.ts` — resolves workspace from user, attaches to request
- `src/infrastructure/email/resendClient.ts` + `templates/magic-link.tsx` + `templates/welcome.tsx`
- `src/lib/bootstrapWorkspaceForUser.ts` — idempotent: creates workspace + onboarding state + sends welcome email
- `src/routes/getMe.ts` — `GET /me` (B1.1) and `src/routes/patchMe.ts` — `PATCH /me` (B1.2)
- `src/routes/getHealth.ts` — `GET /health` (B14.1)
- Cross-cutting middleware: auth guard (X1), workspace scoping (X2), input validation (X3), error handling (X4), rate limiting (X5)
- `apps/api/.env.example` with all required variables

### Shared packages

- `@nova-builder/types` — `User`, `Workspace`, `OnboardingState` base types
- `@nova-builder/validators` — `UpdateProfileSchema`

### Frontend (`apps/web`)

- Scaffold `package.json` + `tsconfig.json` (Next.js App Router, Tailwind CSS, shadcn/ui, TanStack Query, Better Auth client, React Hook Form, Zod)
- `tailwind.config.ts` with semantic tokens from `DESIGN.md`
- `src/lib/auth/client.ts` — `createAuthClient` with `magicLinkClient()` + `jwtClient()`
- `src/middleware.ts` — route protection calling `/api/auth/get-session`
- `src/lib/api/apiFetch.ts` — mints Bearer JWT via `/api/auth/token`, attaches to API calls
- `src/lib/api/me.ts` — `getMe()` using `apiFetch`
- `src/app/layout.tsx` — root layout with `QueryClientProvider` + toast provider
- `src/app/(public)/sign-in/page.tsx` — email input, "Send magic link", "Check your inbox" swap, resend button (F1.2)
- `src/app/(auth)/layout.tsx` — auth guard, loads `/me`, provides workspace context (G1, G2)
- `src/app/(auth)/page.tsx` — root redirect: if onboarding incomplete → `/onboarding`, else → `/calendar`
- Sign-out in app shell header (F1.4)
- Global toast system (G4)
- `apps/web/.env.example`

### End-to-end test

1. Open `/sign-in`, enter email → "Check your inbox" appears
2. Click magic link in email → land on `/` → redirect to `/onboarding` (stub page is fine)
3. Click sign out → back at `/sign-in`
4. `GET /health` returns `{ status: "ok" }`

---

## Phase 2 — Onboarding Flow

> **Goal:** A new user completes the full onboarding wizard. Brand kit, products, assets, and strategy are persisted. Both the website-ingestion path and the manual questionnaire path work.

### Backend (`apps/api`)

- `src/infrastructure/storage/r2Storage.ts` — R2 adapter: `putObject`, `getSignedUploadUrl`, `getSignedDownloadUrl`, `deleteObject` (X14)
- `src/infrastructure/ai/text/` — `TextGenerator` interface + `vertexTextGenerator.ts` adapter + `createTextGenerator({ tier })` factory (X15)
- Onboarding state: `GET /onboarding` (B2.1), `PATCH /onboarding` (B2.2), `POST /onboarding/ingest-website` returns job ID (B2.3), `GET /onboarding/ingest-website/:jobId` polls status (B2.4), `POST /onboarding/complete` (B2.5)
- Brand kit: `GET /brand-kit` (B3.1), `PATCH /brand-kit` (B3.2), `POST /brand-kit/from-questionnaire` (B3.3), `PATCH /brand-kit/guidelines` (B3.4)
- Products: `GET /brand-kit/products` (B3.5), `POST /brand-kit/products` (B3.6), `PATCH /brand-kit/products/:id` (B3.7), `DELETE /brand-kit/products/:id` (B3.7b)
- Assets upload: `POST /assets/upload-url` (B4.1a), `POST /assets/:assetId/confirm` (B4.1b, flips to `ready`, enqueues classification)
- Strategy questionnaire: `POST /strategy/from-questionnaire` (B5.3)

### Worker app scaffolding (`apps/worker`)

- Scaffold `package.json` + BullMQ consumer base
- `W1 WebsiteIngestion` — scrape URL, extract text/images/colors, LLM analysis via `TextGenerator`, write proposed brand kit fields to onboarding state, categorize images
- `W2 AssetClassification` — auto-detect category for uploaded asset using `TextGenerator`

### Shared packages

- `@nova-builder/types` — `BrandKit`, `Product`, `Asset`, `Strategy`, `OnboardingStep` types
- `@nova-builder/validators` — all onboarding form schemas (questionnaire, guidelines, strategy, asset metadata)

### Frontend (`apps/web`)

- `src/app/(auth)/onboarding/layout.tsx` — wizard shell: progress indicator, step counter, back/next buttons (F2.0)
- `src/app/(auth)/onboarding/step-1/page.tsx` — business intake choice: website vs questionnaire (F2.1)
- `src/app/(auth)/onboarding/step-2/page.tsx` — website URL input + polling B2.4 with cycling messages (F2.2)
- `src/app/(auth)/onboarding/step-3/page.tsx` — review proposed brand profile: editable sections with confidence indicators (F2.3)
- `src/app/(auth)/onboarding/step-4/page.tsx` — guided questionnaire: all sections, one-at-a-time on mobile (F2.4)
- `src/app/(auth)/onboarding/step-5/page.tsx` — asset upload: drag-and-drop zones per category, presigned R2 PUT, thumbnail previews, recategorize (F2.5)
- `src/app/(auth)/onboarding/step-6/page.tsx` — additional guidelines: always-use / avoid / extra instructions (F2.6)
- `src/app/(auth)/onboarding/step-7/page.tsx` — content strategy: goals, cadence, platforms, pillars, products, important dates (F2.7)
- `src/app/(auth)/onboarding/step-8/page.tsx` — final review summary + "Generate my first week" button (routes to `/calendar` with a loading placeholder — wired to real generation in Phase 4) (F2.8)
- Onboarding progress persistence: each step PATCH-es B2.2 on completion; on reload, resume from `currentStep` (G7)
- `src/lib/api/onboarding.ts`, `src/lib/api/brandKit.ts`, `src/lib/api/assets.ts`

### End-to-end test

1. Sign in as new user → land on `/onboarding/step-1`
2. **Path A:** Enter a real URL → wait for ingestion → review pre-filled profile → continue through all steps → click "Generate" → land on `/calendar` placeholder
3. **Path B:** Choose questionnaire → fill all sections → upload 2–3 photos → fill strategy → review → click "Generate" → land on `/calendar` placeholder
4. Close browser mid-step, reopen → resume at correct step
5. `GET /brand-kit` returns everything entered; `GET /assets` returns uploaded photos

---

## Phase 3 — Brand Kit & Asset Library

> **Goal:** After onboarding, users can edit every brand attribute and manage their photo library.

### Backend (`apps/api`)

- Assets CRUD: `GET /assets` with pagination + filters (B4.2), `GET /assets/:assetId` (B4.3), `PATCH /assets/:assetId` (B4.4), `DELETE /assets/:assetId` soft delete (B4.5)

### Worker

- `W3 AssetEmbedding` — compute text embedding for asset metadata (can be a minimal stub at MVP; data is useful post-MVP for similarity)

### Frontend (`apps/web`)

- `src/app/(auth)/brand-kit/page.tsx` — overview with editable cards: business basics, visual identity, tone, audience, guidelines, competitors; card switches to edit mode on click, save shows toast; "Preview example post" button → modal with ephemeral post (F3.1)
- `src/app/(auth)/brand-kit/products/page.tsx` — products/services list: add, edit, reorder, delete, "promote in next campaign" toggle (F3.2)
- `src/app/(auth)/assets/page.tsx` — grid with filters (category, tag, date), upload button, hover quick-actions, multi-select bulk delete/recategorize (F6.1)
- `src/app/(auth)/assets/[assetId]/page.tsx` — full-size preview, all metadata, edit category/tags, used-in-posts list, delete (F6.2)
- Confirmation modals for all destructive actions: delete product, delete asset (G5)
- `src/lib/api/assets.ts` (extend), `src/lib/api/brandKit.ts` (extend)

### End-to-end test

1. Open `/brand-kit` → edit business name → save → reload → name persists
2. Add a product → set "promote in next campaign" → delete it (with confirmation)
3. Open `/assets` → upload a new photo → see it appear in grid → edit its category → bulk-select two assets → delete both (with confirmation)
4. Open an asset detail → verify "used in posts" list is empty

---

## Phase 4 — Content Generation & Calendar

> **Goal:** The AI generates a week of posts. Users review, edit, approve, and manually share them.

### Backend (`apps/api`)

- `src/infrastructure/ai/image/` — `ImageGenerator` interface + `vertexImageGenerator.ts` adapter (X15)
- `src/infrastructure/queues/generationQueue.ts` — BullMQ producer for W4/W5/W6
- `src/lib/generatePost.ts` — multi-stage pipeline (X12): strategy → asset selection → hook → body → CTA → hashtags → critic → image → save; uses `TextGenerator` + `ImageGenerator` via X15 interfaces; logs each step as a generation event (X8)
- Audit logging helper wired into all post state changes (X6)
- Strategy: `GET /strategy` (B5.1), `PATCH /strategy` (B5.2)
- Generation: `POST /generate/initial-week` returns job ID (B6.1), `POST /generate/preview` ephemeral (B6.2), `POST /generate/rewrite-caption` (B6.3), `POST /generate/image` (B6.4), `POST /generate/regenerate-week` (B6.5)
- Posts CRUD: `GET /posts` with filters + date range (B7.1), `GET /posts/:postId` with history (B7.2), `PATCH /posts/:postId` with audit diff (B7.3), `POST /posts/:postId/status` approve/reject/draft/unschedule (B7.4), `DELETE /posts/:postId` soft delete (B7.5), `POST /posts/:postId/mark-shared` (B7.7)

### Workers

- `W4 InitialWeekGeneration` — reads brand kit + strategy + assets, plans the week, runs `generatePost` pipeline for each slot, writes posts as `needs_approval`, notifies user on completion
- `W5 SinglePostGeneration` — single post through the full pipeline (used for on-demand, regenerate, etc.)
- `W6 ImageGeneration` — image generation step extracted as standalone job for parallelism

### Shared packages

- `@nova-builder/types` — `Post`, `PostStatus`, `PostRevision`, `AuditLog`, `GenerationEvent` types

### Frontend (`apps/web`)

- `src/app/(auth)/calendar/page.tsx` — month/week/list toggle, posts as cards on scheduled date (thumbnail + caption preview + status pill), color-coded by pillar, click → post detail, "Create post now" FAB, filter bar (status, pillar, "regenerate this week"), empty state → trigger B6.1 (F4.1)
- Wire Phase 2's "Generate my first week" button to poll B6.1 job until complete, then navigate to calendar
- `src/app/(auth)/calendar/[postId]/page.tsx` (or modal) — Instagram preview at correct aspect ratio, editable caption with live char counter + "Rewrite with AI" instruction box, hashtag editor, image swap/regenerate, scheduled time picker, pillar dropdown, status actions (Approve / Save draft / Reject+regenerate / Unschedule / Delete), revision history sidebar (F4.2)
- Regenerate week confirmation + job polling (F4.4)
- `src/app/(auth)/calendar/share/[postId]/page.tsx` — manual share: mobile deep link + "caption copied" toast; desktop: image download + copy caption + step-by-step; "I posted it" button → `mark-shared` (F8.2)
- `src/lib/api/posts.ts`, `src/lib/api/generation.ts`

### End-to-end test

1. Complete onboarding → click "Generate my first week" → spinner → calendar populates with ≥3 posts
2. Click a post → edit caption text → click "Rewrite with AI" with instruction → new caption appears → accept
3. Click "Approve" → status pill changes to `approved`
4. Click "Share to Instagram" on an approved post → caption copied toast → click "I posted it" → status becomes `published`
5. Click "Regenerate this week" (confirm) → calendar re-populates with fresh drafts

---

## Phase 5 — On-Demand Composer & Bulk Approval

> **Goal:** Users create posts outside the calendar and approve a full week in ~2 minutes from their phone.

### Backend (`apps/api`)

- On-demand generation: `POST /generate/on-demand` with `type: template|prompt|asset` returning 2–3 draft variants (B6.6), `POST /generate/on-demand/:draftId/variants` (B6.7), `POST /generate/feedback` signal capture (B6.8)
- Bulk approve: `POST /posts/bulk-approve` by IDs or date-range filter (B7.6)
- Templates: `GET /templates` with category filter (B8.1), `GET /templates/:templateId` (B8.2)
- Seed system templates in DB (announcement, promotion, behind-the-scenes, customer story, product spotlight, educational, seasonal, holiday, motivational)

### Frontend (`apps/web`)

- `src/app/(auth)/compose/page.tsx` — 4-step flow: (1) choose starting point (template gallery / text prompt / photo), (2) 2–3 generated variants to pick from, (3) editor (same as F4.2), (4) schedule or save as draft (F5.1)
- `src/app/(auth)/compose/templates/page.tsx` — categorized grid of system templates, preview thumbnail + description, selecting kicks off generation (F5.2)
- `src/app/(auth)/approve/page.tsx` — swipe queue of all `needs_approval` posts, one at a time: full preview + Approve / Edit / Reject buttons, "Approve all" with confirmation (F4.3)
- `src/lib/api/templates.ts`

### End-to-end test

1. Click "Create post now" FAB → choose "Describe what I want" → type prompt → see 3 variants → pick one → edit → schedule
2. Click "Start from a photo" → pick an asset → AI writes around it → approve → appears on calendar
3. Open approve queue (`/approve`) → swipe-approve 3 posts individually → use "Approve all" for the rest

---

## Phase 6 — Strategy, Notifications & Settings (Ship)

> **Goal:** Complete the MVP. Strategy is manageable, notifications work, profile settings are editable. Ready for real users.

### Backend (`apps/api`)

- Important dates: `GET /strategy/important-dates` (B5.4), `POST/PATCH/DELETE /strategy/important-dates` (B5.5)
- Notifications: `GET /notifications` (B12.1), `POST /notifications/mark-read` (B12.2), `GET /PATCH /notifications/preferences` (B12.3)
- Feedback: `POST /feedback` (B13.1)
- Worker health: `GET /health/workers` (B14.2)

### Workers

- `W11 EmailDigest` — daily/weekly digest email of posts pending approval
- `W12 NotificationDispatch` — in-app + email notification delivery for post-ready events

### Frontend (`apps/web`)

- `src/app/(auth)/strategy/page.tsx` — editable summary: cadence, platforms, goals, pillar weights, important dates; "Edit strategy" → re-runs wizard steps in modal (F7.1)
- `src/app/(auth)/strategy/dates/page.tsx` — CRUD list of important dates with type (promote/celebrate/remind) (F7.2)
- `src/app/(auth)/settings/page.tsx` — name, profile image, locale, timezone, notification preferences; email change via `authClient.changeEmail` with "pending verification" pill; "Sign out of all devices" via `authClient.revokeSessions`; no password field (F9.1)
- Notification center — bell icon in header, dropdown list of unread notifications, mark read; badge count (F9.4)
- `src/app/(auth)/help/page.tsx` (or slide-over panel) — getting started checklist, FAQ links, contact support (F10.1)
- Feedback widget — persistent button (fixed bottom-right), rating + text form → `POST /feedback` (F10.2)
- Onboarding checklist on dashboard — 5-item list, auto-marks complete as actions are taken, disappears when all done (F10.3)

### End-to-end test

1. Add an important date ("Summer sale — July 15") → regenerate week → verify calendar has a promotion-type post near that date
2. Approve posts → next day check inbox for daily digest email
3. Open notification bell → see "Posts ready for approval" → mark all read → bell badge clears
4. Settings: change display name → save → reload → name updated in header
5. Submit feedback (rating + text) → success toast

---

## Post-MVP Backlog (do not build until Phase 6 is shipped and validated)

| Area                           | Frontend   | Backend           |
| ------------------------------ | ---------- | ----------------- |
| Instagram OAuth + auto-publish | F8.1, F8.3 | B9.1–B9.8, W7–W10 |
| Reference posts library        | F3.3       | B3.8              |
| Content pillars editor         | F7.3       | B5.6, B5.7        |
| Workspace & team               | F9.2       | B10.1–B10.5       |
| Billing                        | F9.3       | B11.1–B11.5       |
| Custom user templates          | F5.3       | B8.3, B8.4        |
| Generated image gallery        | F6.3       | —                 |
| Holiday date suggestions       | —          | B5.8              |
| Post engagement metrics        | —          | B13.2, B13.3      |

---

## Critical files (per phase)

| Phase | Key files to create / modify                                                                                                                                                     |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | `apps/api/src/auth.ts`, `apps/api/src/infrastructure/auth/requireAuth.ts`, `apps/web/src/lib/auth/client.ts`, `apps/web/src/middleware.ts`, `apps/web/src/lib/api/apiFetch.ts`   |
| 2     | `apps/api/src/infrastructure/storage/r2Storage.ts`, `apps/api/src/infrastructure/ai/text/`, `apps/worker/src/workers/websiteIngestion.ts`, `apps/web/src/app/(auth)/onboarding/` |
| 3     | `apps/web/src/app/(auth)/brand-kit/page.tsx`, `apps/web/src/app/(auth)/assets/`                                                                                                  |
| 4     | `apps/api/src/lib/generatePost.ts`, `apps/worker/src/workers/initialWeekGeneration.ts`, `apps/web/src/app/(auth)/calendar/`                                                      |
| 5     | `apps/web/src/app/(auth)/compose/`, `apps/web/src/app/(auth)/approve/page.tsx`                                                                                                   |
| 6     | `apps/api/src/workers/emailDigest.ts`, `apps/web/src/app/(auth)/strategy/`, `apps/web/src/app/(auth)/settings/page.tsx`                                                          |

## Constraints to respect in every phase

- **Backend:** Factory + DI pattern throughout (`lib/`, `collections/`, `routes/` are thin). Shared types from `@nova-builder/types`, shared Zod schemas from `@nova-builder/validators`. AI calls only via `TextGenerator` / `ImageGenerator` interfaces (never import Vertex SDK directly in routes or lib). Long-running work always goes to BullMQ — never blocks an HTTP handler.
- **Frontend:** Server Components by default; `"use client"` only when needed. TanStack Query for client-side data; Server Actions for server-side mutations. Forms via React Hook Form + Zod schemas from `@nova-builder/validators`. Semantic Tailwind tokens (`bg-primary`, not `bg-[#...]`). Read `apps/web/DESIGN.md` before any UI work.
- **Both:** Requests reference IDs `B*` and `F*` from the original spec docs for traceability. Build one phase completely before starting the next.
