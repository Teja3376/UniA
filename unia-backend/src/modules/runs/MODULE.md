# Runs

Everything the API does with runs: queue them, answer their pauses, cancel them, read, compare and summarise them. The crawling itself happens in the worker.

## Routes

All start with `/api/v1`. Input types are in `dto/`; unknown fields are refused.

| Route | Input | What it does |
|---|---|---|
| `POST /runs` | `StartRunDto` | Queue a run; a worker picks it up |
| `GET /organizations/:id/runs` | `ListRunsQueryDto` | List runs, 25 per page, filtered by project, suite or state |
| `GET /organizations/:id/overview` | `days` | Totals, daily pass rate and failing checks for the last 1 to 365 days |
| `GET /runs/:id` |  | State, live progress and results per module |
| `GET /runs/:id/results` | `ListResultsQueryDto` | Check results, paged and filtered |
| `GET /runs/:id/compare` | `CompareQueryDto` | What broke and what was fixed since another run |
| `GET /runs/:id/files` | `RunFileQueryDto` | Get a 5-minute link to a run file |
| `POST /runs/:id/auth` | `SubmitAuthDto` | Answer the sign-in pause ({ email, password }) or the code pause ({ otp }) |
| `POST /runs/:id/modules` | `SelectModulesDto` | Choose at least one module when the run waits for a choice |
| `POST /runs/:id/cancel` |  | Cancel a run that has not finished |

| Input | Fields (`?` is optional) |
|---|---|
| `ListResultsQueryDto` | `status?`, `kind?`, `module?`, `page?`, `limit?` |
| `RunFileQueryDto` | `path` |
| `SelectModulesDto` | `modules` |
| `StartRunDto` | `environmentId`, `suiteId?`, `kinds?`, `modules?`, `maxPages?`, `maxDepth?` |
| `CiRunDto` | `environmentId`, `suiteId?`, `commitSha?` |
| `ListRunsQueryDto` | `projectId?`, `suiteId?`, `state?`, `page?`, `limit?` |
| `CompareQueryDto` | `with?` |
| `SubmitAuthDto` | `email?`, `password?`, `otp?` |

## Main code

- `start()` checks access, then `enqueue()` applies the rules shared with schedules and CI.
- `submitAuth()` and `selectModules()` answer a pause; 409 when it is already over.
- `compare()`: what broke and what was fixed since another run.
- `overview()`: totals, daily pass rate, and failures that nothing has checked again.
- `forOrganization()`: a run for an API key.

## Data

`runs`, `check_results` and `run_inputs` (an encrypted answer to a pause, deleted once read).

States: `queued`, `running`, `waiting_for_credentials`, `waiting_for_otp`, `waiting_for_modules`, `finalizing`, `cancelling`, then `finished`, `cancelled` or `failed`. `finished` means the run completed; failed checks are counted separately.

## Depends on

`AccessService`, `CryptoModule`, `ReportsModule`. The `Project`, `Environment` and `TestSuite` entities.

## Rules to keep

- At most 10 active runs in a workspace.
- `config` is copied when the run starts, so later edits don't change it.
- Sign-in answers are encrypted for one run (`inputContext`), never logged and never returned.

## Example

```json
{ "environmentId": "<uuid>", "kinds": ["page", "api", "layout", "a11y"], "modules": [], "maxPages": 25 }
```

`POST /api/v1/runs` answers with the queued run. Leave `modules` out to choose after discovery; `[]` tests everything. Lists answer `{ items, total, page, limit }`.

## Known limits

- A comparison shows at most 500 changes, and the overview 8 open failures.
- Failures older than 90 days leave the overview.

## Tests

`tests/runs.test.ts` runs the real worker and Chromium against a small broken site.
