# Workspace Rebuild Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. The user approved direct execution in-session.

**Goal:** Turn the single-user crawler into a safe, multi-tenant testing workspace, per `docs/blueprint.md`, without the landing page.

**Architecture:** The API validates, authorizes and writes `queued` runs to Postgres. A separate worker process claims them with `FOR UPDATE SKIP LOCKED`, drives Playwright through a filtering proxy, and writes progress back to the run row. The dashboard is Next.js with shadcn components and Framer Motion (`motion` package).

**Tech Stack:** NestJS 12, TypeORM, Postgres, Playwright, Next.js 16, Tailwind 4, shadcn, motion, axe-core, node:test.

**Spec:** `docs/blueprint.md`

## Global Constraints
- Schema changes through reviewed migrations only; existing rows are never deleted.
- Every resource query goes through organization membership. Foreign ids return 404.
- Never log, return or store plaintext tested-site credentials.
- No site-specific crawler rules. No fabricated data in the UI. No landing page.
- Safe inspection is the default. Production environments can never use interactive checks.
- Real `.env` database is never touched by development or tests.

## Decisions
- `applications` becomes `projects`; `origin` moves to `environments.base_url`.
- Existing projects move to an "Imported" organization with no members: nothing lost, nothing exposed.
- Queue is Postgres, not Redis. A worker that stops heartbeating for 60 s has its run failed, not retried, because checks can have side effects.
- Paused runs receive credentials through `run_inputs`, AES-256-GCM encrypted with `SECRETS_KEY`, deleted on read.
- SSRF is enforced at connect time by a proxy that resolves DNS itself and dials the vetted IP, so redirects, subresources and DNS rebinding are covered.
- Invitations are single-use links. Emails are not matched, because sign-up emails may be unverified.
- Schedules are daily or weekly at a time in a time zone.
- CI uses `POST /api/v1/ci/runs` with an organization API key (stored hashed).

- No Playwright traces: they record typed passwords, cookies and auth headers.
- The server never loads `.env` by itself (`ignoreEnvFile`); npm scripts pass it explicitly. Tests use their own values.
- Every worker write requires a matching `worker_id` and an active state.
- `npm run claim -- <user-id>` gives the Imported organization an owner.
- Private targets and Swagger are opt-in flags, both off by default.

## Run states
`queued → running ⇄ waiting_for_credentials | waiting_for_otp | waiting_for_modules → finalizing → finished`; any active state → `cancelling → cancelled`, or `failed`. Report upload failure sets `runs.warning`.

## Tasks
1. **Access:** optional JWT issuer/audience, Swagger off in production, organizations, members, `AccessService`. Tests: outsider gets 404 on every resource; viewer gets 403 on writes.
2. **Safe targets:** `isPublicAddress(ip)`, `resolveTarget(host)`, `EgressProxy`. Tests: loopback, private, link-local, metadata, IPv4-mapped IPv6 refused; proxy refuses CONNECT to 127.0.0.1.
3. **Queue and worker:** claim, heartbeat, stale recovery, cancel, encrypted inputs, finalizing. Tests: two claims never take one run; cancel while queued and while waiting.
4. **Workspace APIs:** projects, environments, pages, suites, cases, schedules, API keys, audit, overview, comparison.
5. **Engine:** safe mode, accessibility (axe), saved test steps, console and request evidence. Chromium only.
6. **Dashboard:** shadcn base, theme, shell, then onboarding, overview, projects, map, suites, runs, live run, results, failure detail, schedules, settings.
7. **Verification:** node:test suite, a fixture site crawled end to end, the dashboard driven in a browser.

## Review Focus
- Two people answering the same pause: the second gets 409, not a silent overwrite.
- Malformed path such as `/100%`: the run continues.
- A schedule crossing a daylight-saving change fires once, at local time.
- Worker killed mid-run: the run ends as failed with a reason.
- Private hostname that resolves publicly first and privately later: refused at connect.

## Not in this plan
AI features (need a provider, key and data policy), billing, SSO, OpenAPI/Postman import, Jira/Slack, visual baselines, video, traces, Firefox/WebKit, domain-ownership verification, artifact retention, data residency.
