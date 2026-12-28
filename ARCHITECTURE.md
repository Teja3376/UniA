# UniA architecture

UniA tests websites. It maps a site, checks its pages and shows what changed. This file covers what spans both apps; each module describes itself.

```
Browser -- dashboard (unia, Next.js)
             | JSON + JWT
             v
           API (unia-backend, main.ts) -- Postgres -- worker (unia-backend, worker.ts)
             |                                          |
             +-- signed links -- S3 storage <-----------+ reports, screenshots
                                                        v
                                     Chromium -- egress proxy -- tested website
```

- The API never opens a browser. It writes a run with the state `queued`; a worker takes it.
- All Chromium traffic goes through a proxy that refuses private addresses, also after a redirect or a changed DNS name.

## Backend: a modular monolith

NestJS 12, TypeORM, Postgres. Each folder in `unia-backend/src/modules` owns its module, controllers, services, DTOs, entities, tests and `MODULE.md`.

| Module | Owns |
|---|---|
| [auth](unia-backend/src/modules/auth/MODULE.md) | Who is calling |
| [organizations](unia-backend/src/modules/organizations/MODULE.md) | Workspaces, roles, API keys, activity, access checks |
| [projects](unia-backend/src/modules/projects/MODULE.md) | Projects, environments, site map, suites |
| [runs](unia-backend/src/modules/runs/MODULE.md) | The life of a run, results, overview |
| [schedules](unia-backend/src/modules/schedules/MODULE.md) | Runs that start by themselves |
| [ci](unia-backend/src/modules/ci/MODULE.md) | Runs from a pipeline |
| [worker](unia-backend/src/modules/worker/MODULE.md) | The queue |
| [crawler](unia-backend/src/modules/crawler/MODULE.md) | Chromium and the checks |
| [reports](unia-backend/src/modules/reports/MODULE.md) | Files of a run |

Around them: `common/` (words, types and helpers that several modules share), `infra/` (browser, encryption, network, storage), `config/`, `database/` (migrations).

Rules:

- Controllers only pass requests on. Decisions and queries live in services.
- Input is checked by class-validator DTOs. The global pipe refuses unknown fields.
- Every read and write of someone's data goes through `AccessService`. The one exception is CI: an API key belongs to a workspace, so `CiService` and `RunsService.forOrganization` compare that workspace directly.
- A module uses another module's services only when that module exports them. Entities and DTO types may be imported across modules, because the tables are related. There are no repositories or interfaces on top of TypeORM.
- `common/` and `infra/` never import a feature module.
- The schema changes only through migrations. Never edit one that has been merged.
- The strings in `infra/crypto/contexts.ts` are part of the encryption. Changing one makes saved sign-ins unreadable.

## Frontend

Next.js 16 (App Router), React 19, Tailwind 4, shadcn, Motion, TanStack Query.

```
unia/src
  app/                 routes: metadata and one page component, nothing else
  modules/<module>/    pages, components, hooks, types, constants, README.md
  components/          shared: brand, common, layout, navigation, ui (shadcn)
  hooks/               shared hooks: useSave, useIsMobile
  lib/                 HTTP client, errors, formatting
```

Rules:

- Pages are `XxxPage.tsx`, components `Xxx.tsx`, hooks `useXxx.ts`. Files in `components/ui` keep shadcn's own names.
- Named exports; only route files use a default export.
- Only hooks call the API. Changes go through `useSave`, which refreshes the screen and reports errors.
- Inside a component: library hooks and state, values, API hooks, handlers, effects, early returns, the main return. A value an API hook needs comes before it.
- `can(role)` hides controls. The server decides.

Design: colours are tokens in `app/globals.css` (Mineral & Clay). Never write a hex value in a component. Status colours mark status only and always come with a word.

## Errors

Every API error has this shape:

```json
{ "statusCode": 400, "error": "bad_request", "message": "Safe to show", "requestId": "uuid", "path": "/api/v1/runs", "timestamp": "ISO date", "errors": { "field": ["validation only"] } }
```

404 also means "not in your workspace", 403 a role that is too low, 409 that the state moved on, 429 too many requests (600 a minute; 20 run starts a minute).

## Running it

Copy each `.env.example` (to `.env` in the backend, `.env.local` in the dashboard) and fill it in. Then, in three terminals:

- `cd unia-backend && npm install && npm run migration:run && npm run start:dev`
- `cd unia-backend && npm run start:worker` (without it, runs stay queued)
- `cd unia && npm install && npm run dev`

**On a database that already has data, back it up before `migration:run`.** The `Workspace` migration keeps old sites and runs, but the old version of the app stops working with it. Afterwards, `npm run claim -- <user-id> [email]` gives someone the older data.

## Checks

| Where | Command | What |
|---|---|---|
| Backend | `npm run lint` | Type-aware lint |
| Backend | `TEST_DB_PORT=<port> npm test` | End-to-end tests in a database it creates and drops on a local Postgres |
| Dashboard | `npm run typecheck`, `npm test`, `npm run build` | Types, navigation rules, production build |
| Dashboard | `npm run test:ui -- http://localhost:3000` | Buttons, navigation and accessibility on `/dev/ui`; needs the dev server and the backend's packages |

## Known limits

- Rate limits are counted in each API process.
- No email or notifications, no single sign-on, no billing.
- The workspace pages have no automated tests in the repository; only the shared parts do.
