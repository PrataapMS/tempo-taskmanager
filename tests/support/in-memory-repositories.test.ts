import {
  createInMemoryLabelRepository,
  createInMemoryProjectRepository,
  createInMemorySettingsRepository,
  createInMemoryTaskRepository,
} from './in-memory-repositories';
import { repositoryContract } from './repository-contract';
import { settingsContract } from './settings-contract';

repositoryContract('In-memory', (clock) => ({
  tasks: createInMemoryTaskRepository(clock),
  projects: createInMemoryProjectRepository(clock),
  labels: createInMemoryLabelRepository(clock),
}));

settingsContract('In-memory', async (seed) => createInMemorySettingsRepository(seed));
