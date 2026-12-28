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
| Admin | Also invite people, manage API keys, rename the workspace, see activity, archive projects, delete environments |
| Owner | Also change roles, remove people and invite admins. The last owner can't step down |

Someone outside a workspace gets 404, so ids reveal nothing. A member whose role is too low gets 403. The dashboard hides buttons, but the server decides.

Invitations are single-use links that expire after 7 days. The secret comes after `#`, so it doesn't reach server logs. Only hashes of invitation tokens and API keys are stored.

## 7. Database

All ids are `uuid`; dates are `timestamptz`. `?` means nullable. Columns are snake_case in the database and camelCase in code. Every table with `id` also has `created_at`, except `pages`.

| Table | Columns |
|---|---|
| `organizations` | id, name, imported (marks the workspace holding older data) |
| `organization_members` | organization_id + user_id (key), email?, role `owner/admin/editor/viewer`, created_at |
| `organization_invitations` | id, organization_id, role (not owner), token_hash, created_by, expires_at, accepted_at? |
| `api_keys` | id, organization_id, name, prefix, key_hash, created_by, last_used_at?, revoked_at? |
| `audit_events` | id, organization_id, actor, action, resource_type, resource_id?, detail? |
| `projects` | id, organization_id, name, description, archived_at? |
| `environments` | id, project_id, name (unique per project), type `development/staging/production`, base_url, safety `inspect/interactive`, excluded_paths text[], max_pages (25), max_depth (3), login_encrypted?, authorized_by?, authorized_at? |
| `pages` | id, environment_id + path (unique), title, module, module_locked (a person chose the module), excluded, first_seen_at, last_seen_at |
| `test_suites` | id, project_id, name, description, kinds text[], modules text[], updated_at |
| `test_cases` | id, suite_id, name, description, priority `low/medium/high/critical`, enabled, steps jsonb, version, updated_at |
| `schedules` | id, project_id, environment_id, suite_id?, name, frequency `daily/weekly`, weekday (0 = Sunday), time_of_day, timezone, enabled, next_run_at?, last_run_id?, last_error?, created_by |
| `runs` | id, project_id, environment_id, suite_id?, trigger `manual/schedule/ci`, created_by?, commit_sha?, start_url, max_pages, max_depth, config jsonb, state, selected_modules?, worker_id?, heartbeat_at?, current?, modules jsonb?, auth_page?, pause_id?, pages_total, pages_checked, passed, failed, skipped, error?, warning?, started_at?, finished_at? |
| `run_inputs` | pause_id, run_id, ciphertext: an encrypted answer to a pause, deleted when read |
| `check_results` | id, run_id, module, url (path), kind, name, viewport, status `pass/fail/skip`, expected, actual, screenshot?, classification?, evidence jsonb? |

`runs.config` is `{ kinds, safety, modules, excludedPaths }`, copied when the run starts so later edits don't change it. `evidence` is `{ console: string[], requests: string[] }`. `classification` is one of `application, authentication, network, timeout, test, inconclusive`.

The database itself refuses an interactive production environment. Deleting a parent deletes its children, with one exception: runs stay when their suite is deleted.

## 8. API

All paths start with `/api/v1`. Every error has the format in section 8.3. Limits: 600 requests a minute, 20 run starts a minute, and at most 10 active runs per workspace.

### 8.1 Routes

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

### 8.2 Request bodies and queries

`?` means optional. Unknown fields are rejected.

| Route | Body or query |
|---|---|
| Create or rename a workspace | `{ name }` (1-100) |
| Invitation | `{ role }`: viewer, editor or admin. Returns `{ token, expiresAt }` once |
| Accept invitation | `{ token }` |
| Change role | `{ role }` |
| API key | `{ name }`. The key is returned once |
| Create project | `{ name, description?, environment }` |
| Update project | `{ name?, description?, archived? }` |
| Environment | `{ name, type, baseUrl, authorized: true, safety?, excludedPaths?, maxPages? (1-500), maxDepth? (0-10) }`. Address and type can't be changed later |
| Saved sign-in | `{ email, password }` |
| Page | `{ excluded?, module? }` |
| Suite | `{ name, description?, kinds?, modules? }` |
| Test case | `{ name, description?, priority?, enabled?, steps }` with 1-50 steps |
| Schedule | `{ name, environmentId, suiteId?, frequency, weekday?, timeOfDay: "06:30", timezone: "Asia/Kolkata", enabled? }` |
| Start a run | `{ environmentId, suiteId? , kinds?, modules?, maxPages?, maxDepth? }`. Leave out `modules` to choose after discovery; `[]` tests everything |
| List runs | `?projectId&suiteId&state&page=1&limit=25` (limit up to 100) |
| Overview | `?days=30` (1-365) |
| Results | `?status&kind&module&page=1&limit=50` (limit up to 500) |
| Compare | `?with=<run id>`; by default the previous finished run of the same environment and suite |
| Files | `?path=` `summary.html`, `failures.xlsx`, `results.json` or `shots/<uuid>.png`. Returns `{ url }` |
| Answer sign-in | `{ email, password }` or `{ otp }` (3-12 letters or digits) |
| Choose modules | `{ modules }`, at least one |
| CI run | `{ environmentId, suiteId?, commitSha? }` with `Authorization: Bearer <key>` |

A test step is `{ action, target?, value? }`:

| Action | Needs | Does |
|---|---|---|
| `goto` | value | Opens a path on the same site |
| `click` | target | Clicks a button, link or tab by its visible name |
| `fill` | target, value | Fills a field found by label or placeholder |
| `expect_text` | value | The text is visible |
| `expect_visible` | target | A button, field or text is visible |
| `expect_url` | value | The address contains it |

### 8.3 Responses and errors

- Lists of runs and results: `{ items, total, page, limit }`.
- One run: its columns except the worker's own, plus `projectName, environmentName, environmentType, suiteName, role, queuedAhead` and `moduleResults: [{ module, passed, failed, skipped }]`.
- Compare: `{ base: { id, createdAt } | null, items: [{ kind, url, name, viewport, module, actual, change }] }`, where `change` is `broken, new_check_failing, still_failing` or `fixed`.
- Overview: `{ days, totals, trend: [{ day, passed, failed }], openFailures, modules }`. Pass rate is passed / (passed + failed).
- CI: `{ id, state, done, ok, passed, failed, skipped, error }`. `ok` is true when the run finished with no failures.

```json
{
  "statusCode": 400,
  "error": "bad_request",
  "message": "Text safe to show to a person",
  "requestId": "uuid, also in the server log for 5xx",
  "path": "/api/v1/runs",
  "timestamp": "ISO date",
  "errors": { "field": ["only for validation errors"] }
}
```

409 means the state moved on, for example someone else already answered the pause. 429 means too many requests.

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

### 10.1 Discovery

- Starts at the environment address and follows `<a href>` links breadth first until the page or depth limit.
- Skips other origins, downloads, links such as `mailto:`, excluded paths, and links named like a dangerous action or containing "logout".
- Merges the pages into the site map. Pages a person switched off are not tested.

### 10.2 Modules

- A module is the first path part after the prefix all pages share. With everything under `/dashboard`, `/dashboard/users` belongs to `users`.
- The home page is module `/`. Suite and schedule choices use module names.
- A module a person typed is kept in later runs.

### 10.3 Signing in to the tested site

- A visible password field means a sign-in page. UniA uses the saved sign-in once, or pauses and asks. Runs without a person stop with a message to save a sign-in.
- After submitting, a code screen is recognised by four or more one-character boxes, a short numeric field, or words such as "code" beside a matching field. Then the run pauses for the code.
- If a sign-in or code screen is still showing afterwards, the run fails.
- A sign-in page seen later is recorded as skipped, not asked again.

### 10.4 How each check decides

**Page loads:** fails on a load error, status 400 or higher, an empty page, or an uncaught script error. If loading itself errors, no other check runs on that page.

**API calls:** each fetch or XHR call seen on the page must return 200-399.

**Layout:** fails when the page scrolls sideways or a main button sits off screen at 390, 768 or 1440 px. Map areas are ignored.

**Accessibility:** one failure per broken rule, or one pass when none is found.

**Buttons:** up to 10 clicks a page. Skips disabled buttons, dangerous names and buttons that submit a form. Fails if the click fails or causes an uncaught error.

**Form fields:** up to 20 a page; forms are never submitted. Each value is typed and the page's own validation is read (native validity, `aria-invalid`, or a new visible error message).

| Field | Must be refused | Must be accepted |
|---|---|---|
| email | empty (if required), `abc` | `name@example.com` |
| number | `abc` | `1` |
| tel | `abc` | `0501234567` |
| url | `abc` | `https://example.com` |
| password (required or with a minimum length) | `123` | `12345678` |
| text, textarea (required) | empty | `Test` |
| checkbox, radio (required) | unchecked | checked |
| select (required, with an empty option) | empty option | first real option |
| code-like (numeric or 4-8 characters) | letters | digits |

Optional fields with no rule are recorded as skipped.

**Test cases:** steps run in order and stop at the first problem. One result per case. A step that would leave the site or use a dangerous name is skipped, as are click and fill steps under safe inspection.

### 10.5 Reports

Each run can produce `summary.html`, `failures.xlsx`, `results.json` and a screenshot per failure. Downloads use short-lived signed links.

### 10.6 Failing now

The overview lists failures nobody has rechecked. A failure is cleared when the same check runs again, or when the same kind of check ran on that page and the page loaded. A narrower run never clears what it didn't test. Switching a page off in the site map removes its failures. Only the last 90 days count.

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

### Conventions

**Both:** strict TypeScript, imports through `@/`, code grouped by feature under `modules/`, comments that say why, `// shortcut: <limit>, <when to upgrade>` for known limits, no TypeScript enums.

**Backend:**
- Controllers stay thin; services do the work; every body and query is a class-validator DTO.
- Every resource goes through `AccessService` before it is read or changed. Never query by an id alone.
- Schema changes are migrations. `synchronize` stays off, and the app never migrates by itself.
- Only `BrowserService` starts browsers, only `StorageService` talks to storage, only `SecretBox` encrypts.
- Crawler rules are generic: no site-specific names, routes or messages.
- Never log, store in plain text or return sign-in details. No Playwright traces, because they record them.

**Frontend:**
- Files in `app/` only render a page from `modules/`.
- Use shadcn components from `components/ui`. Tabs switch panels; `Segmented` filters.
- Send changes through `useSave` and requests through `lib/http-client`. Types in `modules/*/api.ts` mirror the backend by hand, so change both.
- Motion shows what changed (navigation, progress, new checks, pauses, step order), never decoration.
- Sentence case and plain words.

## 12. Known limits

Not built: public landing page, AI features, billing, single sign-on, API-description import and API testing, Jira and Slack, visual comparison with a baseline, video, Firefox and WebKit, proof of domain ownership, automatic deletion of old files, performance checks, encryption key rotation.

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
4. Start the API, the worker and the dashboard, and sign in once.
5. Older sites sit in a workspace called "Imported" that nobody can see. Find your id with `SELECT user_id, email FROM organization_members;`, then run `npm run claim -- <user-id> [email]`.

Older sites become projects with one environment called "Default", set to production and safe inspection. Field and button checks need a separate staging or development environment, because an environment's type can't be changed.
