# Agent Instructions

This file is read by AI coding agents (Cursor, Claude Code, and similar tools) before making changes to this repository. Per-app and per-package instructions live in `AGENTS.md` files inside those directories and apply in addition to this file.

## Project Overview

`nova-builder` is a SaaS that helps small business owners manage their social media accounts
and content using AI. The end user is a non-technical small business owner.
Keep everything simple and friendly for that audience.

It is a **package-based pnpm workspace** orchestrated by **Nx**. It is not an "integrated" Nx workspace — packages live in `packages/*` and apps live in `apps/*`, and each one has its own `package.json` with standard npm scripts. Nx infers targets from those scripts; do **not** add per-package `project.json` files unless a target genuinely cannot be expressed as a script.

This is organized as:

```
nova-builder/
├── apps/
│   ├── web/          Next.js (App Router) frontend
│   ├── api/          Express REST API
│   └── worker/       Background workers
└── packages/
    ├── types/        Shared TypeScript types
    ├── validators/   Shared Zod schemas (used by api + web)
    ├── eslint-config/  Shared ESLint config
    └── tsconfig/     Shared tsconfig base files
```

- Package manager: **pnpm** (pinned via `packageManager` in `package.json`)
- Build orchestrator: **Nx**
- Language: **TypeScript** (strict mode everywhere)
- Linter: **ESLint** with flat config (`eslint.config.mjs` / `eslint.config.js`)
- Formatter: **Prettier**
- Validation: **Zod** (in `@nova-builder/validators`)
- Node: Version pinned in `.nvmrc` and `engines`
- Git hooks: **Husky** + **lint-staged**

All internal packages are scoped `@nova-builder/*` and referenced via `"workspace:*"`. Do not bump them to fixed versions.

## Run in Dev Mode

Local infra (MongoDB replica set, Redis, MinIO) runs via Docker Compose. AI features require a Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey).

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
cp apps/worker/.env.example apps/worker/.env
# fill in GEMINI_API_KEY in apps/api/.env and apps/worker/.env
pnpm services:up
pnpm install
pnpm dev
```

Then open `http://localhost:3000/sign-in`, enter any email, and watch the API terminal for a `info`-level log like:

```
{
 to: 'you@example.com',
 url: 'http://localhost:3001/api/auth/...',
 level: 'info',
 message: 'DEV magic link — paste this URL into your browser to sign in',
 timestamp: '2026-05-17T19:20:00.000Z'
}
```

Copy the `url` value into your browser to complete sign-in.

To stop infra: `pnpm services:down`. To wipe all data and volumes: `pnpm services:reset`.
MinIO console is available at `http://localhost:9001` (user: `minioadmin`, password: `minioadmin`).

## General Principles

- Prefer simple, readable code over clever code.
- You write code strictly following the existing code style and conventions.
- You create files following the existing file naming conventions and directory structure.
- You always use existing files in the same directory as a reference for the file you are creating (especially for tests).
- You do NOT write comments that restate what the code does. Only write comments explaining _why_ when the reason isn't obvious from the code.
- When in doubt about a convention, look at existing code in the same directory first, then ask before guessing.

## Monorepo Conventions

### Shared packages

- Cross-cutting types live in `packages/types`. If a type is used by more than one app, it belongs there.
- Validation schemas live in `packages/validators` as Zod schemas. The API uses them to validate incoming requests; the web app uses them in forms via `@hookform/resolvers/zod`. **Never duplicate a schema across apps** — import from `@nova-builder/validators`.

### Adding a dependency

- Add it to the specific app or package that uses it, NOT the root, unless it is a dev tool used across all workspaces.

### Commands

Always prefer the root scripts; they wrap `nx run-many` and respect the cache.

- `pnpm install` — install everything
- `pnpm build` / `pnpm dev` / `pnpm lint` / `pnpm typecheck` / `pnpm test` — fan out to all packages
- `pnpm affected` — run only what's changed (uses Nx's git diff)
- `pnpm graph` — visualize the dependency graph
- `pnpm format` — format the whole repo with Prettier

Target a single package:

```bash
pnpm exec nx run @nova-builder/validators:build
pnpm exec nx run @nova-builder/types:typecheck
```

Reset the cache when something looks stuck:

```bash
pnpm exec nx reset
```

### Adding a new package

1. `mkdir packages/<name> && cd packages/<name>`
2. Create `package.json` with `"name": "@nova-builder/<name>"`, `"private": true`, `"type": "module"`, and the standard `build`/`typecheck`/`lint` scripts (copy from `packages/types/package.json`).
3. Create `tsconfig.json` extending `@nova-builder/tsconfig/node.json` with `rootDir`/`outDir`/`include`.
4. Create `src/index.ts`.
5. Add `"@nova-builder/tsconfig": "workspace:*"` to `devDependencies`.
6. Consumers add `"@nova-builder/<name>": "workspace:*"` to their dependencies.
7. Run `pnpm install` — Nx picks the package up automatically.

### Adding a new app

Scaffold with the framework CLI directly into `apps/`:

```bash
pnpm create next-app apps/web
```

Then wire it up:

1. In the app's `tsconfig.json`, set `"extends": "@nova-builder/tsconfig/nextjs.json"` (or `node.json` for API/worker).
2. In the app's `eslint.config.mjs`, import from `@nova-builder/eslint-config`.
3. Add `"@nova-builder/types": "workspace:*"` and/or `"@nova-builder/validators": "workspace:*"` as needed.
4. Ensure the app's `package.json` exposes `build`, `dev`, `lint`, `typecheck`, and `test` scripts so Nx can run them.

### Nx behavior

- `nx.json` defines `namedInputs` (`default`, `production`, `sharedGlobals`) and `targetDefaults` for `build` / `dev` / `lint` / `typecheck` / `test`.
- `build` has `dependsOn: ["^build"]` so upstream packages build first.
- `dev` is intentionally **not cached** (long-running).
- Cache outputs include `{projectRoot}/dist` and `{projectRoot}/.next` (with `!{projectRoot}/.next/cache`).
- If you add a new target that produces files, update its `outputs` in `nx.json`. Otherwise the cache will return stale results.

### CI (`.github/workflows/ci.yml`)

- Runs on PRs and pushes to `main`.
- Uses `nrwl/nx-set-shas@v4` so `nx affected` works correctly.
- Executes `pnpm exec nx affected -t lint typecheck test build`.
- `NX_CLOUD_ACCESS_TOKEN` is optional — passed via `env:` and CI doesn't fail when the secret is absent.

## Code Style

- TypeScript strict mode is on. Do not weaken it. Don't add `// @ts-ignore`, `any`, or `as unknown as T` without a comment explaining why.
- The root `tsconfig.json` is for IDE-wide settings only; it does **not** emit and does **not** use project references. Don't change that without a strong reason.
- ESM only. Use `import`/`export`, never `require`.
- Prettier config: semicolons, single quotes, 4-space indent, 120-char lines, no trailing commas.
- File naming follows the conventions of each app — see the app-level `AGENTS.md`.

## Git and Commits

- Commit messages follow Conventional Commits: `type(scope): subject` (e.g. `feat(api): add invoice creation endpoint`).
- Keep commits focused. One logical change per commit.
- Never commit `.env` files. Use `.env.example` to document required variables.

## Testing

- Tests run in CI on every PR. A red CI blocks merging.
- Backend (api, worker) and shared packages **must** have tests for non-trivial logic — see `apps/api/AGENTS.md`.
- Frontend tests are pragmatic — see `apps/web/AGENTS.md`.

## What NOT to do

- Do not introduce new top-level dependencies (Redux, Lerna, etc.) without discussion.
- Do not add new tooling "just in case" (Storybook, Changesets, Docker, etc.). Add only when there is a concrete need.
- Do not bypass the shared `packages/validators` and `packages/types` by redefining shapes locally.
- Do not generate unnecessary boilerplate. If a file would be empty or near-empty, don't create it.
- Do not modify another app's code as a side effect of a task in this app. If a change is needed across apps, surface it.
- Don't migrate to an "integrated" Nx layout (`libs/`, generated `project.json` everywhere, Nx executors). This is intentionally a package-based workspace.
- Don't add Changesets, Renovate, Docker, Nx Cloud setup, or Nx generators "just in case". Add them when explicitly asked.
- Don't introduce a second package manager or lockfile.
- Don't pin internal `@nova-builder/*` packages to fixed versions — always `workspace:*`.
- Don't put environment variables or secrets in tracked files. `.env*` is gitignored except `.env.example`.
- Don't disable strict mode or ESLint rules locally to silence an error you don't understand — surface it instead.

## When You're Done

Before declaring a task complete, run from the repo root:

```
pnpm lint
pnpm typecheck
pnpm test
```

Fix any errors. Only report success when all three pass.
