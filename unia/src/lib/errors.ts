import { isAxiosError } from 'axios';

export interface ApiErrorShape {
  status: number | null;
  message: string;
  fieldErrors: Record<string, string[]>;
}

export class ApiRequestError extends Error {
  readonly status: number | null;
  readonly fieldErrors: Record<string, string[]>;

  constructor(shape: ApiErrorShape) {
    super(shape.message);
    this.name = 'ApiRequestError';
    this.status = shape.status;
    this.fieldErrors = shape.fieldErrors;
  }
}

const FALLBACK: Record<number, string> = {
  400: 'Check the values and try again.',
  404: 'We couldn’t find that.',
  401: 'Your session has ended. Sign in again.',
  403: 'Your role in this workspace doesn’t allow that.',
  409: 'Something changed in the meantime. Reload and try again.',
};

export function normalizeError(error: unknown): ApiErrorShape {
  if (isAxiosError(error)) {
    if (!error.response) {
      return { status: null, message: 'Can’t reach the UniA server. Check your connection and try again.', fieldErrors: {} };
    }
    const status = error.response.status;
    const data = error.response.data as { message?: unknown; errors?: unknown } | undefined;
    const fieldErrors =
      data && typeof data.errors === 'object' && data.errors !== null ? (data.errors as Record<string, string[]>) : {};
    const firstField = Object.values(fieldErrors)[0]?.[0];
    const message =
      firstField ?? (typeof data?.message === 'string' ? data.message : FALLBACK[status] ?? 'Something went wrong. Try again.');
    return { status, message, fieldErrors };
  }
  return { status: null, message: error instanceof Error ? error.message : 'Something went wrong. Try again.', fieldErrors: {} };
}

export function getErrorMessage(error: unknown): string {
  return error instanceof ApiRequestError ? error.message : normalizeError(error).message;
}
