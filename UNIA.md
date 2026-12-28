# UniA: full project document

UniA tests websites automatically. This document describes the code as it is now, so a person or an AI assistant can work on it without reading everything first. The product plan it follows is `docs/blueprint.md`; the build plan is `docs/superpowers/plans/2026-12-28-workspace-rebuild.md`.

> **For an AI assistant:** you may not see the repository. Treat this document as the current state, and ask for a file by its path instead of guessing. Section 12 lists what doesn't exist.

## 1. What UniA does

You add a website you are allowed to test. UniA opens it in a real browser, follows its links, groups the pages into modules and checks them. You watch the run live, look at failures with a screenshot and browser evidence, compare with an earlier run, and download reports. Runs can also start on a schedule or from a CI pipeline.

| Word | Meaning |
|---|---|
| Workspace | A team's private space. Called `organization` in the code and database |
| Project | One website or app |
| Environment | One place it runs (development, staging, production), with its own address, limits, safety mode and saved sign-in |
| Module | A group of pages, normally the first part of the path |
| Site map | The pages found in an environment; people can rename modules and leave pages out |
| Suite | A saved choice of checks and modules, plus test cases |
| Test case | Ordered steps such as open, click, fill and expect |
| Run | One execution of the checks |
| Check | One result: passed, failed or skipped |

## 2. Architecture

```
Browser ── Next.js dashboard (unia)
              │ JSON + JWT
              ▼
           NestJS API (unia-backend, main.ts) ── Postgres ── Worker (unia-backend, worker.ts)
              │                                                │
              └── signed links ── S3-compatible storage ◄──────┤ reports, screenshots
                                                               ▼
                                              Chromium ── egress proxy ── tested website
```

- The API never opens a browser. It writes a run with state `queued`.
- The worker claims queued runs with `FOR UPDATE SKIP LOCKED`, sends heartbeats, and starts scheduled runs. Several workers can run at once.
- Every write a worker makes is fenced: a worker that lost its run can't overwrite it. A run whose worker dies is marked failed.
- All Chromium traffic goes through a local proxy that refuses private network addresses.

## 3. Tech stack

- Backend: Node, NestJS 12, TypeScript ES modules with the `@/` alias, TypeORM, Postgres (Neon), Playwright (Chromium), axe-core, ExcelJS, AWS S3 client, `@nestjs/throttler`, oxlint, `node:test`.
- Frontend: Next.js 16 (App Router), React 19, Tailwind CSS 4, shadcn components on Radix, Motion (formerly Framer Motion), TanStack Query, axios, next-themes, sonner, Recharts, Neon Auth.

## 4. Folders

```
unia-backend/src
  main.ts, app.module.ts      API process
  worker.ts, core.module.ts   worker process and what both share
  config, database            settings, migrations
  infra/browser               starts Chromium
  infra/network               address policy and egress proxy
  infra/crypto                encrypts saved sign-ins
  infra/storage               S3-compatible storage
  modules/auth                checks the JWT
  modules/organizations       workspaces, members, invitations, API keys, activity
  modules/projects            projects, environments, site map, suites, test cases
  modules/runs                start, list, results, compare, overview
  modules/crawler             discovery, sign-in, checks, test cases
  modules/worker              queue, heartbeats
  modules/schedules, ci, reports
  tests                       end-to-end tests against a throwaway database
unia/src
  app                         routes only
  components/ui               shadcn components
  components                  shell, page header, empty and error states
  modules/<feature>           screens and their data hooks
  lib, hooks                  HTTP client, formatting, saving
```

## 5. Running it

You need Node, Postgres and three processes: API, worker, dashboard.

```bash
cd unia-backend && npm install && cp .env.example .env
```

Fill in `.env`, then create the tables. **On a database that already has data, back it up first: see section 13.**

```bash
npm run migration:run
```

```bash
npm run start:dev
```

```bash
npm run start:worker
```

```bash
cd unia && npm install && cp .env.example .env.local && npm run dev
```

The dashboard is on http://localhost:3000 and the API on http://localhost:8000/api/v1. Without the worker, runs stay queued.

### Backend settings

| Name | Purpose |
|---|---|
| `NODE_ENV`, `PORT` | Mode and port (8000) |
| `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_NAME`, `DB_SSL`, `DB_SSL_REJECT_UNAUTHORIZED` | Postgres |
| `CORS_ORIGINS` | Allowed dashboard addresses, comma separated |
| `SWAGGER_ENABLED` | API docs at `/api/docs`; keep off in production |
| `REPORT_DIR` | Working folder for run files before upload |
| `AWS_ENDPOINT_URL_S3`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`, `S3_BUCKET` | Storage |
| `AUTH_JWKS_URL` | Public keys of the auth provider |
| `AUTH_ISSUER`, `AUTH_AUDIENCE` | Accept only tokens from and for this project. Recommended |
| `SECRETS_KEY` | Encrypts saved sign-ins. `openssl rand -base64 32`. Losing it makes saved sign-ins unreadable |
| `WORKER_CONCURRENCY` | Runs per worker at the same time (2; about 500 MB each) |
| `ALLOW_PRIVATE_TARGETS` | Lets runs reach localhost. Only on your own machine |

### Frontend settings

`NEXT_PUBLIC_NEON_AUTH_URL` is the Neon Auth address. `NEXT_PUBLIC_API_URL` is the API address, including `/api/v1`.

### Useful scripts

| Script | What it does |
|---|---|
| Backend `npm run lint` | Type-aware lint |
| Backend `TEST_DB_PORT=<port> npm test` | All tests, in a database it creates and drops on a local Postgres |
| Backend `npm run check:rules`, `check:report` | Quick self-checks |
| Backend `npm run migration:show`, `migration:revert` | List or undo migrations |
| Backend `npm run claim -- <user-id> [email]` | Give someone the data from before workspaces |
| Frontend `npm run typecheck`, `npm run build` | Checks and production build |

## 6. Access

People sign in with Neon Auth. The API accepts only JWTs signed by a key in `AUTH_JWKS_URL`. A person's first visit creates their own workspace.

| Role | Can |
|---|---|
| Viewer | Read everything except keys and activity |
| Editor | Also start, answer and cancel runs; edit projects, suites and schedules |
| Admin | Also invite people, manage API keys, rename the workspace, see activity |
| Owner | Also change roles and remove people |

Someone outside a workspace gets 404, so ids reveal nothing. A member whose role is too low gets 403. The dashboard hides buttons, but the server decides.

Invitations are single-use links that expire. The secret comes after `#`, so it doesn't reach server logs. Only hashes of invitation tokens and API keys are stored.

## 7. Database

| Table | Holds |
|---|---|
| `organizations` | Workspaces; `imported` marks the one holding older data |
| `organization_members` | Person, role |
| `organization_invitations` | Hashed token, role, expiry |
| `api_keys` | Hashed CI keys, last use, revoked |
| `audit_events` | Who did what |
| `projects` | Name, description, archived date |
| `environments` | Address, type, safety, excluded paths, limits, encrypted sign-in, who confirmed permission |
| `pages` | The site map: path, module, excluded |
| `test_suites`, `test_cases` | Saved checks and steps |
| `schedules` | Frequency, time, time zone, next run |
| `runs` | State, configuration copy, counts, worker and heartbeat |
| `check_results` | One row per check, with evidence |

Rules in the database itself: a production environment can never be interactive, and roles, states and limits are constrained.

## 8. API

All paths start with `/api/v1`. Errors look like `{ statusCode, message, errors? }`. Limits: 600 requests a minute, 20 run starts a minute.

| Area | Routes |
|---|---|
| Workspaces | `GET/POST /organizations`, `PATCH /organizations/:id` |
| People | `GET /organizations/:id/members`, `PATCH/DELETE /organizations/:id/members/:userId`, `POST /organizations/:id/invitations`, `POST /invitations/accept` |
| Keys and activity | `GET/POST /organizations/:id/api-keys`, `DELETE /organizations/:id/api-keys/:keyId`, `GET /organizations/:id/audit` |
| Projects | `GET/POST /organizations/:id/projects`, `GET/PATCH /projects/:id` |
| Environments | `POST /projects/:id/environments`, `PATCH/DELETE /environments/:id`, `PUT/DELETE /environments/:id/login` |
| Site map | `GET /environments/:id/pages`, `PATCH /pages/:id` |
| Suites | `GET/POST /projects/:id/suites`, `GET/PATCH/DELETE /suites/:id`, `POST /suites/:id/cases`, `PATCH/DELETE /cases/:id` |
| Schedules | `GET /organizations/:id/schedules`, `POST /schedules`, `PATCH/DELETE /schedules/:id` |
| Runs | `POST /runs`, `GET /organizations/:id/runs`, `GET /organizations/:id/overview`, `GET /runs/:id`, `GET /runs/:id/results`, `GET /runs/:id/compare`, `GET /runs/:id/files` |
| Answering a run | `POST /runs/:id/auth`, `POST /runs/:id/modules`, `POST /runs/:id/cancel` |
| CI, with an API key | `POST /ci/runs`, `GET /ci/runs/:id` |

A saved sign-in can be replaced or deleted, never read back.

## 9. Run states

```
queued → running → finalizing → finished
            ├─ waiting_for_credentials, waiting_for_otp, waiting_for_modules → running
            ├─ cancelling → cancelled
            └─ failed
```

- A pause ends the run if nobody answers within 15 minutes.
- Runs from a schedule or CI don't wait for a module choice.
- `finished` means the run completed; failed checks are counted separately.
- If uploading reports fails, the run still finishes, with a warning.

## 10. Crawling and safety

- **Safe inspection** is the default: UniA only opens pages and signs in. **Interactive** also types into fields and clicks buttons, and is refused for production.
- Buttons whose name suggests harm (delete, pay, send, log out and similar) are never clicked. This is a name check, so use test data on interactive environments.
- UniA stays on the environment's own origin, respects the excluded paths and stops at the page and depth limits.
- Private, loopback and cloud metadata addresses are blocked for the first address, redirects and everything a page loads, including names that later resolve elsewhere.
- Sign-in details typed during a run are used once and deleted. Query strings are removed from evidence.

| Check | Looks at |
|---|---|
| Page loads | Status and script crashes |
| API calls | Requests the page makes |
| Layout | Sideways scrolling at 390, 768 and 1440 px |
| Accessibility | Automated WCAG A and AA rules (axe-core) |
| Form fields | Validation, interactive only |
| Buttons | Errors after a click, interactive only |
| Test cases | Your saved steps |

Each run can produce `summary.html`, `failures.xlsx`, `results.json` and a screenshot per failure. Downloads use short-lived signed links.

## 11. Dashboard

| Route | Screen |
|---|---|
| `/` | Failing now, pass rate, modules with most failures, latest runs |
| `/projects`, `/projects/new`, `/projects/:id` | List, create, and tabs for runs, site map, suites, environments and settings |
| `/runs`, `/runs/new`, `/runs/:id` | List, start, live run with results, changes and setup |
| `/suites/:id` | Suite and its test cases |
| `/schedules`, `/integrations`, `/settings` | Schedules, CI keys and snippets, people and activity |
| `/invite#token` | Accept an invitation |

The recurring visual is the **check strip**: one mark per check, tall red for failed, short green for passed, hollow for skipped. Colour is never the only signal. Light and dark themes exist, and animation stops for people who ask for reduced motion.

Conventions: use shadcn components from `components/ui`; send changes through `useSave`; send requests through `lib/http-client`; use sentence case and plain words.

## 12. Known limits

Not built: public landing page, AI features, billing, single sign-on, API-description import and API testing, Jira and Slack, visual comparison with a baseline, video, Firefox and WebKit, proof of domain ownership, automatic deletion of old files, performance checks, encryption key rotation.

- "Failing now" uses the latest finished run of each environment and suite. A run limited to a few modules therefore replaces a wider one there.
- Rate limits are counted per API process.
- One encryption key covers all saved sign-ins.
- Automated accessibility rules find only part of the real problems.
- Permission to test a site is a recorded confirmation, not a technical proof.
- The dashboard has no automated tests in the repository.

## 13. Moving an existing database

The `Workspace` migration keeps every site, run and result, but changes tables. The old version of the app stops working with the database afterwards.

1. Back up the database, or create a Neon branch, and stop the old API.
2. Set `SECRETS_KEY`, `AUTH_ISSUER` and `AUTH_AUDIENCE` in the backend, and `NEXT_PUBLIC_API_URL` in the dashboard.
3. Run `npm run migration:run`. Runs that were active are marked failed.
4. Start the API, the worker and the dashboard.
5. Older sites sit in a workspace called "Imported" that nobody can see. Run `npm run claim -- <user-id> [email]` to give it an owner.

Older sites become projects with one environment called "Default", set to production and safe inspection.
