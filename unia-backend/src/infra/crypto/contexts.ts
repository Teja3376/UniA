// What a secret is sealed for. Changing these strings makes everything already saved unreadable.
export const loginContext = (environmentId: string): string => `login:${environmentId}`;
export const inputContext = (runId: string): string => `run-input:${runId}`;
