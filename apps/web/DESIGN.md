# Design System

A reference for visual identity, tokens, and UI conventions in the web app.
Read this before doing any UI work — picking colors, building a new screen,
adding a new component variant, or writing user-facing copy.

> **For AI assistants:** Tokens, type scales, and rules in this document are
> the source of truth. Prefer existing tokens over new values. When you need a
> color, size, or spacing value that is not defined here, pick the closest
> token rather than inventing a new one.

The product runs on **Next.js (App Router) + Tailwind CSS + shadcn/ui**. The
tokens below are expressed as shadcn-compatible CSS variables (HSL components,
space-separated) so they compose cleanly with Tailwind utilities and shadcn
components.

---

## 1. Design Principles

Four principles guide every visual decision. When in doubt, return to them.

| Principle      | What it means                                                                                                          |
| -------------- | ---------------------------------------------------------------------------------------------------------------------- |
| **Clarity**    | Every element has a clear purpose. Hierarchy is obvious. The user should never have to guess what something does.      |
| **Warmth**     | Friendly and human, never cold or corporate. Soft neutrals, gentle contrast, plain language, encouraging microcopy.    |
| **Confidence** | Calm and reassuring. We're the friendly expert sitting next to the user. Motion is smooth. Layouts breathe.            |
| **Practical**  | This is a tool. Help the user finish their task fast. Density and structure win over decoration. Remove before adding. |

**Audience note.** The end user is a non-technical small business owner who is
busy, often on their phone, and probably suspicious of "AI tools." Every
screen should feel like a calm coworker, not a dashboard. Plain words. Real
defaults. No empty hype.

**Heuristics**

- Remove before adding. If an element doesn't earn its place, cut it.
- Prefer one strong focal point per screen over many competing ones.
- Whitespace is structural, not wasted — but density is fine where the user is doing real work (calendar, brand kit, asset library).
- Consistency builds trust: reuse tokens, components, and patterns. Use shadcn primitives before reaching for custom UI.

---

## 2. Color System

### 2.1 Approach

The product uses **shadcn's semantic token API** (`--background`,
`--foreground`, `--primary`, `--muted`, `--destructive`, etc.) so that every
shadcn component picks up the brand without per-component overrides.

A small **brand layer** (`--brand-*`) exposes the raw blue/ivory/gold values
for the rare cases that need them directly (logo, marketing pages, decorative
brand accents).

A **status layer** (`--success`, `--warning`, `--info`) extends shadcn with
SaaS-specific semantics. `--destructive` is shadcn's; the others are ours.

**Rules**

- Use semantic Tailwind utilities (`bg-primary`, `text-muted-foreground`, `border-input`). Never raw hex (`bg-[#0E2A3A]`) and never raw Tailwind palette (`bg-blue-900`).
- Use `--brand-*` only for the wordmark, the marketing landing page, and the (very rare) intentional gold accent.
- Use `--success` / `--warning` / `--info` / `--destructive` for status. Never repurpose `--primary` for "success."
- Color is never the only signal. Pair it with text, an icon, or a shape (status pill + icon + label).

### 2.2 Brand palette (source values)

These are the canonical brand colors. They feed the semantic tokens in §2.3.

| Name         | Hex       | Role                                          |
| ------------ | --------- | --------------------------------------------- |
| Deep Blue    | `#0E2A3A` | Primary brand color                           |
| Lifted Blue  | `#17384A` | Hover / soft surfaces on dark                 |
| Pressed Blue | `#081D2B` | Pressed states / dark mode background         |
| Ivory        | `#F2EFEA` | Light mode background                         |
| Ivory Soft   | `#F7F4EF` | Light mode card / panel                       |
| Ivory Alt    | `#E9E4DC` | Light mode muted / subtle hover               |
| Ink          | `#141414` | Primary text on light                         |
| Ink Muted    | `#4A4A4A` | Secondary text on light                       |
| Muted Gold   | `#BFA46A` | Brand accent — restrained use only (see §2.6) |
| Soft Gold    | `#D4BE8A` | Hover state for gold accents                  |

### 2.3 Tokens — `globals.css`

Paste this into `apps/web/src/app/globals.css`. Values are HSL components so
they compose with alpha via Tailwind (`hsl(var(--primary) / 0.5)`).

```css
@layer base {
    :root {
        /* ── Surfaces ─────────────────────────────────── */
        --background: 37 23% 93%; /* ivory */
        --foreground: 0 0% 8%; /* ink */
        --card: 38 34% 95%; /* ivory soft */
        --card-foreground: 0 0% 8%;
        --popover: 0 0% 100%; /* white */
        --popover-foreground: 0 0% 8%;

        /* ── Primary (brand) ──────────────────────────── */
        --primary: 202 61% 14%; /* deep blue */
        --primary-foreground: 37 23% 93%;

        /* ── Secondary / muted / accent ───────────────── */
        --secondary: 36 23% 89%; /* ivory alt */
        --secondary-foreground: 202 61% 14%;
        --muted: 36 23% 89%;
        --muted-foreground: 0 0% 29%; /* ink muted — AA on ivory */
        --accent: 36 23% 89%; /* subtle hover bg */
        --accent-foreground: 202 61% 14%;

        /* ── Status ───────────────────────────────────── */
        --destructive: 353 51% 46%;
        --destructive-foreground: 37 23% 93%;
        --success: 146 33% 37%;
        --success-foreground: 37 23% 93%;
        --warning: 34 63% 50%;
        --warning-foreground: 0 0% 8%;
        --info: 200 19% 46%;
        --info-foreground: 37 23% 93%;

        /* ── Lines / inputs / focus ───────────────────── */
        --border: 36 17% 82%;
        --input: 36 13% 69%;
        --ring: 202 61% 14%;

        /* ── Brand layer (use sparingly) ──────────────── */
        --brand-ink-blue: 202 61% 14%;
        --brand-ivory: 37 23% 93%;
        --brand-accent: 41 40% 58%; /* muted gold */
        --brand-accent-soft: 42 46% 69%;

        /* ── Geometry ─────────────────────────────────── */
        --radius: 0.5rem; /* 8px base */
    }

    .dark {
        --background: 204 69% 10%; /* pressed blue */
        --foreground: 37 23% 93%;
        --card: 202 61% 14%; /* deep blue */
        --card-foreground: 37 23% 93%;
        --popover: 201 53% 19%; /* lifted blue */
        --popover-foreground: 37 23% 93%;

        --primary: 37 23% 93%; /* invert: ivory on dark */
        --primary-foreground: 202 61% 14%;

        --secondary: 201 53% 19%;
        --secondary-foreground: 37 23% 93%;
        --muted: 201 53% 19%;
        --muted-foreground: 36 15% 77%;
        --accent: 201 53% 19%;
        --accent-foreground: 37 23% 93%;

        --destructive: 353 51% 56%;
        --destructive-foreground: 37 23% 93%;
        --success: 146 33% 47%;
        --success-foreground: 0 0% 8%;
        --warning: 34 63% 60%;
        --warning-foreground: 0 0% 8%;
        --info: 200 19% 56%;
        --info-foreground: 0 0% 8%;

        --border: 200 19% 25%;
        --input: 200 19% 35%;
        --ring: 41 40% 58%; /* gold focus ring on dark */
    }

    * {
        @apply border-border;
    }

    body {
        @apply bg-background text-foreground;
        font-feature-settings:
            'rlig' 1,
            'calt' 1;
    }
}
```

### 2.4 Tokens — `tailwind.config.ts` snippet

```ts
export default {
    darkMode: ['class'],
    theme: {
        extend: {
            colors: {
                background: 'hsl(var(--background) / <alpha-value>)',
                foreground: 'hsl(var(--foreground) / <alpha-value>)',
                card: {
                    DEFAULT: 'hsl(var(--card) / <alpha-value>)',
                    foreground: 'hsl(var(--card-foreground) / <alpha-value>)'
                },
                popover: {
                    DEFAULT: 'hsl(var(--popover) / <alpha-value>)',
                    foreground: 'hsl(var(--popover-foreground) / <alpha-value>)'
                },
                primary: {
                    DEFAULT: 'hsl(var(--primary) / <alpha-value>)',
                    foreground: 'hsl(var(--primary-foreground) / <alpha-value>)'
                },
                secondary: {
                    DEFAULT: 'hsl(var(--secondary) / <alpha-value>)',
                    foreground: 'hsl(var(--secondary-foreground) / <alpha-value>)'
                },
                muted: {
                    DEFAULT: 'hsl(var(--muted) / <alpha-value>)',
                    foreground: 'hsl(var(--muted-foreground) / <alpha-value>)'
                },
                accent: {
                    DEFAULT: 'hsl(var(--accent) / <alpha-value>)',
                    foreground: 'hsl(var(--accent-foreground) / <alpha-value>)'
                },
                destructive: {
                    DEFAULT: 'hsl(var(--destructive) / <alpha-value>)',
                    foreground: 'hsl(var(--destructive-foreground) / <alpha-value>)'
                },
                success: {
                    DEFAULT: 'hsl(var(--success) / <alpha-value>)',
                    foreground: 'hsl(var(--success-foreground) / <alpha-value>)'
                },
                warning: {
                    DEFAULT: 'hsl(var(--warning) / <alpha-value>)',
                    foreground: 'hsl(var(--warning-foreground) / <alpha-value>)'
                },
                info: {
                    DEFAULT: 'hsl(var(--info) / <alpha-value>)',
                    foreground: 'hsl(var(--info-foreground) / <alpha-value>)'
                },
                border: 'hsl(var(--border) / <alpha-value>)',
                input: 'hsl(var(--input) / <alpha-value>)',
                ring: 'hsl(var(--ring) / <alpha-value>)',
                brand: {
                    blue: 'hsl(var(--brand-ink-blue) / <alpha-value>)',
                    ivory: 'hsl(var(--brand-ivory) / <alpha-value>)',
                    accent: 'hsl(var(--brand-accent) / <alpha-value>)'
                }
            },
            borderRadius: {
                lg: 'var(--radius)',
                md: 'calc(var(--radius) - 2px)',
                sm: 'calc(var(--radius) - 4px)'
            }
        }
    }
};
```

### 2.5 Semantic token reference

| Token                 | Use                                                          |
| --------------------- | ------------------------------------------------------------ |
| `background`          | App / page background                                        |
| `foreground`          | Primary text                                                 |
| `card`                | Card / panel surface, slightly lifted from background        |
| `popover`             | Floating surfaces (dropdowns, popovers, command palette)     |
| `primary`             | Primary buttons, key CTAs, links in app chrome               |
| `secondary`           | Secondary buttons, subtle filled chips                       |
| `muted`               | Inactive backgrounds, low-emphasis surfaces                  |
| `muted-foreground`    | Captions, descriptions, helper text                          |
| `accent`              | Hover background for list items, menu items                  |
| `destructive`         | Delete, irreversible actions, error states                   |
| `success`             | Approved status, published status, success toasts            |
| `warning`             | Posts needing approval, expiring tokens, soft warnings       |
| `info`                | Neutral info banners, "scheduled" status, secondary metadata |
| `border`              | Default dividers, card borders                               |
| `input`               | Form input borders                                           |
| `ring`                | Focus ring (also used by `focus-visible:`)                   |
| `brand-accent` (gold) | See §2.6 — very limited use                                  |

### 2.6 The gold accent — when to use it

Gold (`--brand-accent`) is the one piece of personality in an otherwise neutral
palette. **It is not a shadcn token on purpose** — that prevents accidental
overuse.

**Allowed uses**

- Focus rings on dark surfaces (already wired via `--ring` in dark mode).
- A 1px decorative rule (16–32px wide) inside the brand kit page header.
- The "Promote in next campaign" toggle indicator in the products editor.
- A single accent stroke on empty states' illustrations.
- The brand wordmark on marketing pages, **never** in the app chrome.

**Never**

- Primary buttons, link colors, status indicators, body text, large fills.
- Anywhere it could be mistaken for a functional color.

---

## 3. Typography

One typeface for the entire product: **Inter**. Loaded via `next/font` so it
is self-hosted, subsetted, and zero-CLS.

```ts
// apps/web/src/app/layout.tsx
import { Inter } from 'next/font/google';

const inter = Inter({
    subsets: ['latin'],
    variable: '--font-sans',
    display: 'swap'
});
```

```css
:root {
    --font-sans: 'Inter', ui-sans-serif, system-ui, sans-serif;
    --font-mono: ui-monospace, 'SF Mono', Menlo, monospace;
}

body {
    font-family: var(--font-sans);
    font-size: 16px;
    line-height: 1.5;
    -webkit-font-smoothing: antialiased;
}
```

### 3.1 Type scale

Use Tailwind's defaults; they map cleanly to these tokens.

| Use                               | Tailwind class                                                       | Size / line height | Weight |
| --------------------------------- | -------------------------------------------------------------------- | ------------------ | ------ |
| Page title (rare, e.g. dashboard) | `text-3xl font-semibold`                                             | 30 / 36px          | 600    |
| Section heading                   | `text-2xl font-semibold`                                             | 24 / 32px          | 600    |
| Card / panel title                | `text-lg font-semibold`                                              | 18 / 28px          | 600    |
| Sub-heading                       | `text-base font-medium`                                              | 16 / 24px          | 500    |
| Body — default                    | `text-base`                                                          | 16 / 24px          | 400    |
| Body — compact                    | `text-sm`                                                            | 14 / 20px          | 400    |
| Helper / caption                  | `text-sm text-muted-foreground`                                      | 14 / 20px          | 400    |
| Label (form / eyebrow)            | `text-xs font-medium uppercase tracking-wider text-muted-foreground` | 12 / 16px          | 500    |
| Microcopy                         | `text-xs`                                                            | 12 / 16px          | 400    |

**Rules**

- Weights: 400, 500, 600. Avoid 700+; we don't shout.
- Line height: `leading-tight` (1.25) for large headings, `leading-normal` (1.5) for body, `leading-relaxed` (1.625) for long paragraphs.
- Use sentence case for headings, buttons, and labels (`Create post`, not `Create Post`).
- No italics for emphasis. If something needs emphasis, use weight or color.
- Numbers in tables and metrics use `tabular-nums` (`font-variant-numeric: tabular-nums`) so columns align.

### 3.2 Avoid

- `text-xl` and `text-4xl+` outside the marketing surface (see Appendix).
- Decorative serif fonts. We are a tool.
- All-caps body copy. Eyebrow labels are the only place all-caps is allowed.
- Letter-spacing on body text. Only on eyebrow labels (`tracking-wider`).

---

## 4. Spacing & Layout

### 4.1 Spacing scale

We use **Tailwind's default 4-based scale**. Prefer named increments over arbitrary values.

| Token           | px  | Typical use                                    |
| --------------- | --- | ---------------------------------------------- |
| `space-1` (4)   | 4   | Icon-to-text gap, tight inline stacks          |
| `space-2` (8)   | 8   | Between inline elements, chip padding-y        |
| `space-3` (12)  | 12  | Button padding-y, compact stacks               |
| `space-4` (16)  | 16  | Between related blocks, default card padding-y |
| `space-6` (24)  | 24  | Card padding-x, between paragraphs             |
| `space-8` (32)  | 32  | Section sub-blocks                             |
| `space-12` (48) | 48  | Between section title and content              |
| `space-16` (64) | 64  | Vertical section padding inside a page         |

### 4.2 App shell measurements

| Element                     | Desktop  | Mobile | Notes                                              |
| --------------------------- | -------- | ------ | -------------------------------------------------- |
| Sidebar (expanded)          | `260px`  | hidden | Collapsible to `64px` icon-only on `lg` and below  |
| Top bar height              | `56px`   | `56px` | Sticky, opaque background                          |
| Main content padding        | `32px`   | `16px` | `px-8 py-6` desktop / `px-4 py-4` mobile           |
| Max content width           | `1280px` | `100%` | Centered. Wider for calendar / table-heavy pages.  |
| Reading width (long forms)  | `640px`  | `100%` | For onboarding steps and brand kit editors         |
| Modal / sheet — desktop     | `560px`  | full   | Sheet from right on desktop; full screen on mobile |
| Modal — destructive confirm | `420px`  | `90vw` | Always centered, focus-trapped                     |
| Touch target (mobile)       | —        | `44px` | Minimum tap area for buttons, pills, list items    |

### 4.3 Radii

A single `--radius` token (8px) drives the shadcn scale. Don't introduce new values.

| Tailwind class | Computed | Use                                       |
| -------------- | -------- | ----------------------------------------- |
| `rounded-sm`   | `4px`    | Chips, tags, inline labels                |
| `rounded-md`   | `6px`    | Inputs, small cards, badges               |
| `rounded-lg`   | `8px`    | Buttons, cards, dialogs, popovers         |
| `rounded-xl`   | `12px`   | Marketing-only large cards (see Appendix) |
| `rounded-full` | —        | Avatars and status dots only              |

### 4.4 Borders & shadows

- Default border: `border border-border` (1px).
- Input border: `border border-input`.
- On dark surfaces shadcn already swaps `--border` to a subtle ivory — no manual override needed.
- Shadows are subtle. Use `shadow-sm` (default cards) and `shadow-md` (popovers, dialogs). Avoid `shadow-lg+` and colored shadows.

---

## 5. Motion

Motion is smooth and **fast**. Confidence, not flourish.

| Property             | Value                           | Use                                 |
| -------------------- | ------------------------------- | ----------------------------------- |
| UI state change      | `150ms`                         | Hover, focus, button press          |
| Element enter / exit | `200ms`                         | Popover, dropdown, toast            |
| Sheet / dialog       | `250ms`                         | Sheets, large modals                |
| Easing — default     | `cubic-bezier(0.4, 0, 0.2, 1)`  | Ease-in-out, shadcn default         |
| Easing — entrance    | `cubic-bezier(0.16, 1, 0.3, 1)` | Gentle deceleration for new content |

**Rules**

- No bounce, overshoot, or spring physics.
- Avoid simultaneous, competing animations. Sequence them or pick one.
- Respect `prefers-reduced-motion: reduce` — disable non-essential transitions. shadcn primitives already do this via Radix; preserve that.
- Hover states should be visible but understated (color shift, subtle elevation, never scale jumps).

---

## 6. Components — shadcn overrides

The component library is **shadcn/ui**. Install primitives as needed via the
shadcn CLI and tweak only when the brand or product needs it. Do not re-build
Button, Card, Dialog, etc. from scratch.

This section documents our **deviations and conventions**, not the primitives
themselves.

### 6.1 Button

| Variant       | When to use                                                 |
| ------------- | ----------------------------------------------------------- |
| `default`     | Primary action — exactly one per screen / section           |
| `secondary`   | Common secondary actions ("Cancel", "Save as draft")        |
| `outline`     | Tertiary actions inside dense areas (toolbars, table rows)  |
| `ghost`       | Icon-only buttons in toolbars, "Close" buttons inside cards |
| `destructive` | Delete, "Remove", "Reject" — anything irreversible          |
| `link`        | Inline text links inside paragraphs                         |

**Conventions**

- Default size is `default` (h-10). Use `sm` inside dense tables only.
- A `loading` state shows a `Loader2` icon (`animate-spin`) and disables the button. Don't use a spinner instead of the label — keep the label so the user knows what they triggered.
- Destructive actions always go through a confirmation dialog (see §8.2).
- Icon-only buttons (`size="icon"`) **must** have an `aria-label`.

### 6.2 Card

Cards are the dominant surface in the app (brand kit, dashboard, calendar entries, asset thumbnails).

- Default: `bg-card text-card-foreground border border-border rounded-lg shadow-sm`.
- Padding: `p-6` (24px) for content-heavy cards; `p-4` (16px) for compact cards (asset thumbnails, calendar entries).
- Card header should use a `text-lg font-semibold` title and a `text-sm text-muted-foreground` description. Keep description short.
- Don't nest cards inside cards. If you need separation inside a card, use a divider (`border-t`) or a muted background (`bg-muted/40`).

### 6.3 Input, Textarea, Select

- Always inside a shadcn `Form` from `react-hook-form` with a Zod resolver from `@nova-builder/validators`.
- Show validation errors **inline below the field**, never in a toast.
- Label above input. Helper text below input, above the error slot.
- `placeholder` is for format hints (`yourname@example.com`), not for labels.

### 6.4 Status pill / Badge

Used heavily on the calendar (F4.1) and notification center.

| Status         | Badge variant    | Color token        | Icon            |
| -------------- | ---------------- | ------------------ | --------------- |
| Draft          | `outline`        | `muted-foreground` | `FileText`      |
| Needs approval | `default` (warn) | `warning`          | `Clock`         |
| Approved       | `default`        | `success`          | `Check`         |
| Scheduled      | `secondary`      | `info`             | `CalendarClock` |
| Published      | `default`        | `success`          | `Send`          |
| Failed         | `destructive`    | `destructive`      | `AlertTriangle` |

Always pair the color with the icon and the text. A colored pill alone is not enough (a11y + color-blindness).

### 6.5 Dialog vs Sheet vs Drawer

- **Dialog**: short, focused interaction. Confirmations, small forms (1–3 fields), single-message AI rewrite prompts.
- **Sheet** (side panel): contextual editing without losing the page. Post detail on desktop (F4.2), edit-card-in-place on the brand kit.
- **Drawer** (bottom on mobile): the mobile equivalent of Sheet. Post detail on mobile uses a full-screen route, not a drawer — too much content.
- **Full-screen modal**: long flows (onboarding step in a modal). Rare — prefer a real route.

### 6.6 Tabs, Accordion, Command

- Tabs: use `Tabs` for switching between equivalent views of the same data (calendar month / week / list).
- Accordion: use for FAQ-style content or per-card "edit mode" inside the brand kit only if a Sheet feels too heavy.
- Command (`cmd+k`): not in MVP. Add only when there are ≥ 6 top-level routes.

---

## 7. App Shell

### 7.1 Layout

```
┌──────────────────────────────────────────────────────────┐
│  Top bar (56px) — logo, workspace switcher, user menu     │
├──────────┬───────────────────────────────────────────────┤
│          │                                                │
│ Sidebar  │  Main content                                  │
│ (260px)  │  • Page header (title + primary action)        │
│          │  • Content                                     │
│          │                                                │
└──────────┴───────────────────────────────────────────────┘
```

### 7.2 Top bar

- Sticky, `bg-background/95 backdrop-blur` so it stays readable while content scrolls underneath.
- Left: wordmark (lowercase `nova builder`, Inter, weight 500).
- Center: optional breadcrumb on deep routes.
- Right: notifications bell → popover (F9.4), user avatar → dropdown (account, sign out, theme toggle).

### 7.3 Sidebar

- Vertical list of primary routes (Dashboard, Calendar, Brand kit, Assets, Strategy, Settings).
- Each item: `Lucide` icon (20px) + label. Active state: `bg-accent text-accent-foreground rounded-md`.
- Section labels (eyebrow style, `text-xs uppercase tracking-wider text-muted-foreground`) group routes (e.g. "Content", "Account").
- Collapsible to icon-only on `lg` and below; icons keep their `aria-label`.

### 7.4 Page header

Every route renders a page header:

- Title: `text-2xl font-semibold` (sentence case).
- Optional description: `text-sm text-muted-foreground`, one line, ≤ 80 chars.
- Right: the single primary action for the page (e.g. "Create post").

### 7.5 Mobile

- Sidebar collapses into a `Sheet` triggered by a hamburger in the top bar.
- Top bar shrinks to logo + actions; the workspace switcher moves into the sheet.
- Bulk approval (F4.3) is **mobile-first** — design it for thumbs, not mouse. Swipe gestures are acceptable here (the one exception to our "calm motion" rule, because they map to a real-world action).

---

## 8. State Patterns

Every data-bound view must explicitly handle four states. **Never let an empty
or loading state look like a broken page.** This is non-negotiable (see G3 in
the frontend plan).

### 8.1 Loading

- **Initial load**: skeleton in the shape of the final content. Use `Skeleton` from shadcn. Skeletons match the layout: a card list shows skeleton cards, a table shows skeleton rows.
- **Refetch / mutation**: keep the previous content, dim it (`opacity-60 pointer-events-none`), show a small `Loader2` icon next to the action that triggered it. Do NOT replace the content with a spinner.
- **Long jobs** (onboarding website scrape, 30–90s — F2.2): show a progress card with cycling status messages ("Reading your website…", "Identifying your products…"). Optimism > realism for waits this long.

### 8.2 Empty

- A short, friendly title (sentence case, ≤ 6 words): `Nothing scheduled yet.`
- A one-sentence explanation of what would normally be here: `Approved posts show up here on their scheduled day.`
- A primary action that's the obvious next step: `Generate your first week of content`.
- Optional: a small line illustration (single stroke, `currentColor`, no photographic imagery).

```
┌─────────────────────────────────┐
│                                 │
│      [ small illustration ]     │
│                                 │
│      Nothing here yet.          │
│      Once approved, your posts  │
│      will appear here.          │
│                                 │
│      [ Generate first week ]    │
│                                 │
└─────────────────────────────────┘
```

### 8.3 Error

- Recoverable error (network, transient): inline alert with `AlertCircle` icon + plain-language message + a "Try again" button. **Never blame the user.**
- Fatal error (404, 500): use `error.tsx` / `not-found.tsx`. Same calm tone. Always offer a route home.
- Form validation errors: inline next to the field. Use the error message from the Zod schema in `@nova-builder/validators` — do not invent a different message in the UI.

| Type             | Token         | Example                                                        |
| ---------------- | ------------- | -------------------------------------------------------------- |
| Inline alert     | `destructive` | `We couldn't reach your website. Try again or paste manually.` |
| Field error      | `destructive` | `Use a valid URL (must start with https://)`                   |
| Page-level error | `destructive` | `Something went wrong on our end. Try again, or refresh.`      |

### 8.4 Success

- Quick acknowledgements: `Toast` (sonner), bottom-right on desktop, top on mobile, `success` variant. Title only (no description), 3-second auto-dismiss.
- Larger confirmations (after onboarding completion, first generation): a `Dialog` with a single primary action to move forward.

---

## 9. Feedback

### 9.1 Toast (Sonner)

Use the shadcn `sonner` integration. Toasts are **transient**, not a log.

| Variant | When                                                 | Example                                   |
| ------- | ---------------------------------------------------- | ----------------------------------------- |
| Success | A user action succeeded                              | `Saved.`                                  |
| Info    | A background event the user might want to know about | `New posts are ready to review.`          |
| Warning | Soft warning, action recommended but not required    | `Your Instagram connection expires soon.` |
| Error   | An action failed; recovery is possible               | `Couldn't save. Try again.`               |

**Rules**

- One sentence, sentence case, no exclamation marks.
- No emoji.
- If the user needs to act, include an action button (`Undo`, `Try again`, `View`).
- Don't toast on read operations or trivial state changes.

### 9.2 Confirmation dialog

Required for any destructive or irreversible action (see G5).

```
Are you sure you want to delete this post?
This can't be undone. The draft will be permanently removed.

[ Cancel ]              [ Delete post ]   ← destructive
```

- Title is a question, sentence case.
- Description states the consequence in plain language.
- Destructive button label is **specific** (`Delete post`), never generic (`Confirm`, `OK`).
- Cancel is `secondary`, on the left. Destructive is `destructive`, on the right and is **not** the default focus.

### 9.3 Inline form errors

- Below the field, `text-sm text-destructive`.
- One error per field at a time. Show the first failing rule from Zod.
- Form-level error (server rejected the whole form) goes in an `Alert` above the submit button.

---

## 10. Forms

The mechanical contract is established in `apps/web/AGENTS.md`:
**React Hook Form + `@hookform/resolvers/zod` + Zod schemas from
`@nova-builder/validators`**. This section covers the visual side.

- Label above input (`text-sm font-medium`), required indicator only if the
  field is required (asterisk `*` in `text-destructive`).
- Optional fields are marked with `(optional)` in muted grey **after the label
  text**, not the other way around. Aim for ≤ 30% of fields being marked
  optional — if it's higher, you have too many fields.
- Helper text below input (`text-xs text-muted-foreground`). Used for format
  hints and explanations. Disappears when an error replaces it.
- Vertical spacing between fields: `space-y-4` for default, `space-y-6` for
  long forms where breathing room helps.
- Multi-step forms (onboarding): show the step indicator at the top,
  back/next at the bottom. Save on every step transition (see G7).

**Onboarding-specific rules** (F2.x):

- One concept per step. Don't combine "business basics" with "products" on one screen.
- Every step has a "Skip for now" affordance unless the field is required for content generation. Skip is a `ghost` button, never the primary action.
- Show approximate progress ("Step 3 of 8"). Never hide the total.
- On mobile, one input per viewport. The thumb-zone matters more than the visual elegance.

---

## 11. Data Display

### 11.1 Lists

- Vertical list with `divide-y divide-border`, each row `py-4 px-2`.
- Row layout: icon/avatar (left) + content (middle, flex-1) + actions (right).
- Click on the row navigates. Inline actions are icon buttons (`ghost`) on the right.
- Hover: `bg-accent/50`. Active: `bg-accent`.

### 11.2 Tables

- Use shadcn `Table` for tabular data with clear columns (e.g. publishing history).
- Header: `text-xs font-medium uppercase tracking-wider text-muted-foreground`.
- Cells: `text-sm`, vertical padding `py-3`, horizontal `px-4`.
- Numeric columns use `tabular-nums` and right-align.
- Hover row: `bg-muted/40`.
- For browsing-heavy data (assets), prefer a grid of cards, not a table.

### 11.3 Calendar (F4.1)

- Month view: 7-column grid, `aspect-square` cells on desktop, scrollable.
- Each cell shows up to 3 post chips; overflow renders a `+N more` chip.
- Post chips use the status pill style (§6.4) and are colored by content pillar (the pillar color comes from a separate palette derived from the brand colors — not from the status palette).
- Today is marked with a 2px `ring-primary` outline, never a fill.

### 11.4 Asset library (F6.1)

- CSS grid, `grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5`, gap `4`.
- Each thumbnail: `aspect-square`, `rounded-md`, `object-cover`. AI-generated images get a small `Sparkles` badge in the top-right corner (no gold — use `info` token).
- Multi-select uses a checkbox revealed on hover (always visible on touch).

---

## 12. Iconography

- **Single icon set: [Lucide](https://lucide.dev/)** (`lucide-react`). Don't mix sets.
- Stroke width: 1.75–2px (Lucide default). Don't customize.
- Sizes: `16px` (dense table cells, badges), `20px` (default inline, buttons), `24px` (top bar, sidebar). Express via Tailwind: `h-4 w-4`, `h-5 w-5`, `h-6 w-6`.
- Color: inherit from text (`currentColor`). Never apply gold to functional icons.
- Pair icons with text labels. Icon-only is allowed for: close (`X`), search (`Search`), navigation arrows, drag handles. Always with an `aria-label`.

---

## 13. Imagery

The product handles two kinds of imagery: user uploads (their photos) and AI-generated images. Both are content, not decoration.

- Display with `next/image` for lazy-loading, format optimization, and sizing.
- Default radius for content images: `rounded-md`. Hero / full-bleed: square corners.
- Aspect ratio is preserved at all costs. Use `object-cover` for thumbnails and the Instagram preview (1:1 by default, 4:5 for portrait posts).
- AI-generated images carry a small `Sparkles` badge so the user always knows the source.
- Empty / placeholder thumbnails use `bg-muted` with a subtle `Image` icon, never a gradient or stock photo.

---

## 14. Voice & Tone

We sound like a friendly expert sitting next to the user — calm, clear,
encouraging. Never a salesperson. Never a chatbot trying too hard.

### 14.1 Voice IS

- Clear and direct.
- Warm and human.
- Plain — short words, short sentences.
- Encouraging without being saccharine.
- Honest — says what something does, plainly. Owns mistakes.
- Practical — helps the user finish their task.

### 14.2 Voice IS NOT

- Loud, salesy, or hyperbolic.
- Stiff, corporate, or jargon-heavy.
- Overly casual, slangy, or full of memes.
- Patronising or "explainer-y."
- Chatty for the sake of it.

### 14.3 Writing rules

- Address the user as **"you"**. Use **"we"** sparingly for the product / team voice.
- Sentence case for headings, buttons, labels (`Create post`, not `Create Post`).
- Avoid exclamation marks. Confidence doesn't shout. One exception: a small celebration after onboarding (`You're all set.`).
- Avoid emoji in product UI. (Marketing surfaces may use them sparingly.)
- Skip filler ("Please", "Kindly", "Just"). Cut "Awesome!", "Great!", "Yay!".
- If a technical word is unavoidable (OAuth, hashtag, content pillar), define it inline or link to a short explainer.
- Numbers below ten: spell out in prose. Above ten: numerals. In data / settings: always numerals.

### 14.4 Microcopy library

| Context             | Use                                                      | Avoid                                              |
| ------------------- | -------------------------------------------------------- | -------------------------------------------------- |
| Primary CTA         | `Get started` / `Generate first week`                    | `🚀 Get Started Now!`                              |
| Secondary action    | `Save as draft`                                          | `Save it for later`                                |
| Inline link         | `Edit brand kit`                                         | `Click here to edit your brand kit`                |
| Empty state         | `Nothing scheduled yet.`                                 | `Oh no, it's empty 😅`                             |
| Loading (short)     | `Saving…`                                                | `Please wait while we save…`                       |
| Loading (long)      | `Reading your website. This usually takes a minute.`     | `Loading…`                                         |
| Success toast       | `Saved.` / `Post approved.`                              | `Awesome! You did it!`                             |
| Soft error          | `We couldn't save that. Try again?`                      | `Whoops! Something broke!!`                        |
| Hard error          | `Something went wrong on our end. Try again or refresh.` | `Error 500: Internal Server Error`                 |
| Destructive confirm | `Delete this post? This can't be undone.`                | `Are you really really sure???`                    |
| Approval prompt     | `Looks good?`                                            | `Please review and approve the following content:` |
| Onboarding skip     | `Skip for now`                                           | `I'll do this later`                               |
| Required field      | `Required`                                               | `*This field is mandatory*`                        |

### 14.5 AI-generated content

When showing AI output (caption, image, suggested hashtags):

- Frame as a suggestion: `Here's a first draft. Edit anything that doesn't sound like you.`
- Never claim authority: avoid `The best caption for this is…`.
- Always show an obvious way to regenerate, edit, or reject. Approval is opt-in, never opt-out.

---

## 15. Accessibility

Accessibility is not optional. We target **WCAG 2.1 AA** at minimum.

- **Contrast.** Body text on background ≥ 4.5:1. Large text (≥ 24px or ≥ 19px bold) ≥ 3:1. Our `--primary` on `--background` exceeds AAA. The `--muted-foreground` token is calibrated for AA at body size.
- **Focus.** Every interactive element has a visible focus state. shadcn primitives use `focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2` — preserve it. Never `outline: none` without a replacement.
- **Hit targets.** Minimum `44 × 44px` on touch surfaces. Use `min-h-11 min-w-11` if a visual element is smaller than its tap area.
- **Motion.** Respect `prefers-reduced-motion: reduce`. shadcn handles this through Radix; if you add custom animations, gate them.
- **Semantics.** Use the right HTML element (`button` for actions, `a` for navigation, `h1`–`h6` for hierarchy). Don't fake structure with `div`s.
- **Labels.** Every form input has an associated `<label>` (use shadcn `FormLabel`). Icon-only buttons have an `aria-label`. Decorative SVGs have `aria-hidden="true"`.
- **Color is never the only signal.** Pair colors with text, icons, or shapes. Status pills always carry a label.
- **Keyboard.** Every flow that works with a mouse works with the keyboard. Test the calendar, post editor, and bulk approval with keyboard only — these are the highest-impact surfaces.

---

## 16. Quick Reference

```
TOKENS (semantic — use these in code)
  bg-background       text-foreground
  bg-card             text-card-foreground
  bg-primary          text-primary-foreground
  bg-secondary        text-secondary-foreground
  bg-muted            text-muted-foreground
  bg-destructive      text-destructive-foreground
  bg-success / warning / info  (+ -foreground)
  border-border       border-input       ring-ring

BRAND (use sparingly)
  bg-brand-blue       text-brand-ivory       text-brand-accent

TYPE
  Inter, weights 400 / 500 / 600
  Base 16px, line-height 1.5
  Sentence case everywhere

GEOMETRY
  --radius: 0.5rem   →   rounded-sm 4 · rounded-md 6 · rounded-lg 8

MOTION
  150ms UI · 200ms enter/exit · 250ms sheet/dialog
  ease-in-out (UI) · power3.out (entrance)

LAYOUT
  Sidebar 260px · Top bar 56px · Page padding 32 / 16
  Max width 1280 (app) · 640 (reading)

VOICE
  Plain · warm · sentence case · no exclamation · no emoji in product
```

---

## Appendix A — Marketing surfaces

The marketing landing page (F1.1) and any future blog / pricing pages are the
one place where the editorial side of the brand can come through. They live in
the same Next.js app but follow a slightly different ruleset.

**What changes on marketing pages**

- **Display font.** Cormorant Garamond may be loaded for hero headings only.
  Load via `next/font/google` as `--font-display`. Use Inter for everything
  else, including body copy. Never use the display font inside the product
  app.
- **Gold accent.** Allowed for decorative rules, italic emphasis on dark
  hero sections, and the wordmark on dark backgrounds.
- **Layout.** Larger vertical rhythm (`py-24` sections), wider max-widths,
  hero typography up to `text-6xl` or larger.
- **Italics.** Allowed for emphasis on a single word or short phrase.

**What stays the same**

- All brand tokens. The marketing pages must use the same `--primary`,
  `--background`, `--brand-*` tokens — no new palettes.
- Voice. Marketing copy can be a touch more expressive, but the same plain
  words, sentence case, and no-exclamation rule apply.
- Accessibility, motion, iconography, and semantic HTML rules — all unchanged.

Keep marketing components physically separate from the product (e.g. under
`src/components/marketing/`) so the boundary between "tool" and "site" stays
crisp.
