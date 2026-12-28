# UniA --- Product Strategy, Requirements & Experience Blueprint

> **Document type:** Product Requirements Document (PRD) + Product
> Strategy + UX/UI Specification + Technical Evolution Roadmap\
> **Version:** 1.0\
> **Date:** 28 December 2026\
> **Status:** Proposed product direction\
> **Audience:** Product, design, frontend, backend, QA, security and
> engineering
>
> **Source-of-truth rule:** The existing UniA project document describes
> the current implementation. This blueprint distinguishes existing
> capabilities from proposed capabilities. A proposal must never be
> presented in the UI, marketing site or documentation as an implemented
> feature until it has shipped and passed acceptance criteria.

------------------------------------------------------------------------

# 0. Executive direction

## Product definition

**UniA is an intelligent web application quality platform that
discovers, tests, monitors and explains the quality of web
applications.**

A user connects an authorized web application, and UniA helps them
understand its structure, select meaningful coverage, execute automated
checks, investigate failures and track quality over time --- without
requiring them to build a complete automation framework first.

## Product promise

**From URL to actionable quality insights.**

The first experience should be simple: enter a URL, verify ownership or
authorization, discover the application, choose a safe test scope, run
checks and receive evidence-backed results.

## Strategic positioning

UniA should not be marketed as only: - A website uptime checker. - A
broken-link checker. - A generic vulnerability scanner. - A Playwright
dashboard. - An AI chatbot that claims to test an application. - A
replacement for every mobile, desktop and API testing framework.

It should be positioned as a **web application testing and quality
automation platform**.

## Product principles

1.  **Evidence before claims:** Every result should link to the action,
    assertion, browser evidence and environment that produced it.
2.  **Safe by default:** Never perform destructive or business-critical
    actions without explicit authorization and configuration.
3.  **Human control:** Users approve scope, credentials, generated tests
    and potentially mutating actions.
4.  **Useful without AI:** Core discovery, deterministic checks and
    reports must work when AI is unavailable.
5.  **Explain uncertainty:** Distinguish a product defect from an
    infrastructure error, blocked request, flaky test or inconclusive
    result.
6.  **Progressive complexity:** Beginners can start with a URL; QA
    engineers can configure advanced scenarios.
7.  **Reusable quality assets:** Discoveries should become projects,
    test cases, suites, schedules and historical coverage --- not
    disposable one-off scans.
8.  **Honest universality:** Initial scope is web applications. Native
    mobile and desktop are future product lines, not current promises.

## Primary product outcome

A user should be able to answer: - What parts of my application did UniA
discover? - What exactly did it test? - What did it not test? - Which
failures are real and reproducible? - What changed since the previous
run? - Is this environment safe to test? - Is the application ready for
the next release?

------------------------------------------------------------------------

# 1. Existing product baseline

The following is extracted from the supplied UniA technical document. It
is not a claim that all features are production-ready.

## 1.1 Current implementation

  Area                      Existing implementation
  ------------------------- ---------------------------------------------
  Backend                   NestJS 12, TypeScript, Express
  Frontend                  Next.js 16 App Router, React 19, TypeScript
  Browser automation        Playwright 1.64, headless Chromium
  Database                  PostgreSQL, TypeORM, Neon/local PostgreSQL
  Object storage            S3-compatible Neon storage
  Operator authentication   Neon Auth JWT verification
  Validation                class-validator and class-transformer
  Reports                   HTML, JSON, Excel, failure screenshots
  Frontend data             TanStack Query and Axios
  Styling                   Tailwind CSS 4, custom CSS tokens

## 1.2 Existing user journey

1.  Operator signs into the UniA dashboard.
2.  Operator submits a website URL and crawl limits.
3.  Backend creates or finds an application and starts a run.
4.  Crawler discovers same-origin pages breadth-first.
5.  If a login form is detected, the run pauses for credentials.
6.  If a code screen is detected, the run pauses for an OTP.
7.  Discovered pages are grouped into modules.
8.  Operator chooses modules to test.
9.  UniA runs page, field, button, API and layout checks.
10. Results are saved and report files are generated.
11. Dashboard shows results and download links.

## 1.3 Existing checks

  Check    Current meaning
  -------- ---------------------------------------------------------
  Page     Page loads, has content and no uncaught JS error
  Field    Selected fields reject invalid and accept valid values
  Button   Selected buttons can be clicked without uncaught errors
  API      Observed fetch/XHR responses return 200--399
  Layout   Page fits 390, 768 and 1440 px widths
  Auth     Sign-in flow completed or failed

## 1.4 Existing dashboard routes

-   `/` --- applications overview
-   `/applications/[id]` --- application detail and run history
-   `/runs/new` --- new run, authentication pauses, module selection and
    progress
-   `/runs/[id]` --- run results

## 1.5 Current limitations that affect product readiness

These are documented limitations and should be treated as real
engineering work, not hidden behind a new design.

### Security and tenancy

-   Runs are not owned by users; signed-in users can see other users'
    applications and runs.
-   JWT issuer and audience are not checked.
-   Publicly hosted API can be asked to visit arbitrary HTTP(S)
    destinations, including localhost and internal addresses.
-   Background fetch/XHR requests are not comprehensively blocked.
-   Button clicks and field manipulation can change data on the target
    site.
-   Swagger is enabled by default and public.

### Execution and reliability

-   One active run for the entire server.
-   Live run state is held in process memory.
-   No cancellation endpoint or UI.
-   Restarted runs fail and may not have uploaded artifacts.
-   Storage upload failures can be quiet.
-   Completion state can be visible before report upload and final
    persistence complete.
-   No automated unit or end-to-end suite for UniA itself.

### Product gaps

-   No reusable test-case repository.
-   No editable test scenarios or assertions.
-   No environment management.
-   No schedules or CI/CD triggers.
-   No team roles or project permissions.
-   No issue tracker integration.
-   No cross-browser execution.
-   No visual regression baseline workflow.
-   No accessibility test module.
-   No performance testing module.
-   No product onboarding or public marketing website documented.
-   API base URL is hardcoded in the frontend.
-   No deployment or CI configuration is documented.

**Do not build a polished marketing promise on top of these gaps.
Resolve the critical security and reliability issues before inviting
untrusted public users.**

------------------------------------------------------------------------

# 2. Market and competitive research

This section uses public product documentation as a directional
benchmark. It is not a claim that every competitor feature is suitable
for UniA.

## 2.1 Reference products and lessons

### Playwright

Study: - User-visible locators and resilient interactions. - Isolated
browser contexts. - Authentication-state handling. - Cross-browser
projects. - Retries, parallelism and sharding. - Screenshots, videos and
trace viewer. - Network interception and debugging.

Product lesson: UniA should use Playwright as a reliable execution
foundation, not reinvent browser automation primitives. It should expose
useful capabilities through a friendlier product workflow.

Reference: https://playwright.dev/docs/best-practices\
Reference: https://playwright.dev/docs/auth\
Reference: https://playwright.dev/docs/trace-viewer

### mabl

Study: - Natural-language test authoring. - Visual assertions. - Test
maintenance and element recovery. - Failure analysis. - Reusable flows
and data-driven tests. - CI/CD execution and test coverage.

Product lesson: AI should assist the complete test lifecycle, but
generated tests must be reviewable, replayable and evidence-backed.

Reference: https://www.mabl.com/web-application-testing\
Reference: https://www.mabl.com/ai-test-automation\
Reference: https://www.mabl.com/product/test-reliability

### BrowserStack

Study: - Browser and operating-system coverage. - Cloud execution
model. - Device/browser matrix selection. - Session-level debugging and
artifacts.

Product lesson: Cross-browser execution is valuable, but it should
follow a stable single-browser execution foundation.

### TestRail

Study: - Test repositories and suites. - Test plans and runs. -
Assignments and ownership. - Historical execution. - Traceability and
reporting. - Roles, permissions and governance.

Product lesson: A serious QA product needs persistent test assets and
history, not just scan results.

Reference: https://www.testrail.com/platform/

## 2.2 Competitive gap UniA can target

Many teams face a gap between: - Developer-first tools that require code
and maintenance. - No-code tools that may be expensive or restrictive. -
One-off scanners that produce findings but do not create reusable
quality workflows. - Test management products that organize results but
do not discover and execute a website automatically.

UniA can target the space between **automatic discovery, approachable
test authoring, deterministic browser execution and clear evidence**.

## 2.3 Differentiation hypothesis

1.  URL-first onboarding.
2.  Automatic application map.
3.  Beginner-friendly test recommendations.
4.  Reviewable natural-language-to-test generation.
5.  Reusable test suites and environments.
6.  Safe execution policies.
7.  Unified run history and evidence.
8.  Clear distinction between product defects and test/infrastructure
    problems.

Validate this hypothesis with interviews and usability testing. Do not
assume the positioning is proven by competitor research alone.

------------------------------------------------------------------------

# 3. Target users and jobs to be done

## 3.1 Primary personas

### Persona A --- Independent developer

**Goal:** Check whether a website works before sharing or deploying it.

Needs: - Quick setup. - No complex test framework. - Clear results. -
Affordable entry plan. - Simple re-run.

### Persona B --- QA engineer / tester

**Goal:** Build repeatable coverage and investigate regressions.

Needs: - Test suites and reusable cases. - Custom assertions. -
Environment configuration. - Browser matrix. - Evidence, traces and
history. - Flaky-test identification. - Export and issue tracking.

### Persona C --- Engineering lead

**Goal:** Understand release quality and prevent regressions.

Needs: - Project overview. - Run trends. - Critical failure
visibility. - CI/CD integration. - Team ownership. - Release gates and
audit history.

### Persona D --- Agency / QA service provider

**Goal:** Test multiple client applications and share professional
reports.

Needs: - Multiple projects. - Client separation. - Read-only report
sharing. - Branding and exports. - Team access and permissions.

## 3.2 Jobs to be done

-   When I add a website, help me understand its structure without
    manually mapping every route.
-   When I select a module, show what UniA plans to do before it does
    anything.
-   When a check fails, show the exact evidence and likely reason.
-   When I change my application, let me rerun the same tests and
    compare results.
-   When I have a release, help me know whether critical journeys
    passed.
-   When I work with a team, keep projects, credentials, runs and
    reports separated by permissions.

## 3.3 Initial ICP

Start with: - Small software teams. - SaaS startups. - Agencies building
web applications. - QA engineers working on web products. - Developers
who want quick baseline testing.

Avoid selling enterprise compliance, native mobile coverage or fully
autonomous production testing before those capabilities exist.

------------------------------------------------------------------------

# 4. Product information architecture

## 4.1 Core hierarchy

``` text
Organization
  ├── Members
  ├── Roles and permissions
  ├── Billing and usage
  └── Projects
       ├── Environments
       │    ├── Base URL
       │    ├── Variables
       │    └── Secret references
       ├── Application map
       │    ├── Pages
       │    ├── Modules
       │    └── Discovered elements
       ├── Test repository
       │    ├── Test suites
       │    ├── Test cases
       │    └── Reusable flows
       ├── Test runs
       │    ├── Execution attempts
       │    ├── Check results
       │    └── Artifacts
       ├── Schedules
       ├── Integrations
       └── Reports and analytics
```

## 4.2 Recommended primary navigation

-   Overview
-   Projects
-   Test Suites
-   Test Runs
-   Schedules
-   Reports
-   Integrations

Workspace-level settings: - Members - Roles - Usage and billing -
Security - API keys - Audit log

Project-level navigation: - Overview - Application Map - Test Cases -
Test Suites - Runs - Environments - Settings

## 4.3 Naming decisions

Use consistent domain language: - **Project:** A website/application
being tested. - **Environment:** A deployment of that project, such as
staging or production. - **Application Map:** Discovered routes and
modules. - **Test Case:** One reusable test definition. - **Test
Suite:** A collection of related test cases. - **Test Run:** One
execution of selected tests. - **Check:** An individual assertion or
validation within a test. - **Artifact:** Screenshot, trace, video, log
or report. - **Finding:** An issue or notable observation backed by
evidence.

Avoid using "application", "website", "project" and "run"
interchangeably in the UI.

------------------------------------------------------------------------

# 5. Feature catalogue

Priorities: - **P0:** Required for safe, credible MVP. - **P1:**
High-value product capability after MVP. - **P2:** Expansion
capability. - **Later:** Do not promise in the first release.

## 5.1 Organization and account management

  -----------------------------------------------------------------------
  Feature                 Priority                Requirements
  ----------------------- ----------------------- -----------------------
  Sign up / sign in       P0                      Secure operator
                                                  authentication

  Organization creation   P0                      Personal workspace
                                                  initially; team-ready
                                                  model

  Project ownership       P0                      Every project belongs
                                                  to an organization

  Member invitations      P1                      Invite by email

  Roles                   P1                      Owner, Admin, Editor,
                                                  Viewer

  Audit log               P1                      Record important user
                                                  and security actions

  SSO / SCIM              Later                   Enterprise identity
                                                  management
  -----------------------------------------------------------------------

Acceptance: - A user can only access organizations they belong to. -
Every project, environment, run and artifact is authorized through
organization/project membership. - API requests never trust a user ID
supplied by the client as proof of ownership.

## 5.2 Project creation and onboarding

**P0** - Create project with name and URL. - Validate HTTP/HTTPS URL. -
Confirm user authorization to test the target. - Choose environment
type: staging, development or production. - Show safe testing
defaults. - Configure page limit and crawl depth. - Start discovery. -
Show discovery progress and errors. - Resume an interrupted onboarding
flow.

**P1** - Add multiple environments. - Add environment variables and
encrypted secrets. - Add project tags and ownership. - Import
sitemap.xml. - Import URL lists. - Exclude/include route patterns. -
Re-discover changed application routes.

Acceptance: - Invalid, unsupported or unsafe targets are rejected before
browser execution. - The user sees the target hostname and scope before
a run starts. - The user can pause or cancel discovery.

## 5.3 Application discovery and mapping

**P0** - Same-origin crawling. - Page title and URL collection. -
Canonical URL normalization. - Duplicate route detection. - Page load
errors. - Navigation depth. - Module grouping. - Discovered route
list. - Include/exclude page selection.

**P1** - Sitemap ingestion. - SPA route discovery. - Query-parameter
handling policy. - Authenticated discovery. - Page-type
classification. - Form and interactive-element inventory. - Route change
detection between discoveries. - Discovery coverage indicator.

**P2** - Visual application map. - User journey graph. - AI-assisted
page descriptions. - Suggested critical journeys.

Important: Module grouping should be editable. Automatically grouping
routes by first path segment is a useful starting heuristic, not a
reliable universal information architecture.

## 5.4 Authentication and session management

**P0** - Secure credential entry. - Manual OTP/MFA handoff. - No
credential logging. - Clear authentication failure reasons. - Session
expiry handling. - Isolated browser context per run.

**P1** - Saved encrypted authentication profiles. - Multiple test
accounts. - Reusable storage state. - OAuth test flow support where
permitted. - Session setup steps. - Environment-specific credentials.

**P2** - SSO test integrations. - Email inbox test integrations. -
Test-user provisioning integrations.

Security requirements: - Never store plaintext passwords. - Encrypt
secrets using a managed key/envelope-encryption design. - Mask secret
values in UI and logs. - Restrict secret access to authorized execution
workers. - Do not expose cookies, bearer tokens or storage-state files
in reports. - Expire temporary credentials and artifacts according to
retention policy. - Warn users that browser storage state can
impersonate a user.

Do not promise automatic MFA bypass. The supported model is a secure,
authorized handoff or a documented test integration.

## 5.5 Test engine

### A. Page and navigation testing --- P0

-   Page load.
-   HTTP status.
-   Title and content presence.
-   JavaScript exceptions.
-   Console errors with configurable severity.
-   Broken internal navigation.
-   Redirect behavior.
-   Empty or failed page detection.

### B. Form and field testing --- P0

-   Required-field validation.
-   Email format.
-   Numeric input validation.
-   URL format.
-   Min/max length.
-   Select options.
-   Checkbox and radio behavior.
-   Error-message visibility.
-   Accessible labels and field association.

Important: Do not indiscriminately type test values into real production
forms. Use read-only inspection by default; run interactive validation
only in a confirmed safe environment or when the user explicitly
approves a safe test policy.

### C. Button and interaction testing --- P0, guarded

-   Visibility.
-   Enabled/disabled state.
-   Clickability.
-   Navigation outcome.
-   Dialog behavior.
-   Client-side errors.
-   Action classification.

Do not click: - Delete, remove, archive, purchase, pay, subscribe,
logout, submit-order or other high-impact actions by default. - Unknown
buttons in production when their effect cannot be determined. - Any
action that can create, update or delete business data without explicit
permission.

### D. API observation --- P0

-   Request method and URL.
-   Response status.
-   Timing.
-   Failed requests.
-   Host classification.
-   Request/response metadata with secrets redacted.
-   Deduplication.
-   Correlation to the page/action that caused the request.

Do not claim this is full API contract testing. Observed browser traffic
is not equivalent to validating every API endpoint, schema or business
rule.

### E. Responsive layout --- P0

-   Desktop viewport.
-   Tablet viewport.
-   Mobile viewport.
-   Horizontal overflow.
-   Primary action visibility.
-   Element clipping.
-   Screenshot evidence.

Allow custom viewport presets later.

### F. Accessibility --- P1

-   Automated WCAG-oriented checks.
-   Missing accessible names.
-   Form labels.
-   Contrast checks where reliably measurable.
-   Heading structure.
-   Landmark checks.
-   Keyboard focus visibility.
-   Image alternative text.
-   Automated findings with element-level evidence.

Position this as automated accessibility testing, not a guarantee of
WCAG conformance. Manual evaluation is still needed for many success
criteria.

Reference: https://www.w3.org/WAI/standards-guidelines/wcag/

### G. Visual regression --- P1

-   Baseline screenshots.
-   New screenshot capture.
-   Pixel/region difference.
-   Ignore regions.
-   Dynamic-content masking.
-   Review and approve new baseline.
-   Compare by viewport and browser.

### H. API testing --- P1

-   Add endpoint manually.
-   Import OpenAPI.
-   Import Postman collection.
-   Configure method, headers, body and assertions.
-   Validate status, schema and response values.
-   Chain API requests.
-   Environment variable substitution.
-   Secret redaction.

### I. Performance checks --- P2

-   Navigation timing.
-   Core Web Vitals where measurable.
-   Resource size.
-   Slow request detection.
-   Page performance trend.
-   Configurable thresholds.

Do not market a lightweight browser timing check as a full
load/stress-testing engine.

### J. Cross-browser --- P1/P2

-   Chromium first.
-   Firefox and WebKit after stable execution.
-   Browser/viewport matrix.
-   Browser-specific failures.
-   Browser version metadata.

### K. Custom test authoring --- P1

-   Manual test steps.
-   Assertions.
-   Variables.
-   Reusable steps.
-   Conditional steps.
-   Data-driven inputs.
-   Test case tags.
-   Priority and ownership.
-   Expected result.
-   Enable/disable test.

### L. AI-assisted testing --- P1/P2

-   Convert a plain-language test intent into a draft test.
-   Explain discovered pages.
-   Recommend useful tests.
-   Summarize failures.
-   Suggest likely root cause.
-   Propose a test update when UI changes.
-   Generate release summaries.

AI guardrails: - Generated tests are drafts until reviewed. - AI must
not independently approve its own generated test. - Every AI finding
links to deterministic evidence. - No fabricated pass/fail result. - No
autonomous destructive action. - Redact secrets and sensitive content
before sending data to an AI provider. - Provide a non-AI fallback for
essential workflows.

## 5.6 Test repository and test management

**P0** - Test case records. - Test suite records. - Test case status. -
Test priority. - Test run association. - Historical results.

**P1** - Folder hierarchy. - Tags. - Reusable flows. - Assignments. -
Test case version history. - Duplicate detection. - Bulk actions. -
Import/export.

Test case fields: - Name. - Description. - Preconditions. - Steps. -
Expected result. - Priority. - Tags. - Environment compatibility. -
Owner. - Created/updated timestamps. - Version.

## 5.7 Execution management

**P0** - Queue-based run creation. - Run status. - Progress events. -
Cancellation. - Timeout. - Retry policy. - Per-test result
persistence. - Artifact upload status. - Failure reason. - Execution
environment metadata.

**P1** - Parallel execution. - Browser matrix. - Scheduled runs. - Run
comparison. - Retry failed tests. - Rerun selected tests. - CI-triggered
execution. - Concurrency limits by plan.

Recommended lifecycle:

``` text
queued
  -> validating
  -> discovering (when required)
  -> awaiting_approval (when required)
  -> preparing
  -> running
  -> finalizing
  -> uploading_artifacts
  -> completed

Any active state
  -> cancelling
  -> cancelled

Any active state
  -> failed
```

A run should become `completed` only after results and required
artifacts have been persisted successfully. Partial artifact failure
should be visible as a warning or partial-completion state, not silently
hidden.

## 5.8 Results, findings and reporting

**P0** - Pass/fail/skip. - Not-run status where relevant. - Result
filters. - Module/page grouping. - Failure screenshots. - Actual vs
expected. - Run summary. - JSON/HTML/XLSX exports. - Artifact download
authorization.

**P1** - Trace viewer. - Video on failure/retry. - Console/network
timeline. - Run comparison. - Historical trends. - Defect grouping. -
Flaky test detection. - Shareable read-only reports. - Issue tracker
linking.

Each result should show: 1. Test name and ID. 2. Environment. 3. Browser
and viewport. 4. Expected behavior. 5. Actual behavior. 6. Status and
classification. 7. Timestamp and duration. 8. Screenshot or trace. 9.
Relevant console/network evidence. 10. Retry history. 11.
Confidence/limitations where applicable.

Recommended failure classifications: - Application defect. - Test
definition issue. - Environment/configuration issue. -
Network/infrastructure issue. - Authentication issue. - Timeout. -
Flaky/inconsistent. - Inconclusive.

Do not collapse all failures into "bug".

## 5.9 Schedules and automation

**P1** - Daily/weekly schedule. - Time zone. - Selected suite. -
Selected environment. - Notifications. - Failure-only notifications. -
Pause/resume schedule. - Schedule history.

**P1** - GitHub Actions integration. - GitLab CI integration. - Generic
webhook trigger. - API-triggered runs. - Build/commit metadata. - Status
result returned to pipeline.

**P2** - Jira issue creation. - Slack/Teams notifications. - More CI
providers. - Release gates and policy rules.

## 5.10 Analytics

-   Total projects.
-   Total runs.
-   Pass rate.
-   Failure rate.
-   Test coverage.
-   Open findings.
-   Average execution duration.
-   Flaky rate.
-   Most failure-prone modules.
-   Quality trend by environment.
-   Quality comparison between releases.

Metrics must define their denominator and time range. A pass rate should
not count skipped or not-run tests as passed.

## 5.11 Integrations

Initial integration priorities: 1. GitHub Actions. 2. GitLab CI. 3.
Generic REST API and webhooks. 4. Slack notifications. 5. Jira issue
tracking. 6. OpenAPI and Postman imports.

Do not build ten integrations before the run lifecycle and test
repository are reliable.

------------------------------------------------------------------------

# 6. Safe execution and security requirements

This is a release blocker, not an optional enterprise feature.

## 6.1 Authorization and target verification

Before testing: - Require the user to confirm they own or are authorized
to test the target. - Support domain verification for public SaaS
usage. - Provide an explicit scope definition. - Prevent unauthorized
cross-domain crawling. - Keep an audit record of who authorized a target
and when.

For production environments, use a stricter default policy.

## 6.2 SSRF and network isolation

The current backend accepts arbitrary HTTP(S) targets. This is unsafe
for a public service.

Required controls: - Reject loopback, private, link-local, multicast and
reserved IP ranges by default. - Resolve DNS and validate every resolved
address. - Protect against DNS rebinding and time-of-check/time-of-use
gaps. - Revalidate redirects. - Restrict outbound network access at the
worker/container level. - Block cloud metadata endpoints. - Apply egress
allowlists where possible. - Do not rely on URL string checks alone. -
Keep local development testing behind an explicit development-only
policy.

Reference:
https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html

## 6.3 Safe interaction policy

Default mode: **Safe inspection**.

Allowed by default: - Navigate to authorized pages. - Read rendered
content. - Inspect DOM and accessibility metadata. - Observe network
responses. - Capture screenshots. - Check layout and page load.

Requires explicit approval and an appropriate test environment: - Typing
into fields that may autosave. - Clicking controls with unknown side
effects. - Submitting forms. - Creating/updating records. - Sending
emails or messages. - Uploading files. - Making purchases or payments. -
Deleting or archiving records.

Never automate financial transactions, payment submission or
irreversible actions as part of generic discovery.

## 6.4 Tenant isolation

-   Every domain entity must have organization ownership.
-   Every query must enforce organization/project authorization.
-   Artifacts must be private by default.
-   Signed links must be short-lived and scoped to a single authorized
    artifact.
-   Workers must receive only the secrets required for that run.
-   Cross-tenant identifiers must not reveal data.
-   Add authorization tests for every resource type.

## 6.5 Authentication hardening

-   Validate JWT signature, issuer, audience, expiry and required
    claims.
-   Rotate signing/configuration keys as appropriate.
-   Use least-privilege service credentials.
-   Rate-limit login, run creation and sensitive operations.
-   Protect against brute-force and abuse.

## 6.6 Auditability and SOC 2 readiness

Do not claim "SOC 2 certified" or "SOC 2 compliant" without an
independent audit and appropriate evidence.

Build toward audit readiness through: - Access control and least
privilege. - Change management. - Audit logs. - Incident response
process. - Vulnerability management. - Backup and recovery procedures. -
Vendor/subprocessor inventory. - Data retention and deletion policy. -
Encryption in transit and at rest. - Security monitoring. - Employee
access review. - Documented operational controls.

SOC 2 is an attestation process, not a feature toggle. Treat it as a
future business/compliance program.

------------------------------------------------------------------------

# 7. Product UX and UI design direction

## 7.1 Design goals

UniA should feel: - Professional and trustworthy. - Technical without
being intimidating. - Calm and focused. - Evidence-oriented. - Fast to
scan. - Consistent across dense data tables and simple onboarding.

Avoid: - Excessive gradients. - Huge empty dashboard cards. - Decorative
charts without decisions behind them. - Too many status colors. -
Overloaded navigation. - Tiny text in result tables. - Modal dialogs for
every action. - Unclear labels such as "AI magic" or "smart scan".

## 7.2 Visual direction

Recommended direction: **Modern engineering workspace**.

-   Neutral dark or light surfaces with a strong accessible contrast
    system.
-   One primary brand accent.
-   Green only for pass/success.
-   Red only for fail/critical.
-   Amber for warning/inconclusive.
-   Gray for skipped/not run.
-   Monospaced type only for technical identifiers, paths and logs.
-   Clear typographic hierarchy.
-   Compact but breathable data density.
-   Consistent 8-point spacing rhythm.
-   Subtle borders and restrained shadows.
-   Responsive layouts.

Provide both light and dark themes. Do not make color the only way to
communicate a result.

## 7.3 Design tokens

Define tokens rather than scattering raw colors.

``` css
:root {
  --background: ...;
  --surface: ...;
  --surface-raised: ...;
  --surface-muted: ...;
  --text-primary: ...;
  --text-secondary: ...;
  --text-muted: ...;
  --border: ...;
  --border-strong: ...;
  --accent: ...;
  --success: ...;
  --warning: ...;
  --danger: ...;
  --info: ...;
  --radius-sm: ...;
  --radius-md: ...;
  --radius-lg: ...;
  --shadow-card: ...;
}
```

The exact values should be selected and tested in a design system, not
guessed independently by every page.

## 7.4 Global application shell

Desktop: - Left sidebar: 240--260 px. - Main content: fluid. - Top bar:
project switcher, environment switcher, search, notifications,
profile. - Main content max width: use available space for tables and
reports; avoid a universal 1040 px cap for dense QA workflows. - Sidebar
collapses to icon rail. - Mobile navigation uses a drawer.

Sidebar: - UniA logo. - Workspace switcher. - Overview. - Projects. -
Test Suites. - Test Runs. - Schedules. - Reports. - Integrations. -
Help. - Settings.

## 7.5 Required screens and detailed behavior

### Screen 1 --- Marketing website

Routes: - `/` - `/features` - `/solutions` - `/pricing` - `/docs` -
`/security` - `/about` - `/contact` - `/sign-in` - `/sign-up`

Detailed landing-page structure is defined in section 8.

### Screen 2 --- Sign up / sign in

Requirements: - Clear product identity. - Email authentication. -
Supported OAuth options only if implemented. - Password reset. - Terms
and privacy links. - Loading, validation and error states. - Accessible
labels and keyboard flow.

### Screen 3 --- First-time onboarding

Step 1: Welcome and create workspace.\
Step 2: Add first project URL.\
Step 3: Confirm target authorization and environment.\
Step 4: Select safe discovery options.\
Step 5: Discover application.\
Step 6: Review application map.\
Step 7: Select recommended checks.\
Step 8: Start first run.

Show a progress indicator and allow the user to understand why each step
exists.

### Screen 4 --- Overview dashboard

Top: - Page title and workspace/project selector. - Primary CTA: Add
project. - Secondary CTA: View recent runs.

Summary: - Projects. - Runs in selected period. - Pass rate. - Open
failures. - Coverage trend.

Main: - Recent test runs. - Project health table. - Critical failures. -
Upcoming schedules.

Empty state: - Explain why the dashboard is empty. - Primary action: Add
your first project. - Secondary action: View a demo/sample report if one
exists.

Do not show fabricated metrics.

### Screen 5 --- Projects

Table columns: - Project. - Environment. - Last run. - Pass rate. - Open
failures. - Last updated. - Actions.

Features: - Search. - Sort. - Filter. - Create project. - Archive
project with confirmation. - Pagination.

### Screen 6 --- Create project

Fields: - Project name. - Application URL. - Environment name. -
Environment type. - Optional description.

Safety panel: - Target host. - Authorization confirmation. - Safe
inspection default. - Discovery limits. - Excluded paths.

CTA: Discover application.

### Screen 7 --- Discovery experience

Show: - Current URL being inspected. - Pages discovered / limit. -
Current depth. - Module discovery. - Excluded links count. - Errors and
warnings. - Pause/cancel controls.

When complete: - Summary of discovered pages. - Module list. - Routes
table. - Include/exclude controls. - Discovery limitations. - CTA:
Configure tests.

### Screen 8 --- Application map

Use a split layout: - Left: module tree and page counts. - Center: page
list. - Right: selected page details.

Page details: - URL. - Title. - Last seen. - Page type. - Forms and
controls discovered. - Network activity summary. - Available checks.

Filters: - Included. - Excluded. - Authentication required. - Error
pages. - New/changed pages.

### Screen 9 --- Test configuration

Do not make the user guess what the crawler will do.

Use grouped test categories: - Functional. - Forms. - Interactions. -
API observation. - Responsive layout. - Accessibility (when
available). - Visual regression (when available).

For each category: - Explain what it checks. - Explain possible side
effects. - Show default selection. - Allow configuration. - Show
unsupported/experimental labels honestly.

Include: - Environment selector. - Browser selector. - Viewports. -
Page/module selection. - Safety policy. - Advanced options collapsed by
default.

CTA: Review and run.

### Screen 10 --- Run review

Before execution, show: - Target and environment. - Included
modules/pages. - Selected test types. - Browser/viewport matrix. -
Estimated scope, not fabricated time. - Safe interaction policy. -
Credentials required. - Any actions requiring approval.

CTA: Start test run.

### Screen 11 --- Live run

Header: - Run ID. - Project/environment. - State. - Started time. -
Cancel action.

Progress: - Overall progress. - Pages completed. - Tests
passed/failed/skipped. - Current page/test. - Execution timeline.

Live activity: - Current step. - Recent results. - Failure alerts. -
Browser/session status. - Artifact upload status.

Important: - Polling or streaming must not overload the API. - Show
reconnecting state. - Preserve progress after refresh. - Only show
cancellation as successful after backend confirms it.

### Screen 12 --- Run results

Header: - Final status. - Run ID. - Project/environment. -
Date/duration. - Rerun actions.

Summary: - Passed. - Failed. - Skipped. - Inconclusive. - Pages
covered. - Coverage percentage, if denominator is known.

Tabs: - Overview. - Results. - Failures. - Application map. -
Artifacts. - Activity.

Filters: - Status. - Test type. - Module. - Page. - Browser. -
Viewport. - Severity.

### Screen 13 --- Failure detail

This is one of UniA's most important screens.

Layout: - Left: result list. - Center: screenshot/trace/video
evidence. - Right: structured failure details.

Display: - Test name. - Status. - Expected. - Actual. - URL. -
Timestamp. - Duration. - Browser/viewport. - Console errors. - Relevant
network request. - Screenshot. - Trace timeline. - Retry history. -
Classification. - Suggested next action.

AI explanation, if implemented: - Likely cause. - Evidence used. -
Confidence. - Recommended investigation. - "This is a hypothesis" label
when not proven.

### Screen 14 --- Test repository

Features: - Suites and folders. - Test cases. - Search and tags. -
Priority. - Status. - Owner. - Last result. - Create/edit test. -
Duplicate. - Archive. - Version history.

### Screen 15 --- Test case editor

Fields: - Name. - Description. - Preconditions. - Environment. -
Steps. - Assertions. - Variables. - Expected result. - Tags. -
Priority. - Timeout/retry policy.

Support: - Manual step authoring. - Recorded browser steps in a later
iteration. - Natural-language draft generation in a later iteration. -
Review and preview before saving.

### Screen 16 --- Environments

Each environment: - Name. - Base URL. - Type. - Enabled state. -
Variables. - Secret references. - Authentication profile. - Allowed
domains. - Safe testing policy.

Secrets must be masked and never returned to the browser after creation.

### Screen 17 --- Schedules

List: - Schedule name. - Project. - Environment. - Suite. - Frequency. -
Next run. - Last run. - State.

Create/edit: - Frequency. - Time zone. - Suite. - Environment. -
Notification rules. - Concurrency policy.

### Screen 18 --- Reports and analytics

-   Quality trend.
-   Run comparison.
-   Coverage trend.
-   Failure categories.
-   Flaky test trend.
-   Module quality.
-   Export.
-   Date filters.

### Screen 19 --- Integrations

Cards/list for: - GitHub. - GitLab. - Jira. - Slack. - Generic
webhook. - API keys.

Show connection state, scopes, last successful event and disconnect
controls.

### Screen 20 --- Workspace settings

-   General.
-   Members.
-   Roles.
-   Billing.
-   Usage.
-   Security.
-   Audit log.
-   API keys.
-   Data retention.

## 7.6 Interaction states

Every screen must include: - Initial loading. - Skeleton loading where
useful. - Empty state. - Error state. - Partial data state. - Success
feedback. - Disabled state. - Permission denied state. - Network
disconnected state. - Mobile/responsive state.

## 7.7 Accessibility requirements for UniA's own UI

Target WCAG 2.2 AA as a design and engineering goal: - Keyboard
access. - Visible focus. - Semantic structure. - Labels and
descriptions. - Contrast. - Screen-reader announcements for live run
updates. - Reduced motion support. - Accessible tables and filters. - Do
not rely on color alone.

Reference: https://www.w3.org/WAI/standards-guidelines/wcag/

------------------------------------------------------------------------

# 8. Marketing website and landing page

The public website is a product requirement. It should explain the
product, establish trust and convert visitors into users.

## 8.1 Positioning

Primary headline direction:

**Know what works. Find what breaks. Ship with confidence.**

Supporting statement:

UniA discovers your web application, runs meaningful automated checks
and gives your team clear evidence when something goes wrong.

Primary CTA: **Start testing**\
Secondary CTA: **Explore how it works**

Do not claim "test every application", "zero bugs", "100% coverage" or
"fully autonomous testing".

## 8.2 Landing-page sections

### Section 1 --- Navigation

-   Logo.
-   Product.
-   Features.
-   Solutions.
-   Pricing.
-   Resources.
-   Sign in.
-   CTA: Get started.

Navigation should be sticky but compact.

### Section 2 --- Hero

Headline: **Your application. Tested automatically. Understood
clearly.**

Subheadline: UniA maps your web application, checks the experiences that
matter and turns failures into actionable evidence.

Primary CTA: **Start testing for free** (only if a free plan/trial is
actually available).

Secondary CTA: **See how UniA works**

Hero visual: - High-quality product dashboard mockup. - Application map
on one side. - Live test execution in the center. - Evidence-backed
failure panel on the other. - Use realistic sample data clearly labeled
as demo data.

Avoid generic robot/AI stock illustrations.

### Section 3 --- Trust / capability strip

Only show verified facts: - Playwright-powered browser execution. -
Evidence-backed results. - Web application discovery. - Exportable
reports.

Do not show customer logos, review ratings, compliance badges or usage
numbers without proof.

### Section 4 --- Problem

Heading: **Testing shouldn't begin with hours of setup.**

Explain: - Manual route discovery takes time. - Test coverage becomes
inconsistent. - Failures are hard to reproduce. - Teams lack a shared
view of application quality.

### Section 5 --- How it works

Four steps:

1.  **Connect your application** --- Enter an authorized URL and choose
    an environment.
2.  **Discover your product** --- UniA maps pages and groups application
    areas.
3.  **Choose your coverage** --- Select the checks and workflows you
    want to run.
4.  **Understand the results** --- Review outcomes, screenshots and
    actionable evidence.

### Section 6 --- Feature grid

Cards: - Automatic application discovery. - Functional testing. - Form
validation. - API observation. - Responsive testing. - Visual regression
(when shipped). - Accessibility checks (when shipped). - Test history
and reporting. - Scheduled execution (when shipped). - CI/CD
integrations (when shipped).

Mark roadmap items as coming soon, or omit them from the public feature
grid until implemented.

### Section 7 --- Product showcase

Use real product screenshots: - Application map. - Test configuration. -
Live run. - Failure detail. - Report.

Each screenshot should have a short explanation of the user benefit.

### Section 8 --- Built for the whole team

Three columns: - Developers. - QA engineers. - Engineering leads.

Explain the distinct value for each persona.

### Section 9 --- Safety and control

Heading: **Automation with guardrails.**

Explain: - Authorized targets. - Safe inspection defaults. - Controlled
interactions. - Credential protection. - Isolated execution.

Only state controls that have actually been implemented.

### Section 10 --- Integrations

Show only live integrations. Future integrations should be clearly
marked as planned.

### Section 11 --- Pricing

Do not invent prices before cost and positioning research.

Potential structure: - Free / Developer. - Team. - Business. -
Enterprise.

Pricing dimensions to model: - Projects. - Monthly test executions or
compute credits. - Parallel workers. - Browser coverage. - Artifact
retention. - Team seats. - Schedules. - Integrations. - Support. - Data
retention.

Avoid pricing only by number of checks if a single check can have
radically different compute cost.

### Section 12 --- FAQ

Questions: - What is UniA? - Which applications can UniA test? - Do I
need to write code? - Does UniA support login-protected pages? - How
does UniA handle OTP/MFA? - Can UniA test production? - Can tests change
my application data? - Which browsers are supported? - Can I schedule
tests? - Can I connect CI/CD? - How are credentials protected? - Can I
export reports?

Answers must match shipped functionality.

### Section 13 --- Final CTA

Heading: **Make application quality visible.**

CTA: **Start with your first application.**

### Section 14 --- Footer

-   Product.
-   Features.
-   Pricing.
-   Documentation.
-   API docs.
-   Security.
-   Privacy.
-   Terms.
-   Contact.
-   Status page.
-   Social links only if active.

## 8.3 SEO foundations

-   Unique title and description per route.
-   Semantic heading hierarchy.
-   Open Graph metadata.
-   Canonical URLs.
-   Sitemap.
-   robots.txt.
-   Structured data where accurate.
-   Descriptive image alt text.
-   Fast loading and optimized screenshots.
-   Accessible navigation.
-   Avoid indexing private app routes.
-   Public documentation should be crawlable.
-   Avoid keyword stuffing.

## 8.4 Landing page visual direction

Use a polished engineering SaaS visual language: - Strong typography. -
Clear headline. - Product UI as the primary visual. - Subtle motion. -
Scroll-triggered transitions used sparingly. - High-quality dark/light
product screenshots. - Clear CTA hierarchy. - Responsive layout. -
Strong mobile experience.

Animation must not interfere with reading, keyboard use or
reduced-motion preferences.

------------------------------------------------------------------------

# 9. Technical architecture evolution

Keep the current stack unless an engineering review identifies a
concrete reason to change it.

## 9.1 Keep

-   Next.js App Router.
-   React and TypeScript.
-   Tailwind CSS.
-   NestJS.
-   Playwright.
-   PostgreSQL.
-   S3-compatible object storage.
-   Neon Auth, subject to security hardening.
-   TanStack Query.

Do not rewrite the product just to adopt a fashionable framework.

## 9.2 Recommended high-level architecture

``` text
Next.js Dashboard
       |
       | HTTPS / JWT
       v
NestJS API
  ├── Auth and Authorization
  ├── Organizations
  ├── Projects
  ├── Environments
  ├── Discovery
  ├── Test Repository
  ├── Runs and Results
  ├── Schedules
  ├── Integrations
  └── Reports
       |
       +------ PostgreSQL
       |
       +------ Queue (Redis / BullMQ or equivalent)
                    |
                    v
              Worker Manager
                    |
          Isolated Browser Workers
                    |
               Playwright
                    |
             Target Web Application
                    |
       +------------+-------------+
       |                          |
   Event/results              Artifacts
       |                          |
       v                          v
 PostgreSQL                 Object Storage
       |
       v
 Dashboard / Reports / Notifications
```

## 9.3 Execution model

Move long-running work out of the API process.

API responsibilities: - Authenticate and authorize. - Validate scope. -
Create run records. - Enqueue jobs. - Return run identifiers. - Serve
status and results.

Worker responsibilities: - Claim a job. - Create isolated execution
context. - Apply network and interaction policy. - Execute
discovery/tests. - Persist result events. - Upload artifacts. - Report
completion/failure. - Clean up browser resources.

Queue requirements: - Durable jobs. - Concurrency limits. - Retries with
bounded policy. - Cancellation. - Worker heartbeat. - Stale-job
recovery. - Dead-letter handling. - Idempotent result writes.

Do not keep the only active run in one in-memory object.

## 9.4 Database evolution

The current schema has `applications`, `runs` and `check_results`.
Preserve useful data while evolving through explicit migrations.

Recommended entities:

### organizations

-   id
-   name
-   slug
-   created_at

### organization_members

-   id
-   organization_id
-   user_id
-   role
-   created_at

### projects

-   id
-   organization_id
-   name
-   description
-   created_at
-   archived_at

### environments

-   id
-   project_id
-   name
-   type
-   base_url
-   policy_json
-   created_at

### environment_secrets

-   id
-   environment_id
-   key
-   encrypted_value/reference
-   created_at
-   rotated_at

### application_pages

-   id
-   project_id
-   environment_id
-   normalized_url
-   title
-   module
-   discovered_at
-   last_seen_at
-   excluded_at

### test_suites

-   id
-   project_id
-   name
-   description
-   created_at
-   updated_at

### test_cases

-   id
-   suite_id
-   name
-   definition_json
-   priority
-   enabled
-   version
-   created_at
-   updated_at

### test_runs

-   id
-   organization_id
-   project_id
-   environment_id
-   suite_id
-   state
-   trigger_type
-   commit_sha
-   started_at
-   finished_at
-   error

### test_executions

-   id
-   run_id
-   test_case_id
-   attempt
-   state
-   started_at
-   finished_at
-   duration_ms

### check_results

-   id
-   execution_id
-   kind
-   status
-   expected
-   actual
-   classification
-   metadata_json
-   created_at

### artifacts

-   id
-   run_id
-   execution_id
-   type
-   storage_key
-   size_bytes
-   checksum
-   created_at
-   expires_at

### schedules

-   id
-   project_id
-   environment_id
-   suite_id
-   cron_expression
-   timezone
-   enabled
-   created_at

### audit_events

-   id
-   organization_id
-   actor_user_id
-   action
-   resource_type
-   resource_id
-   metadata_json
-   created_at

Add indexes based on real query patterns. Define deletion/retention
behavior before implementing cascading relationships. Never use ORM
schema synchronization in production; use reviewed migrations.

## 9.5 API evolution

Keep REST conventions and version the public API deliberately.

Suggested resource families:

``` text
/api/v1/organizations
/api/v1/projects
/api/v1/projects/:projectId/environments
/api/v1/projects/:projectId/discoveries
/api/v1/projects/:projectId/pages
/api/v1/projects/:projectId/test-suites
/api/v1/test-suites/:suiteId/test-cases
/api/v1/test-runs
/api/v1/test-runs/:runId
/api/v1/test-runs/:runId/results
/api/v1/test-runs/:runId/artifacts
/api/v1/test-runs/:runId/cancel
/api/v1/schedules
/api/v1/integrations
/api/v1/webhooks
```

Requirements: - DTO validation. - Consistent error envelope. -
Pagination. - Filtering and sorting. - Idempotency for run creation
where appropriate. - Request IDs. - Rate limiting. - OpenAPI
documentation. - Ownership checks. - No secret values in response
payloads.

## 9.6 Event model

Useful internal events: - `discovery.started` - `discovery.page_found` -
`discovery.completed` - `run.queued` - `run.started` -
`execution.started` - `check.completed` - `artifact.created` -
`run.cancelling` - `run.completed` - `run.failed` - `run.cancelled`

Events should be durable where loss would create inconsistent UI state.

## 9.7 Artifact model

Store: - Screenshots. - Trace files. - Videos. - HTML reports. - JSON
reports. - Excel exports. - Relevant logs.

Requirements: - Private buckets. - Short-lived signed URLs. - Size
limits. - MIME validation. - Malware scanning where appropriate. -
Retention policy. - Deletion lifecycle. - Per-tenant authorization. - No
credentials in artifact content.

## 9.8 Observability

-   Structured logs.
-   Correlation/request IDs.
-   Worker metrics.
-   Queue depth.
-   Execution duration.
-   Browser crash rate.
-   Artifact upload failures.
-   Database latency.
-   Error tracking.
-   Uptime monitoring.
-   Alerting.

Do not log passwords, OTPs, cookies, authorization headers or secret
environment variables.

------------------------------------------------------------------------

# 10. Testing strategy for UniA itself

A testing platform must be tested rigorously.

## 10.1 Backend

-   Unit tests for domain services.
-   DTO validation tests.
-   Authorization tests.
-   Tenant-isolation tests.
-   State-machine tests.
-   Queue retry/cancellation tests.
-   Migration tests.
-   Artifact authorization tests.
-   SSRF and redirect validation tests.

## 10.2 Browser worker

-   Public static website.
-   SPA.
-   Multi-level navigation.
-   Login-protected application.
-   OTP handoff.
-   Slow pages.
-   Broken pages.
-   JavaScript exceptions.
-   Cross-origin network requests.
-   Malformed URL paths.
-   Popups and dialogs.
-   Destructive controls.
-   Autosaving fields.
-   Worker crash and recovery.
-   Cancellation during execution.

## 10.3 Frontend

-   Component tests.
-   Form validation.
-   Query and mutation behavior.
-   Loading/empty/error states.
-   Permission-aware UI.
-   Run refresh/reconnect behavior.
-   Accessibility tests.
-   Responsive tests.

## 10.4 End-to-end product flows

1.  Sign up.
2.  Create organization.
3.  Create project.
4.  Verify target.
5.  Discover application.
6.  Review routes.
7.  Configure checks.
8.  Start run.
9.  Cancel run.
10. Complete run.
11. Inspect failure.
12. Download report.
13. Create test suite.
14. Rerun suite.
15. Verify another organization cannot access the project.

## 10.5 Release gates

Do not release a public beta unless: - Tenant isolation tests pass. -
SSRF protections are implemented and reviewed. - Safe interaction policy
is enforced server-side. - Credentials are protected. - Run cancellation
and recovery work. - Artifact authorization is tested. - Critical user
journeys pass. - Backups and incident procedures exist.

------------------------------------------------------------------------

# 11. Product analytics and success metrics

## Activation

-   Signup-to-project-created conversion.
-   Project-created-to-discovery-started conversion.
-   Discovery completion rate.
-   First successful run rate.
-   Time to first useful result.

## Engagement

-   Weekly active projects.
-   Runs per active project.
-   Reused test cases.
-   Scheduled-run adoption.
-   Rerun rate after failure.

## Quality

-   Confirmed failure rate.
-   Flaky test rate.
-   False-positive rate.
-   Failure reproduction rate.
-   Artifact availability.
-   Worker failure rate.

## Business

-   Free-to-paid conversion.
-   Paid organization retention.
-   Compute cost per run.
-   Storage cost per active project.
-   Gross margin by plan.
-   Expansion revenue.

North-star metric proposal:

**Weekly active projects receiving at least one completed,
evidence-backed test run.**

This measures actual product value better than raw signup count.

------------------------------------------------------------------------

# 12. Pricing and packaging strategy

Pricing is a hypothesis until validated against execution costs and
customer interviews.

## Potential plans

### Free / Developer

-   One user.
-   Limited projects.
-   Limited monthly execution credits.
-   Chromium.
-   Basic checks.
-   Short artifact retention.
-   Community/self-serve support.

### Team

-   Multiple members.
-   More execution credits.
-   Reusable test suites.
-   Schedules.
-   Longer retention.
-   Team collaboration.
-   CI integration.

### Business

-   Higher concurrency.
-   Cross-browser execution.
-   Advanced analytics.
-   Visual/accessibility capabilities when shipped.
-   Audit history.
-   More integrations.
-   Custom retention.

### Enterprise

-   SSO.
-   Advanced RBAC.
-   Private execution options.
-   Data residency options where available.
-   Custom retention.
-   Contracted support.
-   Security documentation.
-   Procurement and compliance support.

## Pricing principles

-   Meter browser execution/compute fairly.
-   Make concurrency limits clear.
-   Make storage and retention clear.
-   Do not surprise users with hidden overages.
-   Offer usage visibility.
-   Provide a predictable monthly allowance.
-   Model AI usage separately if it creates material variable cost.

Do not publish prices until browser worker cost, average run duration,
artifact volume and target gross margin are understood.

------------------------------------------------------------------------

# 13. Roadmap and implementation order

The roadmap should be driven by dependencies, not by visual excitement.

## Phase 0 --- Product and security foundation

**Goal:** Make the current product safe and structurally ready.

Deliver: - Tenant ownership. - Organization/project data model. - JWT
issuer/audience validation. - SSRF protections. - Safe inspection
policy. - Secure credential handling. - Artifact authorization. - Run
state correctness. - Cancellation. - Worker/queue architecture design. -
Error handling and observability. - Automated tests for critical flows.

Exit criteria: - One organization cannot access another organization's
data. - Unsafe target URLs are blocked. - Destructive actions are not
performed by default. - Runs recover and report their actual state. -
Credentials never appear in logs or reports.

## Phase 1 --- Complete MVP

**Goal:** Turn the current crawler into a coherent product.

Deliver: - Organization and project onboarding. - Environments. -
Application map. - Editable module/page selection. - Test configuration
and preview. - Existing checks improved. - Test run history. - Result
details. - Evidence viewer. - Reliable report downloads. - Light/dark
UI. - Empty/loading/error states. - Public landing page. - Documentation
and support contact.

Exit criteria: - A new user can onboard and complete a run without
developer assistance. - Every result has understandable context. - The
user can rerun and compare basic history. - Marketing copy matches
actual shipped capability.

## Phase 2 --- Repeatable QA workflows

**Goal:** Move beyond one-off scans.

Deliver: - Test repository. - Test suites. - Reusable test cases. -
Manual assertions. - Environment profiles. - Scheduled runs. - Retry
selected failures. - Run comparison. - Basic analytics. - GitHub Actions
and generic API trigger.

## Phase 3 --- Advanced quality coverage

**Goal:** Improve depth and team usefulness.

Deliver: - Accessibility checks. - Visual regression. - Firefox and
WebKit. - OpenAPI/Postman import. - API assertions. - Trace viewer. -
Video artifacts. - Jira/Slack integrations. - Flaky test analysis.

## Phase 4 --- AI-assisted quality workflows

**Goal:** Reduce test creation and debugging effort.

Deliver: - Natural-language test draft generation. - Test
recommendation. - Failure explanation. - Evidence-based root-cause
hypotheses. - Suggested test maintenance. - Human review and approval.

## Phase 5 --- Scale and enterprise

**Goal:** Support larger organizations and workloads.

Deliver: - Advanced RBAC. - SSO. - Audit log improvements. - Private
workers. - Advanced retention. - Data residency options. - Enterprise
security program. - High-concurrency execution. - More browser/device
infrastructure.

------------------------------------------------------------------------

# 14. MVP scope: what to build now and what not to build now

## Build now

-   Secure organization/project ownership.
-   Secure target validation.
-   Safe discovery.
-   Application map.
-   Existing page/form/button/API/layout checks, with safer policies.
-   Run queue and worker execution.
-   Cancellation and recovery.
-   Results and evidence.
-   Test history.
-   Basic test suite model.
-   Landing page.
-   Documentation.
-   Responsive dashboard.

## Build next

-   Reusable test editor.
-   Environments and secure secret profiles.
-   Scheduling.
-   CI/CD.
-   Accessibility.
-   Visual regression.
-   Cross-browser.

## Do not build yet

-   Native mobile automation.
-   Desktop application automation.
-   Full load/stress testing.
-   Autonomous production mutation.
-   Large AI agent framework.
-   Complex enterprise customization.
-   Dozens of integrations.
-   Public SOC 2 claims.
-   Fully autonomous test self-healing without review.

------------------------------------------------------------------------

# 15. Detailed acceptance criteria

## Project creation

-   User can create a project with a valid authorized URL.
-   Target is normalized.
-   Unsafe network destinations are rejected.
-   Project is owned by the current organization.
-   Environment is created or selected.

## Discovery

-   Discovery runs in a worker.
-   Progress survives browser refresh.
-   Same-origin scope is enforced.
-   Redirects are revalidated.
-   Excluded paths are respected.
-   Duplicate pages are normalized.
-   Discovery can be cancelled.
-   Partial discovery results remain inspectable.

## Test configuration

-   User can select modules/pages.
-   User can select supported check categories.
-   Side effects are explained.
-   Unsafe checks are disabled by default.
-   The run preview reflects actual server-side configuration.

## Execution

-   Run is queued and assigned to a worker.
-   Each test result is persisted.
-   Browser context is isolated.
-   Cancellation is supported.
-   Worker crashes are recoverable.
-   Final state reflects artifact persistence.
-   Retries are bounded and visible.

## Results

-   Every result has status, expected, actual and context.
-   Failures have evidence where capture is possible.
-   Missing evidence is explained.
-   Filters and pagination work.
-   Artifact access is authorized.
-   Exported reports match dashboard totals.

## Security

-   Cross-tenant access is denied.
-   Secrets are encrypted and masked.
-   Sensitive headers are redacted.
-   SSRF protections are enforced.
-   Production-safe mode is enforced.
-   Audit events are recorded for sensitive actions.

------------------------------------------------------------------------

# 16. Open product decisions

These require validation before finalizing commercial and technical
commitments:

1.  Is UniA initially a self-serve SaaS, a self-hosted tool, or both?
2.  Is the first target customer an independent developer, QA team or
    agency?
3.  Will users bring their own Playwright scripts, use a visual editor,
    or primarily use generated tests?
4.  Is the initial execution environment cloud-hosted only?
5.  Which environments are allowed for interactive tests?
6.  Which authentication methods are supported in the first public
    release?
7.  What is the intended free-tier limit?
8.  What is the expected data retention period?
9.  Which regions must host customer data?
10. Is AI a core paid capability or an optional assistant?

Recommended default: self-serve cloud SaaS for web applications, with
safe discovery and deterministic checks first. Add advanced authoring
and AI only after the core execution lifecycle is trustworthy.

------------------------------------------------------------------------

# 17. Product copy and terminology

## Short description

UniA helps teams automatically test web applications, understand
failures and track quality over time.

## One-line positioning

Discover your application. Test what matters. Understand every failure.

## Longer description

UniA is a web application quality platform that combines automatic
application discovery, browser-based testing, reusable test workflows
and evidence-backed reporting. It helps developers and QA teams find
issues earlier without starting from a blank automation framework.

## Feature language

Prefer: - Application discovery. - Test coverage. - Test execution. -
Evidence. - Findings. - Test suites. - Environments. - Run history. -
Quality trends.

Avoid: - Magic testing. - Guaranteed bug detection. - Zero-maintenance
testing. - 100% coverage. - Fully autonomous QA. - SOC 2 certified
(unless independently substantiated).

------------------------------------------------------------------------

# 18. References and research sources

Primary technical references: - Playwright best practices:
https://playwright.dev/docs/best-practices - Playwright authentication:
https://playwright.dev/docs/auth - Playwright trace viewer:
https://playwright.dev/docs/trace-viewer - Playwright recording options:
https://playwright.dev/docs/test-use-options - OWASP SSRF Prevention
Cheat Sheet:
https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html -
W3C WCAG: https://www.w3.org/WAI/standards-guidelines/wcag/

Competitive product references: - mabl web application testing:
https://www.mabl.com/web-application-testing - mabl agentic testing:
https://www.mabl.com/ai-test-automation - mabl test reliability:
https://www.mabl.com/product/test-reliability - TestRail platform:
https://www.testrail.com/platform/ - TestRail pricing and enterprise
capability reference: https://www.testrail.com/pricing/

These references are research inputs, not endorsements. Recheck vendor
capabilities, availability and pricing before making commercial
comparisons.

------------------------------------------------------------------------

# 19. Master execution instructions for the engineering team / coding agent

Use this document as the product direction, not as permission to rewrite
the existing codebase blindly.

Before implementation:

1.  Inspect the actual repository and both package manifests.
2.  Inspect current routes, components, API DTOs, services, entities,
    migrations and tests.
3.  Produce a current-state audit mapped to this blueprint.
4.  Identify which features already exist, partially exist, or are
    missing.
5.  Identify breaking changes and migration risks.
6.  Propose an implementation plan in dependency order.
7.  Ask for approval before destructive rewrites or data migrations.

During implementation:

-   Preserve the existing NestJS + Next.js + Playwright architecture
    unless a documented technical reason supports a change.
-   Keep strict TypeScript.
-   Keep feature-based module organization.
-   Keep app route files thin.
-   Use DTO validation for API inputs.
-   Use explicit database migrations.
-   Do not enable ORM schema synchronization in production.
-   Do not add site-specific crawler rules to generic discovery logic.
-   Never log or persist plaintext target credentials.
-   Enforce authorization on the backend, not only in the UI.
-   Build reusable design-system components.
-   Implement loading, empty, error, disabled and permission states.
-   Keep UI responsive and accessible.
-   Do not fabricate data, metrics, integrations or product
    capabilities.
-   Do not add AI where deterministic logic is more reliable.
-   Add tests with every critical feature.
-   Update API and product documentation with implementation changes.

Implementation workflow:

``` text
Repository audit
   -> Product gap analysis
   -> Security foundation
   -> Data model and migrations
   -> Queue/worker lifecycle
   -> Backend modules and APIs
   -> Design system
   -> Dashboard screens
   -> Test repository
   -> Reports and analytics
   -> Landing page and docs
   -> E2E verification
   -> Deployment readiness
```

For each feature, provide: - User problem. - Scope. - UX behavior. -
API/data changes. - Security implications. - Acceptance criteria. -
Tests. - Documentation changes. - Dependencies. - Completion status.

Never mark a feature complete because its UI exists. It is complete only
when the backend behavior, authorization, error handling, tests and user
experience all work.

------------------------------------------------------------------------

# Final product recommendation

UniA already has a meaningful technical foundation. Its next step is not
to accumulate the largest possible number of features.

Its next step is to become a **safe, reliable, repeatable testing
product**.

The correct order is:

1.  Make execution safe and multi-tenant.
2.  Make discovery and results reliable.
3.  Turn scans into reusable tests and suites.
4.  Build a strong, understandable QA workspace.
5.  Add schedules and CI/CD.
6.  Expand test coverage.
7.  Add AI assistance with human control.
8.  Scale into enterprise capabilities.

**The product should make a promise it can prove: UniA shows what it
tested, what happened, and the evidence behind every result.**
