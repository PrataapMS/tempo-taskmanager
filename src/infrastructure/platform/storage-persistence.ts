import type { StoragePersistence } from '@/application/ports';

type StorageManagerLike = Pick<StorageManager, 'persist' | 'persisted'>;

const browserStorage = (): StorageManagerLike | undefined =>
  typeof navigator === 'undefined' ? undefined : navigator.storage;

export function createStoragePersistence(
  storage: StorageManagerLike | undefined = browserStorage(),
): StoragePersistence {
  const supported = storage !== undefined && typeof storage.persist === 'function';
  return {
    state: async () => {
      if (!supported) return 'unsupported';
      return (await storage.persisted()) ? 'granted' : 'denied';
    },
    request: async () => {
      if (!supported) return 'unsupported';
      if (await storage.persisted()) return 'granted';
      return (await storage.persist()) ? 'granted' : 'denied';
    },
  };
}
