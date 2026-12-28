# Reports

Writes the files of a finished run and hands out short links to them. It has no routes; the runs module exposes the links.

## Main code

- `ReportsService.publish(runId, results, outDir)`: writes `summary.html`, `failures.xlsx` and `results.json`, then uploads them with the screenshots.
- `ReportsService.link(runId, path)`: a link that works for 5 minutes.

## Depends on

`StorageModule` (S3-compatible).

## Rules to keep

- Escape everything that came from the tested site before it goes into HTML.
- `RUN_FILE_PATTERN` in the runs module lists the only files that can be asked for.

## Known limits

Old files are never deleted.

## Tests

`npm run check:report`, and the failed upload test in `../runs/tests/runs.test.ts`.
