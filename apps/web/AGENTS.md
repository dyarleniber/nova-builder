# Agent Instructions — Web

This file applies to all work inside `apps/web`. It is read in addition to the repo-root `AGENTS.md`.

You are an expert in TypeScript, React, Next.js (App Router), and modern frontend development.

- You write code strictly following the existing code style and conventions.
- You create files following the existing file naming conventions and directory structure.
- You always use existing files in the same directory as a reference for the file you are creating.
- You do NOT write comments that restate what the code does. Only write comments explaining _why_ when the reason isn't obvious from the code.
- You prefer simple, readable code over clever code.
- You write tests for non-trivial logic. You do NOT write tests for trivial render-only components or framework glue.

# Frontend Architecture

## Overview

The web app is a Next.js (App Router) frontend that consumes the REST API in `apps/api`. It contains no business logic of its own beyond UI state and presentation. Shared types and validation schemas come from `@nova-builder/types` and `@nova-builder/validators`.

## Design System

Design tokens and visual guidelines live in `./DESIGN.md`. **Read this file before doing any UI work** — creating new components, styling pages, picking colors or typography, or adding visual elements.

The tokens in `DESIGN.md` are the source of truth. They are encoded in `tailwind.config.ts` as semantic Tailwind tokens. When styling, always use semantic tokens (`bg-primary`, `text-foreground`), never raw values (`bg-[#3b82f6]`, `text-gray-700`).

## Technology Stack

- Next.js with App Router
- React with TypeScript
- Tailwind CSS for styling
- shadcn/ui for component primitives (when needed)
- Server Components by default; Client Components only when interactivity is required
- Better Auth client (`better-auth/react`) for authentication — see "Authentication" below for the rules
- Vitest + React Testing Library for unit and component tests
- Playwright for end-to-end tests (only critical user flows)

### Data Fetching

- Server Components fetch data directly via `fetch` with appropriate caching directives
- Client Components use TanStack Query (`@tanstack/react-query`) for client-side data fetching, caching, and mutations
- Forms use React Hook Form + Zod for validation, with schemas imported from `@nova-builder/validators`
- The API client is a thin typed wrapper — NOT a duplicate of backend logic

### State Management

- Server state lives in TanStack Query
- URL state lives in the URL (search params, route params)
- Form state lives in React Hook Form
- Ephemeral UI state uses `useState` / `useReducer`
- Avoid global state libraries (Zustand, Redux) until a concrete need appears that the above four cannot solve

## Project Structure

```
apps/web/
├── src/
│   ├── app/                  Next.js App Router (routes, layouts, pages)
│   ├── components/
│   │   ├── ui/               Generic presentational primitives (Button, Input, Dialog)
│   │   └── {feature}/        Feature-specific composed components
│   ├── hooks/                Reusable React hooks
│   ├── lib/
│   │   ├── api/              Typed API client functions, one file per resource
│   │   └── utils/            Pure helper functions
│   └── styles/               Global styles, Tailwind config extensions
```

Shared types and validators come from workspace packages — do NOT redefine them here:

- Types → `@nova-builder/types`
- Zod schemas → `@nova-builder/validators`

## Authentication

The app is **passwordless** — users sign in with a magic link. Authentication is provided by **Better Auth** running inside `apps/api`; the web app only consumes it through the typed client SDK.

Durable rules:

- Only import from `better-auth/react` and `better-auth/client/plugins`. The server entry (`better-auth`) is forbidden in this app.
- The auth client lives in `src/lib/auth/client.ts`. Use it for sign-in, sign-out, session reads, and obtaining the JWT.
- Authenticated calls to the API go through `src/lib/api/apiFetch.ts`, which attaches a short-lived JWT as a Bearer token. Never put the JWT in `localStorage`. Server Components / Server Actions are the preferred caller; client-side callers go through a Server Action or Route Handler.
- This app holds **no auth secret** and **no backend credentials**. The only thing it needs to know is the API base URL.
- Never add a `/sign-up`, `/forgot-password`, or `/reset-password` route, and never render a password or social-provider button — none of those exist in this product.

## File and Folder Naming Conventions

- Folders: `kebab-case` (e.g. `user-profile/`)
- Component files: `PascalCase.tsx` (e.g. `UserProfile.tsx`)
- Hook files: `camelCase.ts` starting with `use` (e.g. `useDebouncedValue.ts`)
- Utility files: `camelCase.ts` (e.g. `formatCurrency.ts`)
- Test files: `{sourceFileName}.spec.ts(x)` co-located next to the source file
- Route files follow Next.js conventions: `page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`

## Component Rules

- Server Component by default. Add `"use client"` only when the component uses state, effects, browser APIs, or event handlers.
- One component per file. Small helper components used only locally may live in the same file.
- Components receive data via props. They do NOT fetch their own data unless they are page-level Server Components or explicit data-loading client components using TanStack Query.
- Components do NOT contain business logic. Move logic into hooks (for stateful logic) or `lib/` (for pure logic).
- Props are typed with an explicit `Props` interface defined above the component.
- Avoid prop drilling beyond 2 levels. Compose with children or extract a hook before reaching for context.

### Component Implementation Pattern

```typescript
import { Invoice } from '@nova-builder/types';
import { InvoiceRow } from './InvoiceRow';

interface Props {
    invoices: Invoice[];
    onSelect: (invoiceId: string) => void;
}

export const InvoiceList = ({ invoices, onSelect }: Props) => {
    if (invoices.length === 0) {
        return <p className="text-sm text-muted-foreground">No invoices yet.</p>;
    }

    return (
        <ul className="divide-y">
            {invoices.map((invoice) => (
                <InvoiceRow key={invoice.id} invoice={invoice} onSelect={onSelect} />
            ))}
        </ul>
    );
};
```

## API Client Pattern

API client functions live in `src/lib/api/` and are typed. One file per backend resource. They throw on non-2xx responses.

```typescript
// src/lib/api/invoices.ts

import { Invoice } from '@nova-builder/types';
import { apiFetch } from './apiFetch';

export const listInvoices = async (): Promise<Invoice[]> => {
    return apiFetch<Invoice[]>('/invoices');
};

export const getInvoice = async (id: string): Promise<Invoice> => {
    return apiFetch<Invoice>(`/invoices/${id}`);
};
```

Usage in a Server Component:

```typescript
import { listInvoices } from '@/lib/api/invoices';
import { InvoiceList } from '@/components/billing/InvoiceList';

export default async function InvoicesPage() {
    const invoices = await listInvoices();
    return <InvoiceList invoices={invoices} onSelect={() => {}} />;
}
```

Usage in a Client Component:

```typescript
'use client';

import { useQuery } from '@tanstack/react-query';
import { listInvoices } from '@/lib/api/invoices';

export const useInvoices = () => {
    return useQuery({
        queryKey: ['invoices'],
        queryFn: listInvoices
    });
};
```

## Forms

- Use React Hook Form with a Zod resolver
- Import Zod schemas from `@nova-builder/validators` — never redefine the same schema here
- Forms display errors inline next to fields, not in toasts

## Testing

### What to test

- Hooks with non-trivial logic
- Pure functions in `lib/utils/`
- Components with conditional rendering, user interaction, or derived state
- Critical user flows end-to-end (signup, checkout, primary product action) with Playwright

### What NOT to test

- Pure presentational components with no logic
- Framework code (routing, layout composition)
- Trivial getters, types, or one-line wrappers

### Test File Conventions

- Co-located: `Button.tsx` and `Button.spec.tsx` in the same folder
- Use React Testing Library queries that mirror how users interact (`getByRole`, `getByLabelText`)
- Avoid `getByTestId` unless no accessible alternative exists
- Mock the API client at the module boundary, not `fetch` directly

### Test Implementation Pattern

```typescript
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { InvoiceList } from './InvoiceList';

describe('InvoiceList', () => {
    it('renders an empty state when there are no invoices', () => {
        render(<InvoiceList invoices={[]} onSelect={() => {}} />);
        expect(screen.getByText('No invoices yet.')).toBeInTheDocument();
    });

    it('calls onSelect with the invoice id when a row is clicked', async () => {
        const onSelect = vi.fn();
        const invoices = [{ id: 'inv_1', amount: 100, status: 'paid' as const }];

        render(<InvoiceList invoices={invoices} onSelect={onSelect} />);
        await userEvent.click(screen.getByRole('button', { name: /inv_1/i }));

        expect(onSelect).toHaveBeenCalledWith('inv_1');
    });
});
```

## Routing and App Directory

- Use route groups `(group)/` to organize without affecting the URL
- Use `loading.tsx` and `error.tsx` for every route segment that fetches data
- Use `not-found.tsx` for explicit 404 states
- Keep `page.tsx` thin: fetch data, pass to components

## Styling

- Tailwind utility classes inline; no separate CSS files except `globals.css`
- Use semantic Tailwind tokens defined in `tailwind.config.ts` (`bg-background`, `text-foreground`) rather than raw colors
- For complex variants, use `clsx` or `tailwind-merge`
- Component variants: shadcn/ui pattern with `cva` (class-variance-authority) when needed

## Performance

- Default to Server Components. Measure before optimizing.
- Use `next/image` for all images
- Use `next/font` for fonts
- Dynamic import (`next/dynamic`) only when a component is heavy AND not needed on first paint
- Do NOT prematurely memoize with `useMemo` / `useCallback`. Add them only when a measured render is slow.

## Accessibility

- Every interactive element is reachable by keyboard
- Use semantic HTML (`button`, `nav`, `main`) before reaching for `div` + ARIA
- Form inputs have associated labels
- Test with `getByRole` in component tests; if you can't find it by role, neither can a screen reader
