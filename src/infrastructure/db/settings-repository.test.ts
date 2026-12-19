import { newId } from '@/shared/ids';
import { settingsContract } from '../../../tests/support/settings-contract';
import { createDexieSettingsRepository } from './settings-repository';
import { TempoDb } from './tempo-db';

settingsContract('Dexie', async (seed = {}) => {
  const db = new TempoDb(`test-${newId()}`);
  await db.settings.bulkPut(Object.entries(seed).map(([key, value]) => ({ key, value })));
  return createDexieSettingsRepository(db);
});
