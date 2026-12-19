import { vi } from 'vitest';
import type { ErrorEntry, ErrorLog, PersistenceState, StoragePersistence } from '@/application/ports';

export function fakeStoragePersistence(
  state: PersistenceState,
  afterRequest: PersistenceState = state,
): StoragePersistence & { request: ReturnType<typeof vi.fn> } {
  let current = state;
  return {
    state: async () => current,
    request: vi.fn(async () => (current = afterRequest)),
  };
}

export function createMemoryErrorLog(seed: ErrorEntry[] = []): ErrorLog {
  let entries = [...seed];
  return {
    record: (entry) => void entries.push(entry),
    list: () => [...entries],
    clear: () => void (entries = []),
  };
}
