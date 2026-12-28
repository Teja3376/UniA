# Crawler

Opens the tested site in Chromium, finds its pages, signs in and runs the checks. It has no routes and no database access: the worker calls it and receives everything through hooks.

## Main code

- `CrawlerService.crawl(options, hooks)`: discovery, module choice, then the checks of each page.
- `AuthStepService`: recognises sign-in and code screens and answers them.
- `ChecksService.checkPage()`: page, API, layout, accessibility, field and button checks.
- `CaseRunnerService.run()`: a saved test case, step by step.
- `services/session.ts`: `CrawlOptions`, `CrawlHooks`, `Credentials` and small helpers.
- `constants/rules.ts`: every rule in one place, such as `DANGEROUS_NAME`, `MAX_BUTTONS_PER_PAGE` (10), `MAX_FIELDS_PER_PAGE` (20) and `OPERATOR_WAIT_MS` (15 minutes).

## Depends on

`BrowserModule`. The `TestCase` and `Run` entities as types.

## Rules to keep

- Safe inspection never clicks or types, except to sign in.
- Never click a name that matches `DANGEROUS_NAME`, in any check, test cases included.
- The automatic checks never submit a form. Signing in does, and so can a click step that a person wrote.
- Stay on the environment's own origin.
- Remove query strings from evidence, and never record traces: they can hold secrets.

## Known limits

- `DANGEROUS_NAME` knows English names only, so interactive runs need a site with test data.
- Chromium only. Automated accessibility rules find part of the real problems.

## Tests

`tests/safety.test.ts`, and the full runs in `../runs/tests/runs.test.ts`. `npm run check:rules` checks the rules alone.
