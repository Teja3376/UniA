# CI

Lets a build pipeline start a run and wait for the result, using an API key instead of a person.

## Routes

All start with `/api/v1`. Input types are in `dto/`; unknown fields are refused.

| Route | Input | What it does |
|---|---|---|
| `POST /ci/runs` | `CiRunDto` | Start a run from a pipeline |
| `GET /ci/runs/:id` |  | Poll until done is true; ok says whether the pipeline should pass |

## Main code

- `ApiKeyGuard`: accepts `Authorization: Bearer unia_...`, looks the key up by its hash and records when it was last used.
- `CiService.start(apiKey, input)` and `CiService.status(apiKey, id)`.

## Depends on

`RunsModule` for queueing and reading runs. Reads the `ApiKey`, `Environment` and `Project` entities.

## Rules to keep

- A key reaches only its own workspace; anything else is 404.
- Keys work on these two routes only.

## Example

```http
POST /api/v1/ci/runs
{ "environmentId": "<uuid>", "suiteId": "<uuid>", "commitSha": "3f2c1ab" }
```

Both routes answer:

```json
{ "id": "<uuid>", "state": "finished", "done": true, "ok": false, "passed": 26, "failed": 6, "skipped": 0, "error": null }
```

## Known limits

`ok` counts failed checks only; skipped ones don't fail the pipeline.

## Tests

`../organizations/tests/access.test.ts`: own workspace only, CI routes only, revocable.
