import {
  createInMemoryLabelRepository,
  createInMemoryProjectRepository,
  createInMemoryTaskRepository,
} from './in-memory-repositories';
import { repositoryContract } from './repository-contract';

repositoryContract('In-memory', (clock) => ({
  tasks: createInMemoryTaskRepository(clock),
  projects: createInMemoryProjectRepository(clock),
  labels: createInMemoryLabelRepository(clock),
}));
