# Runs

Start a run, follow it live, answer its pauses and read the results.

## Pages

- `NewRunPage`: Choose where to run.
- `RunPage`: Loads one run.
- `RunsPage`: All runs, filtered.

## Components

- `CheckStatusLabel`: Status of a check.
- `CheckStrip`: One mark for each check.
- `CodeQuestion`: Asks for a one-time code.
- `Counts`: Failed and passed in words.
- `KindPicker`: Chooses kinds of checks.
- `LastRun`: Short note about a last run.
- `ModulesQuestion`: Asks which modules to test.
- `PausePanel`: Picks the question a waiting run asks.
- `QuestionFrame`: The frame around a question.
- `ResultSheet`: One result in detail.
- `RunActions`: Cancel, run again, reports.
- `RunChanges`: What changed since the last run.
- `RunDetails`: The settings a run used.
- `RunProgress`: Live progress.
- `RunResults`: Results with filters.
- `RunSetupForm`: What to check.
- `RunStateLabel`: State of a run.
- `RunView`: One run: progress, pauses, results.
- `RunsTable`: A table of runs.
- `Screenshot`: The picture of a failure.
- `SignInQuestion`: Asks for a sign-in.

## Hooks

- `useAnswerSignIn`: Answer with a sign-in or code.
- `useCancelRun`: Cancel.
- `useComparison`: Changes since another run.
- `useResults`: Results, paged.
- `useRun`: One run, refreshed while active.
- `useRunFile`: `useScreenshot` and `useOpenReport`.
- `useRuns`: List runs.
- `useSelectModules`: Answer with modules.
- `useStartRun`: Start a run.

## Good to know

A run is read again every few seconds while it is active.
