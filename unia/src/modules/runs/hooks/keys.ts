// Every runs query key in one place.
export const runKeys = {
  all: ['runs'] as const,
  current: () => [...runKeys.all, 'current'] as const,
  detail: (id: string) => [...runKeys.all, id] as const,
  results: (id: string, filter: { status?: string; module?: string }) => [...runKeys.all, id, 'results', filter] as const,
};
