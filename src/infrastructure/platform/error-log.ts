import type { Clock, ErrorEntry, ErrorLog } from '@/application/ports';
import { ERROR_LOG_LIMIT, sanitizeEntry } from '@/application/usecases/error-report';

export const ERROR_LOG_KEY = 'tempo.errors';

/**
 * localStorage rather than IndexedDB: it still works when the database is the thing failing, and
 * the log stays out of backups.
 */
export function createLocalErrorLog(storage: Storage | undefined = globalThis.localStorage): ErrorLog {
  const read = (): ErrorEntry[] => {
    try {
      const parsed: unknown = JSON.parse(storage?.getItem(ERROR_LOG_KEY) ?? '[]');
      return Array.isArray(parsed) ? (parsed as ErrorEntry[]) : [];
    } catch {
      return [];
    }
  };
  const write = (entries: ErrorEntry[]) => {
    try {
      storage?.setItem(ERROR_LOG_KEY, JSON.stringify(entries));
    } catch {
      // Storage full or unavailable: losing the log must not cause another error.
    }
  };
  return {
    record: (entry) => write([...read(), sanitizeEntry(entry)].slice(-ERROR_LOG_LIMIT)),
    list: read,
    clear: () => write([]),
  };
}

function describe(reason: unknown): Pick<ErrorEntry, 'message' | 'stack'> {
  if (reason instanceof Error) return { message: `${reason.name}: ${reason.message}`, stack: reason.stack };
  return { message: String(reason) };
}

/** Records uncaught errors and unhandled promise rejections. */
export function captureGlobalErrors(log: ErrorLog, clock: Clock, target: Window = window): () => void {
  const onError = (event: ErrorEvent) =>
    log.record({ at: clock.now(), ...describe(event.error ?? event.message) });
  const onRejection = (event: PromiseRejectionEvent) =>
    log.record({ at: clock.now(), ...describe(event.reason) });
  target.addEventListener('error', onError);
  target.addEventListener('unhandledrejection', onRejection);
  return () => {
    target.removeEventListener('error', onError);
    target.removeEventListener('unhandledrejection', onRejection);
  };
}
