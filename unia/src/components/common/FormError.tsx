import { getErrorMessage } from '@/lib/errors';

export function FormError({ error }: { error: unknown }) {
  return error ? <p role="alert" className="text-sm text-fail">{getErrorMessage(error)}</p> : null;
}
