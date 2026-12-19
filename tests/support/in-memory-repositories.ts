import {
  parseSetting,
  selectLabels,
  selectProjects,
  selectTasks,
  type Clock,
  type LabelRepository,
  type ProjectRepository,
  type SettingsRepository,
  type TaskRepository,
  type Unsubscribe,
} from '@/application/ports';
import type { Base, Id, Label, Project, Task } from '@/domain';

interface Repository<T, Q> {
  get(id: Id): Promise<T | undefined>;
  list(q: Q): Promise<T[]>;
  save(row: T): Promise<void>;
  softDelete(id: Id): Promise<void>;
  purgeDeletedBefore(cutoff: number): Promise<number>;
  watch(q: Q, cb: (rows: T[]) => void): Unsubscribe;
}

/**
 * Same behaviour as the Dexie repositories (the shared contract test checks both): rows are
 * copied in and out, and watchers get the first result and every change asynchronously.
 */
function createInMemoryRepository<T extends Base, Q>(
  clock: Clock,
  select: (rows: T[], q: Q) => T[],
  seed: T[],
): Repository<T, Q> {
  const rows = new Map<Id, T>(seed.map((r) => [r.id, structuredClone(r)]));
  const watchers = new Set<() => void>();
  const read = (q: Q) => structuredClone(select([...rows.values()], q));
  const notify = () => watchers.forEach((emit) => emit());

  return {
    get: async (id) => structuredClone(rows.get(id)),
    list: async (q) => read(q),
    save: async (row) => {
      const stored = rows.get(row.id);
      rows.set(row.id, { ...structuredClone(row), updatedAt: clock.now(), rev: (stored?.rev ?? 0) + 1 });
      notify();
    },
    softDelete: async (id) => {
      const stored = rows.get(id);
      if (!stored || stored.deletedAt !== undefined) return;
      const now = clock.now();
      rows.set(id, { ...stored, deletedAt: now, updatedAt: now, rev: stored.rev + 1 });
      notify();
    },
    purgeDeletedBefore: async (cutoff) => {
      const expired = [...rows.values()].filter((r) => r.deletedAt !== undefined && r.deletedAt < cutoff);
      expired.forEach((r) => rows.delete(r.id));
      if (expired.length > 0) notify();
      return expired.length;
    },
    watch: (q, cb) => {
      const emit = () =>
        queueMicrotask(() => {
          if (watchers.has(emit)) cb(read(q));
        });
      watchers.add(emit);
      emit();
      return () => watchers.delete(emit);
    },
  };
}

export const createInMemoryTaskRepository = (clock: Clock, seed: Task[] = []): TaskRepository =>
  createInMemoryRepository(clock, selectTasks, seed);

export const createInMemoryProjectRepository = (clock: Clock, seed: Project[] = []): ProjectRepository =>
  createInMemoryRepository(clock, selectProjects, seed);

export const createInMemoryLabelRepository = (clock: Clock, seed: Label[] = []): LabelRepository =>
  createInMemoryRepository(clock, selectLabels, seed);

export function createInMemorySettingsRepository(seed: Record<string, unknown> = {}): SettingsRepository {
  const values = new Map<string, unknown>(Object.entries(structuredClone(seed)));
  const watchers = new Set<() => void>();
  return {
    get: async (key) => parseSetting(key, structuredClone(values.get(key))),
    set: async (key, value) => {
      values.set(key, structuredClone(value));
      watchers.forEach((emit) => emit());
    },
    watch: (key, cb) => {
      const emit = () =>
        queueMicrotask(() => {
          if (watchers.has(emit)) cb(parseSetting(key, structuredClone(values.get(key))));
        });
      watchers.add(emit);
      emit();
      return () => watchers.delete(emit);
    },
  };
}
