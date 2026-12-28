# Worker

The second process (`npm run start:worker`). It takes queued runs, drives the crawler and saves what it finds. It has no routes.

## Main code

- `RunWorker.claim()`: takes the oldest queued run with `FOR UPDATE SKIP LOCKED`, so two workers never share one.
- `RunWorker.closeAbandoned()`: fails runs whose worker has been silent for 60 seconds.
- It looks for work every second, sends a heartbeat every 2 seconds, and starts due schedules every 10 seconds.

## Depends on

`CrawlerModule`, `ReportsModule`, `SchedulesModule`, `CryptoModule`. It writes the run and site map tables directly.

## Rules to keep

- Every write checks that this worker still holds the run.
- `WORKER_CONCURRENCY` runs at a time, about 500 MB each.

## Known limits

A run whose worker dies is marked failed, not continued.

## Tests

`../runs/tests/runs.test.ts`: claiming, a killed worker, pauses and cancelling.
