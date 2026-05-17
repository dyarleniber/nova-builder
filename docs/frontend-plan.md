# Frontend Feature Plan — Social Media AI Manager

## How to use this document with Claude Code

Each feature is numbered (F1, F2…) with acceptance criteria. Build one feature at a time. Reference backend endpoints by their ID (B1, B2…) in `backend-plan.md` when wiring up data calls. Do not try to implement multiple features in a single prompt — Claude Code performs best when each task is bounded.

Phasing legend:

- **[MVP]** — required for first usable version
- **[POST-MVP]** — second iteration, after validating content quality with real users
- **[LATER]** — defer until product–market fit is proven

The MVP intentionally does NOT include automated publishing to Instagram. The flow ends at "post is ready, share manually or copy caption." This bypasses the 4–8 week Meta app review and lets you validate content quality with real customers first.

---

## Global concerns (apply to every page)

- **G1. Authentication guard [MVP]** — all pages except the public marketing/auth pages require an authenticated user. Unauthenticated users redirect to login.
- **G2. Workspace context [MVP]** — every page must read the active workspace/organization from a global context. A user may belong to multiple workspaces in the future, so build the abstraction now (one user = one workspace at MVP is fine, but the data flow assumes a workspace ID).
- **G3. Loading and empty states [MVP]** — every data-bound view has explicit loading, empty, and error states. No flashes of empty content.
- **G4. Toast/notification system [MVP]** — global feedback for success, error, and info events. Used by every form submission and async action.
- **G5. Confirmation modals [MVP]** — destructive actions (delete brand kit, delete asset, unschedule post) require confirmation.
- **G6. Responsive layout [MVP]** — usable on mobile (small business owners frequently approve posts from their phone). Approval flow especially must be mobile-first.
- **G7. Onboarding progress persistence [MVP]** — if a user closes the browser mid-onboarding, they resume where they left off. No lost progress.

---

## 1. Public and authentication pages

**Auth model:** passwordless magic link only. Authentication is provided by **Better Auth** hosted inside `apps/api`. The Next.js app consumes it through `better-auth`'s typed React client (`createAuthClient` from `better-auth/react`). There is no password, no username, no social provider, no external auth service, and no webhooks. The same screen handles new and returning users — the backend creates the user record on first verified magic-link.

#### Setup (one-time)

Install:

```bash
pnpm --filter @nova-builder/web add better-auth
```

The typed auth client lives in `src/lib/auth/client.ts`:

```typescript
import { createAuthClient } from 'better-auth/react';
import { magicLinkClient, jwtClient } from 'better-auth/client/plugins';

export const authClient = createAuthClient({
    baseURL: process.env.NEXT_PUBLIC_API_BASE_URL,
    plugins: [magicLinkClient(), jwtClient()],
    fetchOptions: { credentials: 'include' }
});
```

- `magicLinkClient()` adds `authClient.signIn.magicLink({ email, callbackURL, newUserCallbackURL })`.
- `jwtClient()` adds `authClient.getToken()` — short-lived JWT signed by Better Auth, verifiable against the API's `/api/auth/jwks`.
- `credentials: 'include'` makes the browser send the Better Auth session cookie on cross-origin fetches.

Route protection middleware:

```typescript
// src/middleware.ts
import { NextRequest, NextResponse } from 'next/server';

const PUBLIC_PATHS = ['/sign-in', '/'];

export async function middleware(req: NextRequest) {
    if (PUBLIC_PATHS.some((p) => req.nextUrl.pathname.startsWith(p))) {
        return NextResponse.next();
    }

    const session = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth/get-session`, {
        headers: { cookie: req.headers.get('cookie') ?? '' }
    }).then((r) => (r.ok ? r.json() : null));

    if (!session) return NextResponse.redirect(new URL('/sign-in', req.url));
    return NextResponse.next();
}

export const config = { matcher: ['/((?!_next|favicon|api/health).*)'] };
```

Authenticated API calls go through `src/lib/api/apiFetch.ts`, which forwards the user's cookie to the API, exchanges it for a short-lived JWT, and attaches the JWT as a Bearer header on the actual business call:

```typescript
// src/lib/api/apiFetch.ts
import { cookies } from 'next/headers';

export const apiFetch = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
    const cookieHeader = (await cookies()).toString();

    const tokenRes = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth/token`, {
        headers: { cookie: cookieHeader }
    });
    const token = tokenRes.ok ? ((await tokenRes.json()) as { token: string }).token : undefined;

    const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}${path}`, {
        ...init,
        headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...init.headers
        }
    });
    if (!response.ok) throw new Error(`API ${response.status}`);
    return response.json() as Promise<T>;
};
```

Reading the current user:

- Server Components / Route Handlers / Server Actions: call `apiFetch('/me')` for the hydrated user + workspace + onboarding (B1.1).
- Client Components: `const { data: session } = authClient.useSession();` for the auth-level session, or call a Server Action that uses `apiFetch('/me')` for the full hydration.

#### Deployment requirement

Deploy both apps under the **same root domain** (e.g. `app.example.com` and `api.example.com`). The API sets the Better Auth session cookie on `.example.com` via `crossSubDomainCookies` (configured in the API, see B1 setup), so the browser sends it on every fetch the frontend makes to the API. In local development both apps run on `localhost` (different ports); the API's `trustedOrigins` covers it.

### F1.1. Landing page [MVP]

- Marketing page describing the product.
- One call to action: "Get started" — links to F1.2.
- Out of scope for Claude Code — wireframe is enough at MVP. Treat as a placeholder route.

### F1.2. Sign in / sign up (combined) [MVP]

- Route: `/sign-in/page.tsx` — a small Client Component with a single email input and a "Send magic link" button.
- Submit handler calls `authClient.signIn.magicLink({ email, callbackURL: '/' })`. The backend's `sendMagicLink` callback sends the email via Resend (see B1 intro).
- On a successful send, swap the form for a "Check your inbox" message. Provide a "Resend link" button that re-submits.
- New users are created automatically on first verified magic link. The default workspace and onboarding state are provisioned by Better Auth's `databaseHooks.user.create.after` hook on the API (which calls `bootstrapWorkspaceForUser`) — and re-checked idempotently by B1.1 on the first `/me` call as a safety net.
- Backend: `/api/auth/sign-in/magic-link` (Better Auth, indirectly via `authClient`); B1.1 fires on first authenticated load.

### F1.3. Magic-link callback [MVP]

- The link in the email points at the API's `/api/auth/verify-magic-link?token=...`. Better Auth verifies it server-side, sets the session cookie, and redirects to the `callbackURL` we passed (`/`).
- On `/`, a Server Component calls B1.1 and routes the user to onboarding or dashboard based on the response.
- On verification failure (expired or already-used link), Better Auth redirects to `${callbackURL}?error=...`; surface a friendly message and a "Send a new link" button that returns the user to `/sign-in`.

### F1.4. Sign out [MVP]

- Header menu action calls `await authClient.signOut()` and routes to `/sign-in`. The API clears the session cookie.

---

## 2. Onboarding flow

The onboarding flow is a multi-step wizard. The user lands here right after sign-up and cannot reach the dashboard until they have completed at least the minimum required steps. All progress is saved after each step (F2.G1) so the user can leave and return.

**Critical design principle:** keep this dead simple. The end user is a non-technical small business owner. Avoid jargon. Use plain language. Every step has a "skip for now" option unless the field is strictly required to generate content.

### F2.0. Onboarding shell [MVP]

- A multi-step wizard layout: progress indicator at top showing current step / total steps, main content area, back/next buttons.
- Each step is its own route so the URL reflects progress and the user can be linked back to it.
- Backend: B2.1, B2.2

### F2.1. Step — business intake choice [MVP]

- The user picks one of two paths:
    - **"I have a website"** → F2.2
    - **"I'll answer questions instead"** → F2.4
- They can always switch paths later or do both.

### F2.2. Step — website ingestion [MVP]

- User pastes a website URL.
- The frontend submits the URL and shows a progress state while the backend scrapes and analyzes it. This may take 30–90 seconds — show progress messages cycling ("Reading your website…", "Identifying your products…", "Extracting your visual style…") so the wait feels purposeful.
- On success, route to F2.3 with the proposed brand profile pre-filled.
- On failure (timeout, blocked site, unreadable content), gracefully degrade to F2.4.
- Backend: B2.3

### F2.3. Step — review proposed brand profile [MVP]

- Shows everything the system extracted, grouped into sections:
    - **Business basics**: name, description, industry, location
    - **Products and services**: list with name, short description, price (optional), key features
    - **Visual identity**: detected colors, fonts, logo (if found)
    - **Tone of voice**: detected adjectives (e.g. "warm, casual, expert")
    - **Target audience**: demographics if extractable
- Each section is editable inline.
- Each section has a confidence indicator ("we're sure" / "best guess — please confirm") to flag fields that need human review.
- "Save and continue" proceeds to F2.5.
- Backend: B3.1, B3.2

### F2.4. Step — guided questionnaire [MVP]

- Used when no website OR as a fallback after website ingestion failed.
- Multi-section, one question at a time on mobile / grouped on desktop:
    - **About your business**: name, what you do (free text), industry (preset list), location
    - **Products and services**: dynamic list — add as many as the user wants, each with name, description, price (optional)
    - **Audience**: who are your customers (free text + optional demographic toggles)
    - **Visual identity**: upload logo, pick primary brand colors (color picker with optional "I don't know" → defaults applied), pick a font style from a few preset categories ("Modern", "Classic", "Playful", "Bold")
    - **Voice and tone**: pick from preset tones ("Friendly", "Professional", "Witty", "Inspirational") — multiple allowed; optional free-text examples of how they speak
    - **Competitors**: optional, free text or website URLs
- Each question has a "skip" option except those marked required (business name, at least one product/service, primary color, at least one tone).
- On completion, route to F2.5.
- Backend: B3.3

### F2.5. Step — asset upload [MVP]

- Categorized upload zones. Each zone is a drag-and-drop area accepting multiple files:
    - **Place / location photos** (where the business operates)
    - **Product / service photos**
    - **Team / staff photos**
    - **General / lifestyle photos**
- Each uploaded asset shows a thumbnail, an auto-detected category (the user can correct it), and optional tags/caption.
- If the user came from F2.2, pre-populate this view with images extracted from the website grouped by best-guess category — the user reviews, re-categorizes, deletes irrelevant ones.
- "Skip for now" is allowed but warns: "Posts will rely on AI-generated images only. We strongly recommend uploading at least 5–10 real photos."
- Upload flow uses pre-signed R2 URLs (B4.1a + B4.1b): the browser PUTs directly to R2, then the client calls confirm to finalize the asset row.
- Backend: B4.1a, B4.1b, B4.2

### F2.6. Step — additional guidelines [MVP]

- Optional but encouraged. Three text areas:
    - **Words and phrases to always use** (e.g. brand slogans, signature phrases)
    - **Words and phrases to avoid** (e.g. competitor names, banned terms, claims for legal reasons)
    - **Extra instructions** (anything the AI should know — "always mention we're family-owned", "never make health claims", etc.)
- Backend: B3.4

### F2.7. Step — content strategy questionnaire [MVP]

- Asks about content goals and cadence:
    - **What are your goals on social media?** (multi-select: brand awareness, sales/leads, customer education, community, recruiting, other)
    - **How often do you want to post?** (presets: 2–3×/week, 4–5×/week, daily, custom slider)
    - **Which platforms?** (MVP: only Instagram is selectable; show others as "coming soon")
    - **What types of content do you want?** (multi-select: product spotlights, behind-the-scenes, customer stories, educational tips, promotions, seasonal/holiday, motivational/inspirational, news/trends — these map to content pillars on the backend)
    - **Which products or services do you most want to promote?** (multi-select from the products entered earlier)
    - **Any important dates coming up?** (optional list: name + date + short description — e.g. "Summer sale — July 15", "Anniversary — Sept 3")
- Backend: B5.1, B5.2

### F2.8. Step — final review and confirmation [MVP]

- Summary of everything captured so far, grouped: brand profile, assets, guidelines, content strategy.
- Each section has an "Edit" link that opens that section in editable mode (does NOT take the user backwards in the wizard — uses a modal or sheet).
- Big primary button: "Generate my first week of content."
- On click, kick off the initial content generation job (B6.1) and route to F4.1 (calendar) with a loading state explaining the AI is creating the first week of posts.

---

## 3. Brand kit management

After onboarding, all brand information lives in an editable brand kit. This is THE source of truth for content generation.

### F3.1. Brand kit overview page [MVP]

- A single page with all brand information organized into editable cards:
    - Business basics
    - Products and services
    - Visual identity (colors, fonts, logo with re-upload)
    - Voice and tone
    - Target audience
    - Guidelines (always use / avoid / extra instructions)
    - Competitors
- Each card is in "view" mode by default and switches to "edit" mode on click.
- Saving any card persists immediately and shows a toast.
- A "Preview an example post" button somewhere on the page generates a single example post using current settings (B6.2) and shows it in a modal — lets the user feel the effect of brand changes without leaving the page.
- Backend: B3.1, B3.2, B3.4

### F3.2. Products and services editor [MVP]

- A sub-section of the brand kit, but warrants its own treatment.
- List of products/services with: name, description, key features (list), price (optional), promotions/discounts (optional, with date range), associated photos (link to assets).
- Add, edit, reorder, delete.
- A "promote this in next campaign" toggle per item — the content planner uses this to weight which items appear in upcoming posts.
- Backend: B3.5, B3.6, B3.7

### F3.3. Reference posts library [POST-MVP]

- Section where the user pastes 3–10 examples of social media posts they like (their own past posts, or competitors', or just admired examples).
- Each entry: paste URL or upload screenshot + free-text "what I like about this".
- Used as in-context examples for content generation (massive lift in output quality).
- Backend: B3.8

---

## 4. Content calendar and approval flow

This is the most-used screen in the product. Invest in it.

### F4.1. Calendar view [MVP]

- A calendar showing scheduled posts. Default view: month. Toggleable to week and list.
- Each post shows as a card on its scheduled date: thumbnail of the image, first line of the caption, status pill (draft / needs approval / approved / published / failed).
- Posts are color-coded by content pillar.
- Click a post → opens F4.2 (post detail).
- Floating action button "Create post now" → F5.1 (on-demand composer).
- Top bar: filter by status, filter by pillar, "regenerate this week" action.
- Empty state when no posts exist: "Generate your first week of content" → triggers B6.1.
- Backend: B7.1, B7.2

### F4.2. Post detail / editor [MVP]

- Opens as a modal or full-page route (mobile: full-page; desktop: side panel or modal).
- Shows the post as it would appear on Instagram (image preview at the correct aspect ratio, caption below).
- Editable fields:
    - **Caption** — multi-line editor; live character counter; option to "rewrite with AI" (with a freeform instruction box: "make it shorter", "more playful", etc.) → B6.3
    - **Hashtags** — separate from caption; AI suggested + user editable
    - **Image** — current image with options: regenerate, pick a different one from assets, upload a new one, edit text overlay (POST-MVP)
    - **Scheduled time** — date and time picker
    - **Platform** — Instagram only at MVP
    - **Content pillar** — dropdown
- Actions at the bottom: "Approve" (sets status to approved), "Save as draft", "Reject and regenerate" (kicks off a new generation with optional feedback note), "Unschedule", "Delete".
- The post must show a history sidebar (or collapsible section) of all revisions and approval events — this is your audit log surfaced to the user.
- Backend: B7.3, B7.4, B7.5, B6.3, B6.4

### F4.3. Bulk approval view [MVP]

- A queue-style screen showing all posts currently in "needs approval" state, one at a time, swipeable on mobile (Tinder-style).
- For each: full preview, "Approve" / "Edit" / "Reject" buttons.
- Designed for the user to approve a week of content in 2–3 minutes from their phone.
- "Approve all" option with a confirmation (lower-friction users).
- Backend: B7.6

### F4.4. Regenerate week [MVP]

- Action that wipes all upcoming non-approved posts and generates a fresh week based on current brand kit + strategy.
- Confirmation required.
- Useful when the user changes the brand kit significantly.
- Backend: B6.5

---

## 5. On-demand content creation

### F5.1. On-demand post composer [MVP]

- A dedicated route for creating a post immediately, outside the planned calendar.
- Step 1: choose a starting point —
    - **Pick a template** (gallery of preset templates — see F5.2)
    - **Describe what I want** (free-text prompt: "post about our new summer menu launching Monday")
    - **Start from a photo** (pick from assets or upload, AI writes around it)
- Step 2: AI generates 2–3 variants. User picks one or asks for more.
- Step 3: editor (same as F4.2) where the user can refine.
- Step 4: schedule for now / schedule for a date / save as draft.
- Backend: B6.6, B6.7

### F5.2. Template gallery [MVP]

- Browse predefined post templates organized by category: announcement, promotion, behind-the-scenes, customer story, product spotlight, educational, seasonal, holiday, motivational.
- Each template has a preview thumbnail and a short description of when to use it.
- Selecting a template kicks off generation with that template's structure applied to the brand kit.
- Backend: B8.1, B8.2

### F5.3. Custom user templates [POST-MVP]

- User can save a finished post as a reusable template for themselves.
- Backend: B8.3, B8.4

---

## 6. Asset library

### F6.1. Asset library page [MVP]

- Grid view of all uploaded and AI-generated images, filterable by category (place, product, team, general, AI-generated), tag, and date.
- Hover/tap on an asset → quick actions: view full size, edit tags and category, delete, "use in a new post" (→ F5.1 with this asset preselected).
- Multi-select for bulk delete, bulk re-categorize.
- Upload button (large) to add more assets at any time.
- Backend: B4.1a, B4.1b, B4.2, B4.3, B4.4

### F6.2. Asset detail view [MVP]

- Full-size preview, all metadata, edit category and tags, see which posts have used this asset, delete.
- Backend: B4.5

### F6.3. Generated-image gallery [POST-MVP]

- A separate tab inside the asset library for AI-generated images — keeps them organized and lets the user delete generations they didn't like.

---

## 7. Strategy and planning

### F7.1. Strategy overview page [MVP]

- Editable summary of the user's current content strategy: posting cadence, platforms, goals, active content pillars (with frequency weights — "30% product spotlights, 20% behind-the-scenes…"), important upcoming dates.
- "Edit strategy" button → re-runs F2.7 in edit mode.
- Backend: B5.1, B5.2, B5.3

### F7.2. Important dates manager [MVP]

- CRUD list of important dates: name, date, short description, post type (e.g. "promote", "celebrate", "remind").
- The content planner uses these to weight content around those dates.
- Suggest auto-populating with common local holidays based on the user's country.
- Backend: B5.4, B5.5

### F7.3. Content pillars editor [POST-MVP]

- Direct editing of content pillars (rename, change weight, add custom pillar with description). MVP uses the presets selected in F2.7.
- Backend: B5.6, B5.7

---

## 8. Social account connection (deferred)

### F8.1. Social accounts page [POST-MVP]

- List of connected accounts (Instagram, others as added) with status (connected, disconnected, token expiring soon).
- "Connect Instagram" button → walks the user through the Meta requirements:
    - Step 1: confirm your Instagram is set to Business or Creator type (with a "how to switch" guide and screenshots)
    - Step 2: confirm your Instagram is linked to a Facebook Page (with a guide)
    - Step 3: OAuth flow
- On success, show the connected account profile photo and handle.
- "Disconnect" action with confirmation.
- This is post-MVP because Meta app review takes 4–8 weeks. Until then, the product publishes via "copy caption + share via Instagram app" deep links (see F8.2).
- Backend: B9.1, B9.2, B9.3, B9.4

### F8.2. Manual share flow [MVP]

- When the user approves a post and there's no connected account, the "Publish" button is replaced by "Share to Instagram":
    - On mobile: deep link to Instagram with the image pre-selected and caption copied to clipboard, plus a toast: "Caption copied! Paste it in Instagram."
    - On desktop: download image + copy caption + show step-by-step instructions.
- After share, the user can mark the post as "I posted it" to update the calendar status.
- Backend: B7.7

### F8.3. Auto-publishing settings [POST-MVP]

- Per-platform settings: "publish automatically once approved" toggle, "always require approval N hours before scheduled time" setting, default posting times.
- Backend: B9.5

---

## 9. Settings and account

### F9.1. Account settings [MVP]

- Profile (name, profile image, locale, timezone), notification preferences.
- Name, image, locale, timezone, and notification-preference edits hit B1.2.
- **Email changes** call `authClient.changeEmail({ newEmail })` (Better Auth built-in). Better Auth sends a verification link to the new address through the same `sendMagicLink` → Resend pipeline; the email is updated on the `user` row once verified. Show a "pending verification" pill until then.
- There is no password — explicitly do not render a "change password" field.
- "Sign out of all devices" action calls `authClient.revokeSessions()` (Better Auth built-in).
- Backend: B1.2 for profile fields; Better Auth's `/api/auth/*` for email change and session revocation.

### F9.2. Workspace settings [POST-MVP]

- Workspace name, invite team members, roles (owner, editor, viewer), permissions.
- Backend: B10.1, B10.2

### F9.3. Billing [POST-MVP]

- Current plan, usage (posts generated this month, AI image generations), upgrade/downgrade, payment method, invoices.
- Backend: B11.1, B11.2, B11.3

### F9.4. Notifications [MVP minimal]

- A notification center (bell icon) with in-app notifications:
    - Posts ready for approval
    - Posts published (or failed to publish, post-MVP)
    - Token expiring soon (post-MVP)
- Email notifications: posts ready for approval (daily digest by default), failed publishes.
- Backend: B12.1, B12.2, B12.3

---

## 10. Help and feedback

### F10.1. In-app help [MVP minimal]

- A help icon opening a panel with: getting started checklist, FAQ links, contact support button.

### F10.2. Feedback widget [MVP]

- Persistent feedback button that opens a small form: rating + text + optional screenshot. Stores feedback for product team review.
- Backend: B13.1

### F10.3. Onboarding checklist / first-run guide [MVP]

- A persistent checklist on the dashboard for new users:
    - [x] Complete brand profile
    - [x] Upload assets
    - [ ] Approve your first week of content
    - [ ] Share your first post
    - [ ] Connect Instagram (post-MVP)
- Auto-marks items complete as the user does them.

---

## Build order summary (recommended sequence for Claude Code)

This is the order I'd actually have Claude Code build:

1. **Auth shell** — `src/lib/auth/client.ts` with `createAuthClient` + `magicLinkClient` + `jwtClient`, `middleware.ts` calling `/api/auth/get-session` to gate routes (G1), F1.2 (custom magic-link form), F1.4 (sign-out), `lib/api/apiFetch.ts` that mints a Bearer JWT via `/api/auth/token` and attaches it to API calls server-side
2. **Onboarding flow scaffolding** — F2.0 with no content, just the multi-step shell
3. **Onboarding content** — F2.1 through F2.8 one step at a time, integrating with backend as each step is built
4. **Brand kit page** — F3.1, F3.2 (most-edited area after onboarding)
5. **Calendar view shell** — F4.1 with mock data
6. **Post detail/editor** — F4.2 (the heart of the product)
7. **Wire calendar to backend** — replace mock data with real backend calls
8. **Asset library** — F6.1, F6.2
9. **On-demand composer** — F5.1, F5.2
10. **Bulk approval view** — F4.3 (huge UX win, build once core flows work)
11. **Strategy pages** — F7.1, F7.2
12. **Manual share flow** — F8.2
13. **Notifications, settings, help** — F9, F10
14. **Post-MVP features** in order of customer demand

Stop after step 13 and ship. Get 5–10 real users. Listen. Then start post-MVP work.
