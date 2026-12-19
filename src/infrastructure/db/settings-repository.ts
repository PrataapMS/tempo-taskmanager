import { liveQuery } from 'dexie';
import { parseSetting, type SettingsRepository } from '@/application/ports';
import type { TempoDb } from './tempo-db';

export function createDexieSettingsRepository(db: TempoDb): SettingsRepository {
  return {
    get: async (key) => parseSetting(key, (await db.settings.get(key))?.value),
    set: async (key, value) => {
      await db.settings.put({ key, value });
    },
    watch: (key, cb) => {
      const subscription = liveQuery(() => db.settings.get(key)).subscribe({
        next: (row) => cb(parseSetting(key, row?.value)),
        error: (e: unknown) => console.error('settings watch failed', e),
      });
      return () => subscription.unsubscribe();
    },
  };
}
