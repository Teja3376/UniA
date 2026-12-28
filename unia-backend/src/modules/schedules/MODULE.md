# Schedules

Starts runs daily or weekly at a local time.

## Routes

All start with `/api/v1`. Input types are in `dto/`; unknown fields are refused.

| Route | Input | What it does |
|---|---|---|
| `GET /organizations/:id/schedules` |  | List schedules |
| `POST /schedules` | `ScheduleDto` | Create a schedule (editor) |
| `PATCH /schedules/:id` | `UpdateScheduleDto` | Change, pause or resume a schedule (editor) |
| `DELETE /schedules/:id` |  | Delete a schedule (editor) |

| Input | Fields (`?` is optional) |
|---|---|
| `ScheduleDto` | `name`, `environmentId`, `suiteId?`, `frequency`, `weekday?`, `timeOfDay`, `timezone`, `enabled?` |
| `UpdateScheduleDto` | any field of `ScheduleDto` |

## Main code

- `SchedulesService`: the routes.
- `nextRun(timing, after)`: the next local time as a UTC moment, worked out by Postgres so clock changes are right.
- `startDue()`: called by the worker; queues what is due.

## Data

`schedules`.

## Depends on

`RunsModule`, `AccessService`. The `Environment` and `TestSuite` entities.

## Rules to keep

- Several workers may call `startDue()` at once; each due time starts one run.
- A run that can't start leaves its reason in `last_error`.

## Example

```json
{ "name": "Nightly", "environmentId": "<uuid>", "frequency": "weekly", "weekday": 1, "timeOfDay": "06:30", "timezone": "Asia/Kolkata" }
```

## Known limits

Daily and weekly only. Nobody is notified about a result.

## Tests

`../runs/tests/runs.test.ts` and the clock change test in `../organizations/tests/access.test.ts`.
