# UniA: full project document

> **For the AI assistant reading this:** you cannot see the repository. This document describes the code as it exists, not a plan. Treat it as the source of truth. If you need the exact contents of a file, ask for it by the path given here instead of guessing. Follow the conventions in section 13 when you propose code. Items in section 14 are known limitations, not features.

## Contents

1. What UniA is
2. How a run works, end to end
3. Tech stack
4. Folder structure
5. Setup, scripts and environment variables
6. Database
7. REST API
8. Run lifecycle and state machine
9. Crawler: discovery, sign-in, modules
10. The checks
11. Reports and file storage
12. Frontend dashboard
13. Conventions
14. Known limitations and risks
15. Glossary

---

## 1. What UniA is

UniA is a **universal web testing tool**. An operator pastes the URL of any website. UniA opens it in a real headless Chromium browser, finds its pages, signs in if needed, groups the pages into modules, and tests the modules the operator picks. It records every check as **pass**, **fail** or **skip** and produces a report.

"Universal" means the rules are generic. Nothing in the crawler names a specific product, route or error message, and no test scripts are written per site.

What it checks on each page:

| Kind | Question it answers |
|---|---|
| `page` | Does the page load with a title or text, and without an uncaught JavaScript error? |
| `field` | Do form fields reject bad values and accept good ones? |
| `button` | Can buttons be clicked without an uncaught error? |
| `api` | Did the fetch/XHR calls seen on the page return 200-399? |
| `layout` | Does the page fit at 390, 768 and 1440 px wide? |
| `auth` | Did signing in to the tested site work? |

There are two separate npm projects in one parent folder:

- `unia-backend/`: NestJS API, crawler, database and reports. Port **8000**.
- `unia/`: Next.js dashboard. Port **3000**.

There are **two different sign-ins**. Do not confuse them:

1. **Operator sign-in**: the person using UniA signs in to the dashboard with Neon Auth. The API requires that JWT on every route.
2. **Tested-site sign-in**: credentials for the website under test, entered during a run when the crawler finds a login page.

---

## 2. How a run works, end to end

```
Operator            Dashboard (3000)            API (8000)                 Chromium
   | sign in ----------> Neon Auth (JWT)
   | URL + limits -----> POST /api/runs ---------> create rows, start crawl --> open site
   |                     poll /runs/current (1s)   discover pages <------------ links
   | email + password -> POST current/auth ------> (only if a login page) ----> submit login
   | code -------------> POST current/auth ------> (only if a code screen) ---> submit code
   | pick modules -----> POST current/modules ---> check each chosen page ----> run checks
   |                                               write report, upload to S3
   | results <---------- redirect to /runs/<id>
```

1. The operator enters a URL, max pages (default 25) and max depth (default 3).
2. The API finds or creates the **application** (one per URL origin), creates a **run**, and returns immediately. The crawl continues in the background.
3. **Discovery** visits same-origin links breadth-first and collects URLs. No checks run on pages yet.
4. If a page has a visible password field, the run pauses for credentials. If a code screen follows, it pauses again for the code.
5. Pages are grouped into **modules** and the run pauses for the operator to choose which to test.
6. Every page of the chosen modules is checked. Each result is saved to the database as it happens.
7. The report files are written locally, then uploaded to object storage.
8. The dashboard moves to the results page.

Each pause lasts at most **15 minutes**, then the run fails.

---

## 3. Tech stack

Versions are the ranges in each `package.json`.

### Backend (`unia-backend`)

| Area | Choice |
|---|---|
| Framework | NestJS 12 on Express (`@nestjs/common`, `core`, `platform-express` ^12.3.2) |
| Language | TypeScript ^6.0.3, strict, ES modules (`"type": "module"`), target ES2023 |
| Browser automation | Playwright ^1.64.1 (Chromium, headless) |
| Database | PostgreSQL through TypeORM ^1.1.2 and `pg` ^8.23.1; Neon Postgres or a local one |
| Object storage | S3-compatible Neon storage through `@aws-sdk/client-s3` and `s3-request-presigner` ^3.1161.0 |
| Auth | `jose` ^6.2.15, verifying Neon Auth JWTs against a JWKS |
| Validation | `class-validator` ^0.15.1, `class-transformer` ^0.5.1 |
| Excel | `exceljs` ^4.4.0 |
| API docs | `@nestjs/swagger` ^12.1.0 |
| HTTP security | `helmet` ^8.3.0 |
| Lint / format | `oxlint` (type-aware) and `prettier` |

### Frontend (`unia`)

| Area | Choice |
|---|---|
| Framework | Next.js ^16.4.5, App Router |
| UI | React ^19.3.1 |
| Styling | Tailwind CSS ^4.3.4 with colour tokens in CSS; no component library |
| Server state | `@tanstack/react-query` ^5.105.3 |
| HTTP | `axios` ^1.21.0 |
| Auth | `@neondatabase/auth` ^0.6.0-beta with `BetterAuthReactAdapter` |
| Language | TypeScript ^7.0.2, strict |

---

## 4. Folder structure

```
UniA/
├── .claude/launch.json              dev server definitions (backend 8000, dashboard 3000)
├── unia-backend/
│   ├── .env.example
│   ├── package.json, nest-cli.json, tsconfig.json, tsconfig.build.json
│   ├── .oxlintrc.json, .prettierrc
│   ├── qa-report/runs/<runId>/      local run output (git-ignored)
│   └── src/
│       ├── main.ts                  bootstrap: prefix, helmet, CORS, Swagger, listen
│       ├── app.module.ts            root module; global guard, pipe and filter
│       ├── swagger.ts
│       ├── config/
│       │   ├── validation.ts        env variables, defaults and validation
│       │   └── configuration.ts     typed AppConfiguration + getAppConfig()
│       ├── database/
│       │   ├── data-source.ts       entity and migration lists (registered by hand)
│       │   ├── cli.ts               run | revert | show | diff
│       │   └── migrations/1762000000000-InitialSchema.ts
│       ├── runtime/
│       │   ├── register-alias.ts    registers the "@/..." import hook for Node
│       │   └── alias-hooks.ts
│       ├── scripts/
│       │   ├── check-rules.ts       self-check for module naming
│       │   └── check-report.ts      self-check for report output
│       ├── common/
│       │   ├── dto/api-error.dto.ts
│       │   ├── filters/all-exceptions.filter.ts
│       │   └── pipes/validation.pipe.ts
│       ├── infra/
│       │   ├── browser/             BrowserService: the one Chromium process
│       │   └── storage/             StorageService: S3 upload, exists, signed URL
│       └── modules/
│           ├── auth/                NeonJwtVerifier, JwtAuthGuard
│           ├── applications/        tested websites and their run history
│           ├── runs/                run lifecycle, live status, results
│           ├── crawler/             internal, no controller
│           │   ├── constants/rules.ts
│           │   └── services/        crawler, auth-step, checks, session
│           └── reports/             report files and download links
└── unia/
    ├── .env.example
    ├── package.json, next.config.ts, postcss.config.mjs, tsconfig.json
    └── src/
        ├── app/                     routes only; each page.tsx renders a module page
        ├── providers/query-provider.tsx
        ├── components/              app-header, count-cards, failures-table, status-pill
        ├── lib/                     http-client, auth-client, errors, query-client, format, ui
        └── modules/
            ├── auth/                pages/sign-in-page, ui/auth-gate
            ├── applications/        hooks, pages, types
            └── runs/                hooks, pages, types, ui
```

### Backend module dependencies

```
RunsModule ──> ApplicationsModule
           ──> CrawlerModule ──> BrowserModule
           ──> ReportsModule ──> StorageModule
AuthModule (its guard is applied globally)
```

`RunsModule` already imports `ApplicationsModule`, so `ApplicationsService` reads the `runs` and `check_results` tables with raw SQL to avoid a circular import. This is a deliberate, commented shortcut.

---

## 5. Setup, scripts and environment variables

### First run

```bash
# Backend (postinstall also downloads Playwright's Chromium)
cd unia-backend
npm install
cp .env.example .env        # then fill in the values
npm run migration:run
npm run start:dev           # http://localhost:8000/api

# Frontend, in a second terminal
cd unia
npm install
cp .env.example .env.local  # then fill in the Neon Auth URL
npm run dev                 # http://localhost:3000
```

The Node version is not pinned in either `package.json`. The backend scripts use `--env-file-if-exists`, so they need a recent Node release.

### Backend scripts

| Script | What it does |
|---|---|
| `start:dev` | Build, then run in watch mode with the alias hook |
| `build` | `nest build` into `dist/` |
| `start` / `start:prod` | Run `dist/main.js` |
| `lint` | `oxlint --type-aware src/` |
| `format` | Prettier on `src/**/*.ts` |
| `migration:run` / `migration:revert` / `migration:show` | Database migrations |
| `check:rules` | Assert-based check of module naming |
| `check:report` | Assert-based check of the HTML and Excel output |

`cli.ts` also supports `diff` (print the SQL needed to match the entities), but no npm script exposes it.

### Frontend scripts

`dev` (port 3000), `build`, `start` (port 3000). There is no lint or test script.

### Backend environment variables

Validated at startup by `config/validation.ts`; an invalid value stops the server.

| Variable | Default | Purpose |
|---|---|---|
| `NODE_ENV` | `development` | `development`, `test` or `production` |
| `PORT` | `8000` | API port |
| `DB_HOST` | `localhost` | Postgres host |
| `DB_PORT` | `5432` | Postgres port |
| `DB_USERNAME` | `postgres` | |
| `DB_PASSWORD` | empty | |
| `DB_NAME` | `unia` | |
| `DB_SSL` | `false` | Turn on for Neon |
| `DB_SSL_REJECT_UNAUTHORIZED` | `false` | Verify the database certificate |
| `CORS_ORIGINS` | `http://localhost:3000` | Comma-separated allow-list |
| `SWAGGER_ENABLED` | `true` | Serve the API docs |
| `REPORT_DIR` | `qa-report` | Local output folder, relative to the backend folder |
| `S3_BUCKET` | `assets` | Bucket for run files |
| `AUTH_JWKS_URL` | **required, no default** | Neon Auth key set; must be https |

Read directly by the AWS SDK, so UniA does **not** validate them: `AWS_ENDPOINT_URL_S3`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`.

### Frontend environment variable

`NEXT_PUBLIC_NEON_AUTH_URL`: the Neon Auth URL. It is public by design.

The API address is **not** an environment variable. It is a constant, `http://localhost:8000/api`, in `unia/src/lib/http-client.ts`.

---

## 6. Database

PostgreSQL, three tables. Schema changes happen **only through migrations**: `synchronize` and `migrationsRun` are both `false` and must stay that way. Applied migrations are tracked in `unia_migrations`.

```
applications 1 ──< runs 1 ──< check_results      (both foreign keys ON DELETE CASCADE)
```

### `applications`: one tested website

| Column | Type | Notes |
|---|---|---|
| `id` | uuid | primary key, `gen_random_uuid()` |
| `origin` | text | unique; scheme + host + port |
| `created_at` | timestamptz | default `now()` |

### `runs`: one test run

| Column | Type | Notes |
|---|---|---|
| `id` | uuid | primary key |
| `application_id` | uuid | FK to `applications` |
| `start_url` | text | |
| `max_pages` | integer | CHECK > 0 |
| `max_depth` | integer | CHECK >= 0 |
| `state` | text | default `running`; CHECK, see section 8 |
| `selected_modules` | text[] | null until the operator chooses |
| `pages_checked` | integer | default 0 |
| `passed`, `failed`, `skipped` | integer | default 0 |
| `error` | text | nullable |
| `started_at` | timestamptz | default `now()` |
| `finished_at` | timestamptz | nullable |

Index: `idx_runs_application_started (application_id, started_at)`.

### `check_results`: one check

| Column | Type | Notes |
|---|---|---|
| `id` | uuid | primary key; also the screenshot file name |
| `run_id` | uuid | FK to `runs` |
| `module` | text | |
| `url` | text | path and query, not the full URL |
| `kind` | text | CHECK: `page`, `api`, `button`, `field`, `layout`, `auth` |
| `name` | text | the crawler trims it to 200 characters |
| `viewport` | text | CHECK: `390`, `768`, `1440`, `n/a` |
| `status` | text | CHECK: `pass`, `fail`, `skip` |
| `expected` | text | |
| `actual` | text | the crawler trims it to 500 characters |
| `screenshot` | text | nullable, for example `shots/<id>.png` |
| `created_at` | timestamptz | default `now()` |

Indexes: `idx_check_results_run_status (run_id, status)` and `idx_check_results_run_module (run_id, module)`.

Entities and migrations are registered by hand in `database/data-source.ts`. A new entity or migration must be added to the `ENTITIES` or `MIGRATIONS` array there.

---

## 7. REST API

- Base URL: `http://localhost:8000/api`
- Every endpoint below needs `Authorization: Bearer <Neon Auth JWT>`.
- Swagger UI: `/api/docs`. OpenAPI JSON: `/api/docs-json`. These two are outside the auth guard and open without a token.
- Unknown body or query properties are rejected with 400 (`whitelist` + `forbidNonWhitelisted`).
- CORS allows `GET`, `POST` and `OPTIONS` only.

### Endpoints

| Method | Path | Purpose | Returns |
|---|---|---|---|
| POST | `/runs` | Start a run | 201 `RunStatus`; 409 if one is active |
| GET | `/runs/current` | Live status of the current or last run | `RunStatus` |
| POST | `/runs/current/auth` | Answer the sign-in or code pause | `RunStatus`; 409 if not waiting for it |
| POST | `/runs/current/modules` | Choose the modules to test | `RunStatus`; 400 unknown module; 409 if not waiting |
| GET | `/runs/:id` | Run summary with totals per module | `RunSummary` |
| GET | `/runs/:id/results` | Filtered, paginated checks | `ResultPage` |
| GET | `/runs/:id/files?path=...` | 5-minute link to a run file | `{ url }`; 404 if not found |
| GET | `/applications` | Every tested site plus totals | `ApplicationsOverview` |
| GET | `/applications/:id` | One site and its runs | `ApplicationDetail` |

Routes with `:id` return 400 if it is not a UUID and 404 if it does not exist. `current/auth` returns 400 if neither accepted shape is sent.

In `RunsController`, the `current` routes are declared before `:id` so they match first.

### Request bodies and queries

```ts
// POST /runs
{ url: string;        // http or https, max 2000 chars; localhost is allowed
  maxPages?: number;  // 1-500, default 25
  maxDepth?: number } // 0-10, default 3

// POST /runs/current/auth: one of the two shapes
{ email: string; password: string }   // max 320 / 512 chars
{ otp: string }                       // 3-12 letters or digits

// POST /runs/current/modules
{ modules: string[] }                 // 1-500 names, each max 200 chars

// GET /runs/:id/results
?status=pass|fail|skip &module=orders &page=1 &limit=50   // limit 1-500

// GET /runs/:id/files: path must be one of
failures.xlsx | summary.html | results.json | shots/<uuid>.png
```

### Response types

```ts
type CheckKind   = 'page' | 'api' | 'button' | 'field' | 'layout' | 'auth';
type Viewport    = '390' | '768' | '1440' | 'n/a';
type CheckStatus = 'pass' | 'fail' | 'skip';
type RunState    = 'idle' | 'running' | 'waiting_for_credentials' | 'waiting_for_otp'
                 | 'waiting_for_modules' | 'finished' | 'failed';

interface CheckResult {
  id: string; module: string; url: string; kind: CheckKind; name: string;
  viewport: Viewport; status: CheckStatus; expected: string; actual: string;
  screenshot?: string;
}

interface ModuleInfo { name: string; pages: number; examples: string[] } // up to 3 examples

interface RunStatus {
  runId: string | null; applicationId: string | null; origin: string | null;
  state: RunState;
  current: string | null;        // for example "field · /settings"
  passed: number; failed: number; skipped: number;
  pagesChecked: number; pagesTotal: number;
  modules: ModuleInfo[] | null;
  authPage: string | null;       // page that asked for sign-in or a code
  error: string | null;
  failures: CheckResult[];       // latest 100, newest last
}

interface RunSummary {
  id: string; applicationId: string; origin: string; startUrl: string; state: RunState;
  maxPages: number; maxDepth: number; selectedModules: string[] | null;
  pagesChecked: number; passed: number; failed: number; skipped: number;
  error: string | null; startedAt: string; finishedAt: string | null;
  modules: { module: string; passed: number; failed: number; skipped: number }[];
}

interface ResultPage { items: CheckResult[]; page: number; limit: number; total: number }

interface LastRun {
  id: string; startedAt: string; state: RunState;
  passed: number; failed: number; skipped: number;
}

interface ApplicationsOverview {
  totals: { applications: number; runs: number; checks: number; openFailures: number };
  items: { id: string; origin: string; runs: number;
           lastRun: LastRun | null; passRate: number | null }[];
}

interface ApplicationDetail {
  id: string; origin: string; runs: number;
  modules: number; pagesChecked: number; failuresNow: number;  // all from the last run
  runHistory: (LastRun & { selectedModules: string[] | null; pagesChecked: number;
                           finishedAt: string | null; error: string | null })[];
}
```

- `passRate` = `passed / (passed + failed)` of the last run, rounded, 0-100. Skips are ignored.
- `openFailures` = failures in each application's last run, added up.
- `RunSummary` totals are counted from `check_results`, so they are correct even mid-run.

### Error format

Every error uses one envelope:

```json
{
  "statusCode": 400,
  "error": "bad_request",
  "message": "Validation failed",
  "requestId": "<uuid, written to the server log for 5xx errors>",
  "path": "/api/runs",
  "timestamp": "<ISO-8601>",
  "errors": { "url": ["url must be an http or https address"] }
}
```

`errors` appears only for validation failures. Codes: `bad_request`, `unauthorized`, `not_found`, `conflict`, `service_unavailable`, `internal_server_error`, and `request_failed` for anything else. All 5xx responses say "An unexpected error occurred". The exception filter never copies the request body into the response or the log, so tested-site credentials are not echoed.

### API authentication

`JwtAuthGuard` is global. `NeonJwtVerifier` checks the signature against the JWKS, allows only the `EdDSA` algorithm, requires the `sub` and `exp` claims, and puts `{ userId, email }` on the request. No service currently uses that user.

---

## 8. Run lifecycle and state machine

`RunsService` owns the run. It holds **one** `ActiveRun` object in memory, which is what `/runs/current` returns.

```
idle ──POST /runs──> running ──login page──> waiting_for_credentials ──┐
                      ^  │ ──code screen──> waiting_for_otp ───────────┤
                      │  │ ──discovery done─> waiting_for_modules ─────┤
                      └──│─────────────── operator answers ────────────┘
                         ├──> finished
                         └──> failed   (error, sign-in failure, 15-minute timeout, restart)
```

- `idle` exists only in the API, when no run has started since the server booted. The database never stores it.
- **Pausing** uses a "waiter": `waitFor()` returns a promise that the matching API call resolves. A timer rejects it after 15 minutes (`OPERATOR_WAIT_MS`).
- **One at a time:** a second `POST /runs` gets 409 while a run is running or waiting.
- **Restart:** on startup, any run still marked active is set to `failed` with "Server stopped during the run".
- **Failed runs still get a report** covering whatever was recorded before the failure. The exception is a run failed by a server restart: its files are never uploaded, so its download buttons return 404.

The crawler does not know about the database. `RunsService` gives it a set of callbacks:

```ts
interface CrawlHooks {
  setCurrent(text: string): void;
  record(check: CheckResultRecord): Promise<void>;
  waitForCredentials(pagePath: string): Promise<{ email: string; password: string }>;
  waitForOtp(pagePath: string): Promise<string>;
  waitForModules(modules: ModuleInfo[]): Promise<string[]>;
  pageChecked(done: number, total: number): Promise<void>;
}
```

`record` updates the live counters, inserts one database row and rewrites `results.json`.

---

## 9. Crawler: discovery, sign-in, modules

### Browser

One shared headless Chromium process. Each run gets a **new browser context**, so cookies never carry over between runs. The default viewport is 1440 x 900. One page (tab) is used for the whole run.

### Safety guard

Outside the sign-in step, a request interceptor aborts **main-frame navigations** that are not GET or that leave the site's origin. Popups are closed and JavaScript dialogs are dismissed.

This guard does not block background requests; see section 14.

### Discovery

Breadth-first from the start URL, up to `maxPages` pages and `maxDepth` levels. Links are followed only if they:

- have the same origin (the `#hash` is removed)
- are not downloads (`download` attribute, or a file extension such as pdf, zip, csv, xlsx, png, mp4, json)
- do not use `mailto:`, `tel:`, `javascript:`, `data:`, `blob:`, `ftp:` or `file:`
- do not have a dangerous name, or a logout/sign-out URL

Dangerous names, used for both links and buttons:

```
/\b(log ?out|sign ?out|delete|remove|pay|purchase|buy|subscribe|confirm payment|submit order)\b|google/i
```

After a redirect, the page where the browser landed is what gets recorded. A page that fails to load is kept, so its page check can report why.

**Waiting:** page loads allow 30 seconds, then up to 5 seconds for the network to go quiet.

### Signing in to the tested site

`AuthStepService.gate()` runs on each page:

| Result | Meaning |
|---|---|
| `clear` | No visible password field; carry on |
| `signed-in` | It just signed in; discovery continues from wherever the site landed |
| `login-page` | A login form seen after already signing in; the page is skipped, not asked about again |

It fills the first email/username-like field and the password field, then clicks the submit button. If there is none, it clicks a button named like "log in", "continue" or "next"; otherwise it presses Enter.

A **code screen** is recognised by any of:

- at least four visible inputs with `maxlength="1"`
- one numeric-style input with a max length of 4-8
- the words "otp", "code" or "verification" on the page plus an input that looks like a code field

Success means both the password field and the code screen are gone. An `auth` check is recorded either way. If sign-in fails, **the whole run fails**. Auth checks never take a screenshot.

Credentials are held only in memory for the call. UniA does not store, log or report them.

### Module naming

A module is the **first path segment after the prefix shared by every discovered page**.

| Discovered pages | Shared prefix | Modules |
|---|---|---|
| `/dashboard`, `/dashboard/users`, `/dashboard/users/7`, `/dashboard/deal-room` | `dashboard` | `dashboard`, `users`, `deal-room` |
| `/`, `/orders`, `/orders/new`, `/settings/profile` | none | `/`, `orders`, `settings` |

The home page is module `/`. A page outside the prefix keeps its own first segment. The operator sees each module with its page count and up to three example paths.

---

## 10. The checks

Per page, in this order: **page → fields → buttons → API calls → layout**. If the page does not load, only the page check is recorded.

Failures get a screenshot, except `auth` checks. If the screenshot itself fails, the check is still recorded without one.

### Page

Fails on a load error, HTTP 400 or higher, no title and no body text, or an uncaught JavaScript error. A page that redirects to the login screen after sign-in is recorded as `skip`.

### Fields

Up to **20** fields are checked out of the first 60 visible controls. Disabled and read-only fields are ignored. Input types covered: email, number, tel, password, text, url, checkbox, radio, plus `textarea` and `select`. Other types (date, file, search and so on) are ignored.

Each value is typed in and the field is blurred. The form is never submitted by this check.

| Field | Must be rejected | Must be accepted | Applies when |
|---|---|---|---|
| Code-style input (numeric, or max length 4-8) | letters | digits | always |
| email | `abc`; also empty if required | `name@example.com` | always |
| number | `abc` | `1` | always |
| tel | `abc` | `0501234567` | always |
| url | `abc` | `https://example.com` | always |
| password | `123` | `12345678` | required, or has a min length |
| text, textarea | empty | `Test` | required |
| select | placeholder option | first real option | required, with an empty-value option |
| checkbox, radio | unchecked | checked | required and not already checked |

The code-style rule is tested first, so a text, tel, number or password input with a max length of 4-8 uses it. When no rule applies, one `skip` is recorded.

A value counts as **invalid** if the browser's own validity is false, `aria-invalid="true"` is set, or a new visible error message appears nearby. It counts as **rejected** if the browser refuses the value or the field changes it. Either one satisfies "must be rejected". The original value is put back afterwards.

### Buttons

Up to **10** buttons are clicked out of the first 40 visible `button` and `[role="button"]` elements.

Recorded as `skip`, not clicked:

- disabled buttons
- buttons with a dangerous name (section 9)
- submit buttons that belong to a form

A click fails if it cannot be performed within 3 seconds or causes an uncaught error. After each click UniA presses Escape, and returns to the page if the click navigated away.

### API calls

Every fetch/XHR response seen while the page loads and while its fields and buttons are tested is recorded, once per method + path + status. 200-399 passes and anything else fails. Calls to other hosts are included, with the host in the name. Calls made during the layout check are not.

### Layout

The page is reloaded at **390, 768 and 1440** px wide. It fails if the page scrolls sideways (more than 1 px over) or the first visible primary button is off-screen horizontally. Map and canvas elements are hidden before measuring, because they often overflow on purpose.

---

## 11. Reports and file storage

Files for each run:

| File | Content |
|---|---|
| `results.json` | Every check; rewritten after each one |
| `summary.html` | Pass/fail/skip totals, by kind and by module |
| `failures.xlsx` | Failed checks only |
| `shots/<checkId>.png` | Failure screenshots |

Workbook columns, in order: `url`, `kind`, `name`, `viewport`, `expected`, `actual`, `screenshot`, `module`.

- **Local:** `<REPORT_DIR>/runs/<runId>/`
- **Object storage:** `unia/runs/<runId>/` in the `S3_BUCKET` bucket

The upload happens once, at the end of the run. The API never streams files. It returns a **signed URL valid for 5 minutes**, and the path must match an allow-list pattern, so nothing else in the bucket can be requested. The workbook downloads as `unia-failures-<first 8 characters of the id>.xlsx`.

---

## 12. Frontend dashboard

### Routes

| Route | Page component | Shows |
|---|---|---|
| `/` | `applications-page.tsx` | Totals and a table of every tested site |
| `/applications/[id]` | `application-page.tsx` | One site, its last-run numbers and run history with file links |
| `/runs/new` | `new-run-page.tsx` | Start form, pauses, live progress. Accepts `?url=` |
| `/runs/[id]` | `run-results-page.tsx` | Totals, downloads, "Run again", results by module |

`AuthGate` in the root layout wraps every route and shows the sign-in / create-account screen until there is a session.

### The live run page

`/runs/new` changes with the run state:

- `idle`: URL, max pages and max depth form
- `waiting_for_credentials`: email and password form
- `waiting_for_otp`: code form
- `waiting_for_modules`: checkbox list of modules, all selected at first
- `running`: "page X of Y", the current step, counters and failures as they appear
- `finished` / `failed`: redirect to `/runs/<id>`, but only in the tab that started the run

### Data fetching

| Hook | Call | Refresh |
|---|---|---|
| `useRunStatus` | `GET /runs/current` | every 1 s while active |
| `useRun` | `GET /runs/:id` | every 2 s while active |
| `useRunResults` | `GET /runs/:id/results` with `limit=500` | none |
| `useApplications`, `useApplication` | `GET /applications`, `GET /applications/:id` | none |
| `useStartRun`, `useSubmitAuth`, `useSelectModules` | the POST routes | write the response into the live-status cache |
| `useRunFile` | `GET /runs/:id/files` | opens the signed link |

React Query defaults: 5 s stale time, 1 query retry, no mutation retry, no refetch on window focus. Query keys live in one `keys.ts` per module.

### HTTP client and errors

One axios instance with a 20-second timeout. A request interceptor adds the Neon Auth JWT from `session.token`. A response interceptor turns every failure into `ApiRequestError { status, message, fieldErrors }`. Components show `getErrorMessage(error)`.

### Styling

- Tailwind 4 with colour tokens defined in `src/app/globals.css`: `page`, `surface`, `muted`, `ink`, `ink-2`, `ink-3`, `line`, `line-strong`, `accent`, `success`, `danger`, `warning` and their variants.
- Dark mode follows the operating system through `prefers-color-scheme`. There is no toggle.
- Shared class strings (`card`, `input`, `button`, `primaryButton`, `fieldLabel`, `hint`) are in `src/lib/ui.ts`.
- Content width is limited to 1040 px.

---

## 13. Conventions

**Both projects**

- TypeScript strict, imports through `@/` mapped to `src/`.
- Code is grouped by feature under `modules/`.
- Short comments that explain why. A known shortcut is marked `// shortcut: <limit>, <when to upgrade>`.
- No TypeScript enums. The backend uses `as const` objects or arrays with a derived type; the frontend uses string-literal unions.

**Backend**

- Module layout: `controllers/`, `services/`, `dto/`, `entities/`, `constants/`.
- Every request body and query is a class-validator DTO. Responses are documented with Swagger decorators.
- Only `BrowserService` launches the browser; only `StorageService` talks to S3.
- Never set `synchronize: true`. Write a migration and register it in `data-source.ts`.
- Crawler rules stay generic. Never add a site-specific name, route or message to `rules.ts`.
- Never log, store or return credentials for the tested site.

**Frontend**

- Files in `app/` stay thin and render a page from `modules/<feature>/pages`.
- One hook per API call, in `modules/<feature>/hooks`.
- `modules/*/types` mirrors the backend DTOs **by hand**. Change both sides together.

**Automated checks**

There is no unit or end-to-end test suite. The checks are `npm run lint`, `npm run check:rules`, `npm run check:report` and the TypeScript compiler.

---

## 14. Known limitations and risks

Found by reading the code. None of these are fixed.

### Security and access

1. **No data ownership.** Runs are not linked to a user. Every signed-in user can see every application and run, and can answer the current run's pauses. The dashboard also offers account creation, so access depends on how sign-up is configured in Neon Auth.
2. **JWT issuer and audience are not checked.** Marked as a shortcut in the code.
3. **The server opens any http(s) URL it is given**, including localhost and internal addresses. That is useful for local testing but is a server-side request forgery risk if the API is hosted publicly.
4. **Testing can change data on the tested site.** The guard blocks non-GET page navigations, not background requests. A button outside the blocked names, such as "Archive" or "Save", can still send a POST through fetch/XHR and is clicked. Field checks type, select and tick real controls, so a form that autosaves can store test values. Prefer test environments and test accounts.

5. **API docs are public by default.** `SWAGGER_ENABLED` defaults to `true` and the docs need no token.

### Behaviour

6. **One run at a time for the whole server.** Live state is in memory, so several API instances would not share it.
7. **No way to cancel a run.** There is no endpoint or button for it.
8. **Results lag at the end of a run.** The live state becomes `finished` or `failed` before the upload and the final database update. File links can fail briefly, and a run that just failed can show no reason until the page is reloaded.
9. **Upload failures are quiet.** They are only logged; the run still shows as finished. Any storage error then appears as "File not found".
10. **A malformed percent-escape in a path** (such as `/100%`) makes module naming throw, which fails the run.
11. **The module of an `auth` check can differ** from other rows, because it is recorded during discovery before the shared prefix is known.

### Scale and configuration

12. The application page counts at most 100 runs, because its query has `LIMIT 100`. The overview counts all of them.
13. The results page loads at most 500 failures per module, with no paging in the UI.
14. `results.json` is rewritten in full after every check, which slows down on large runs.
15. Local run folders are never deleted.
16. The frontend's API URL is hardcoded to localhost, so deployment needs a code change.
17. There is no deployment configuration or CI in the project, and the project folder is not a git repository.

Some code comments mention a "spec" for the field rules and report columns. That document is not in the repository.

---

## 15. Glossary

| Term | Meaning |
|---|---|
| Application | A tested website, identified by its origin |
| Run | One test session against an application |
| Module | A group of pages that share a path segment |
| Check | One recorded test with an expected and an actual value |
| Operator | The person using the UniA dashboard |
| Gate | The step that detects and handles a login page |
| Waiter | The in-memory promise that holds a paused run |
| OTP | One-time code sent by the tested site |
| JWKS | The public key set used to verify JWTs |
