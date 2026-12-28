// Starts a run, waits for it and fails the job when a check failed. Needs curl and jq.
const script = (api: string, environmentId: string, suiteId: string | undefined, commit: string): string[] => [
  `API=${api}`,
  `BODY='${JSON.stringify({ environmentId, ...(suiteId && { suiteId }), commitSha: '__COMMIT__' })}'`,
  `RUN=$(curl -fsS -X POST "$API/ci/runs" -H "Authorization: Bearer $UNIA_API_KEY" -H "Content-Type: application/json" -d "\${BODY/__COMMIT__/${commit}}" | jq -r .id)`,
  'for i in $(seq 1 180); do',
  '  sleep 10',
  '  STATUS=$(curl -fsS "$API/ci/runs/$RUN" -H "Authorization: Bearer $UNIA_API_KEY") || continue',
  '  if [ "$(echo "$STATUS" | jq -r .done)" = "true" ]; then',
  '    echo "$STATUS" | jq .',
  '    [ "$(echo "$STATUS" | jq -r .ok)" = "true" ]; exit $?',
  '  fi',
  'done',
  'echo "UniA did not finish within 30 minutes"; exit 1',
];

export function githubSnippet(api: string, environmentId: string, suiteId?: string): string {
  return `name: UniA
on: [push]
jobs:
  unia:
    runs-on: ubuntu-latest
    steps:
      - name: Test with UniA
        shell: bash
        env:
          UNIA_API_KEY: \${{ secrets.UNIA_API_KEY }}
        run: |
${script(api, environmentId, suiteId, '$GITHUB_SHA').map((line) => `          ${line}`).join('\n')}
`;
}

export function gitlabSnippet(api: string, environmentId: string, suiteId?: string): string {
  return `unia:
  image: alpine:3
  before_script:
    - apk add --no-cache bash curl jq
  script:
    - |
      bash -eu <<'SCRIPT'
${script(api, environmentId, suiteId, '$CI_COMMIT_SHA').map((line) => `      ${line}`).join('\n')}
      SCRIPT
`;
}
