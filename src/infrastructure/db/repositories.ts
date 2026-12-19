import Dexie from 'dexie';
import {
  selectLabels,
  selectProjects,
  selectTasks,
  type Clock,
  type LabelRepository,
  type ProjectRepository,
  type TaskQuery,
  type TaskRepository,
} from '@/application/ports';
import type { Task } from '@/domain';
import { createDexieRepository } from './dexie-repository';
import type { TempoDb } from './tempo-db';

export function createDexieTaskRepository(db: TempoDb, clock: Clock): TaskRepository {
  // Narrow with an index where one fits; selectTasks applies the full query. IndexedDB does not
  // index null, so Inbox tasks (projectId null) need the full scan.
  const candidates = (q: TaskQuery): Promise<Task[]> => {
    if (q.parentId !== undefined) return db.tasks.where('parentId').equals(q.parentId).toArray();
    if (q.projectId) {
      const index = db.tasks.where('[projectId+status]');
      return q.status
        ? index.equals([q.projectId, q.status]).toArray()
        : index.between([q.projectId, Dexie.minKey], [q.projectId, Dexie.maxKey]).toArray();
    }
    return db.tasks.toArray();
  };
  return createDexieRepository(db.tasks, clock, async (q: TaskQuery) => selectTasks(await candidates(q), q));
}

export function createDexieProjectRepository(db: TempoDb, clock: Clock): ProjectRepository {
  return createDexieRepository(db.projects, clock, async (q) =>
    selectProjects(await db.projects.toArray(), q),
  );
}

export function createDexieLabelRepository(db: TempoDb, clock: Clock): LabelRepository {
  return createDexieRepository(db.labels, clock, async (q) => selectLabels(await db.labels.toArray(), q));
}
