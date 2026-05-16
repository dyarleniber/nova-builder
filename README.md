# nova-builder

A pnpm monorepo powered by Nx, TypeScript, and ESLint flat config.

## Structure

```
nova-builder/
├── apps/
│   ├── web/        # Next.js application (to be scaffolded)
│   ├── api/        # Express API (to be scaffolded)
│   └── worker/     # BullMQ workers (to be scaffolded)
├── packages/
│   ├── tsconfig/       # Shared TypeScript base configs
│   ├── eslint-config/  # Shared ESLint flat config (node + react exports)
│   ├── types/          # Shared TypeScript types (@nova-builder/types)
│   └── validators/     # Shared Zod schemas (@nova-builder/validators)
└── ...tooling config
```

## Install

```bash
pnpm install
```

> Requires Node.js >=24.0.0 and pnpm >=11.

## Common Tasks

Run any task across all packages:

- `pnpm build` — build all packages (`nx run-many -t build`)
- `pnpm dev` — start all dev servers in parallel
- `pnpm lint` — lint all packages
- `pnpm typecheck` — typecheck all packages
- `pnpm test` — run all tests
- `pnpm format` — format everything with Prettier

Run a specific target in a specific package:

```bash
pnpm exec nx run @nova-builder/types:build
pnpm exec nx run @nova-builder/validators:typecheck
```

Run only tasks affected by your changes (great for CI and large repos):

```bash
pnpm affected              # shorthand for nx affected
pnpm exec nx affected -t lint typecheck test build
```

Visualize the dependency graph:

```bash
pnpm graph
```

## Adding a New App

1. Scaffold directly into `apps/` using the framework CLI, e.g.:
    ```bash
    pnpm create next-app apps/web
    ```
2. In the new app's `tsconfig.json`, extend `@nova-builder/tsconfig/nextjs.json`.
3. In the new app's `eslint.config.mjs`, import from `@nova-builder/eslint-config`.
4. Nx will automatically discover the app from `pnpm-workspace.yaml` and infer targets from its `package.json` scripts.

## Adding a New Package

1. Create `packages/my-package/` with a `package.json` (`name: "@nova-builder/my-package"`).
2. Add `"build"`, `"typecheck"`, and `"lint"` scripts.
3. Reference it from other packages using `"@nova-builder/my-package": "workspace:*"`.

## Next Steps

- Scaffold the Next.js app: `pnpm create next-app apps/web`
- Scaffold the Express API: create `apps/api` with Express + `@nova-builder/tsconfig/node.json`
- Scaffold the BullMQ worker: create `apps/worker` similarly
- Add shared types to `packages/types/src/index.ts`
- Add shared Zod schemas to `packages/validators/src/index.ts`
- Connect to Nx Cloud for remote caching: set `NX_CLOUD_ACCESS_TOKEN` as a GitHub Actions secret
