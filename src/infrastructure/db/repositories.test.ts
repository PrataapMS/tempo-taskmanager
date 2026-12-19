import { newId } from '@/shared/ids';
import { repositoryContract } from '../../../tests/support/repository-contract';
import {
  createDexieLabelRepository,
  createDexieProjectRepository,
  createDexieTaskRepository,
} from './repositories';
import { TempoDb } from './tempo-db';

repositoryContract('Dexie', (clock) => {
  const db = new TempoDb(`test-${newId()}`);
  return {
    tasks: createDexieTaskRepository(db, clock),
    projects: createDexieProjectRepository(db, clock),
    labels: createDexieLabelRepository(db, clock),
  };
});
