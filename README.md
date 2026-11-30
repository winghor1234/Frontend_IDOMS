# NAFRI — Admin Portal

The web admin portal for **NAFRI**: a multi-tenant admin PWA for managing an organization's
people and access. It covers users, roles and permissions, branches, currencies, content
languages and organization settings, plus the activity feed, audit log, notifications,
plan usage and the trash (restore / permanent delete).

This app is the management front-end. It talks to the NAFRI backend (`nafri-backend`,
Express + Prisma) under `/api/v1`.

## Tech Stack

| Concern         | Choice                                                        |
| --------------- | ------------------------------------------------------------- |
| Framework       | React 19 + TypeScript 7                                       |
| Build tool      | Vite 8 (+ `vite-plugin-pwa`)                                  |
| Routing         | TanStack Router (file-based, auto code-splitting)             |
| Server state    | TanStack Query                                                |
| Tables          | TanStack Table + Virtual                                      |
| UI state        | Zustand                                                       |
| Forms           | react-hook-form + zod (`@hookform/resolvers`)                 |
| UI primitives   | Radix UI + shadcn-style components                            |
| Styling         | Tailwind CSS 4 (`class-variance-authority`, `tailwind-merge`) |
| i18n            | i18next + react-i18next (en, lo)                              |
| Charts          | Recharts                                                      |
| Motion          | `motion`                                                      |
| Secure storage  | `secure-ls` (AES)                                             |
| Lint / format   | Biome                                                         |
| Tests           | Vitest + Testing Library                                      |
| Package manager | `bun` (`bun.lock` is authoritative)                           |

## Getting Started

### Prerequisites

- [Bun](https://bun.sh)
- Node.js 22 for the test and tooling scripts
- The NAFRI backend running locally (default `http://localhost:8080`)

### Install & run

```bash
bun install

# copy env and adjust as needed
cp .env.example .env

bun run dev
```

The dev server runs on **http://localhost:3100** (`strictPort` — it fails rather than
hopping onto a neighbouring app's port). Requests to `/api` and `/uploads` are proxied to
the backend at `http://localhost:8080`.

## Environment Variables

Defined in `.env` (see `.env.example`). Vite bakes these into the bundle at build time.

| Variable            | Description                                         |
| ------------------- | --------------------------------------------------- |
| `VITE_API_BASE_URL` | Backend API base URL (e.g. `http://localhost:8080`) |
| `VITE_APP_NAME`     | Display name of the app (falls back to `NAFRI`)     |

## Scripts

| Command                       | What it does                                                     |
| ----------------------------- | ---------------------------------------------------------------- |
| `bun run dev`                 | Start the Vite dev server (port 3100)                            |
| `bun run build`               | Type-check then build for production (`tsc && vite build`)       |
| `bun run preview`             | Preview the production build                                     |
| `bun run typecheck`           | Type-check only (`tsc --noEmit`)                                 |
| `bun run check`               | Biome check + auto-fix (`biome check --write .`)                 |
| `bun run check:api`           | Fail if a URL literal appears outside `src/core/api`             |
| `bun run check:api:diff`      | Diff the app's `METHOD /path` inventory against the recorded one |
| `bun run check:api:baseline`  | Re-record that inventory after an intentional endpoint change    |
| `bun run check:i18n`          | i18n tests (bundle parity, key usage, golden master)             |
| `bun run check:i18n:baseline` | Re-write the untranslated-strings baseline                       |
| `bun run check:size`          | Enforce file-size limits (`scripts/check-file-size.mjs`)         |
| `bun run test`                | Run Vitest in watch mode                                         |
| `bun run test:run`            | Run tests once                                                   |
| `bun run test:coverage`       | Run tests with coverage                                          |

## Project Structure

```
src/
├── app/           # Providers, layouts, router, boot, config, error boundaries
├── core/          # Low-level utilities — api, auth, i18n, theme, permissions,
│                  #   organization, security, hooks
├── shared/        # Reusable across modules — ui components, forms, table, filters,
│                  #   import / export, trash, translations, barcode, search
├── modules/       # Feature modules (mirror the backend)
│   ├── platform/      # auth, users, roles, organizations, branches, languages,
│   │                  #   settings, audit-logs, me
│   ├── activity/      currencies/    dashboard/      departments/
│   ├── notifications/ realtime/      trash/          usage/
├── routes/        # TanStack Router file-based routes
│   ├── __root.tsx
│   ├── _app/          # authenticated app shell + feature routes
│   └── _guest/        # login, forgot-password
├── routeTree.gen.ts   # GENERATED — do not edit
└── styles/
```

### Conventions

- **Components**: `PascalCase.tsx`, named exports.
- **Hooks**: `useCamelCase.ts`.
- **Feature layout**: `api` (queries, mutations), `model`, `components`, `pages`, `i18n`
  and `route-exports` colocated per feature.
- **Query keys**: hierarchical array factories in `core/api/query-keys`.
- **Server data** lives in TanStack Query — **not** Zustand.
- **Dates** are UTC on the wire.
- **Translations**: every user-facing string goes through i18n; each module ships its own
  `en.ts` and `lo.ts` bundles, registered in order from `core/i18n/register-all.ts`.
- Import alias `@` → `src/`.

## Architecture Notes

- **Multi-tenant**: every request is scoped to an organization; the backend derives the
  organization from the access token.
- **Permissions**: the backend sends the member's permission codes with `/me`; routes
  (`RoutePermissionGate`), menu items and actions are gated on them (`useCan`).
- **PWA**: `vite-plugin-pwa` with `registerType: 'prompt'` (the user chooses when to take an
  update). `/api` requests are never cached (`NetworkOnly`). Heavy vendors (react, tanstack,
  radix, charts, motion, i18n, forms, icons, date) are split into separate chunks.
- **Routing**: file-based with auto code-splitting; `routeTree.gen.ts` is generated
  (`scripts/regen-routes.mjs`) — never edit it by hand.

## Building for Production

```bash
bun run build      # outputs to dist/
bun run preview    # serve the build locally on port 3100
```

A `docker/` directory is included for containerized deployment (nginx serving the static
build). The image build reads its `VITE_*` values from `.env.prod`.
