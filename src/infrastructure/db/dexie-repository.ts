import { liveQuery, type Table } from 'dexie';
import type { Clock, Unsubscribe } from '@/application/ports';
import type { Base, Id } from '@/domain';

export interface Repository<T, Q> {
  get(id: Id): Promise<T | undefined>;
  list(q: Q): Promise<T[]>;
  save(row: T): Promise<void>;
  softDelete(id: Id): Promise<void>;
  purgeDeletedBefore(cutoff: number): Promise<number>;
  watch(q: Q, cb: (rows: T[]) => void): Unsubscribe;
}

/**
 * The single write path for a table (spec §4): every write bumps `updatedAt` from the clock and
 * `rev` from the stored record, and delete only sets `deletedAt`;
 * only the purge removes a record for good. `select` runs inside liveQuery,
 * so watchers re-run whenever a table it reads changes.
 */
export function createDexieRepository<T extends Base, Q>(
  table: Table<T, Id>,
  clock: Clock,
  select: (q: Q) => Promise<T[]>,
): Repository<T, Q> {
  return {
    get: (id) => table.get(id),
    list: select,
    save: (row) =>
      table.db.transaction('rw', table, async () => {
        const stored = await table.get(row.id);
        await table.put({ ...row, updatedAt: clock.now(), rev: (stored?.rev ?? 0) + 1 });
      }),
    softDelete: (id) =>
      table.db.transaction('rw', table, async () => {
        const stored = await table.get(id);
        if (!stored || stored.deletedAt !== undefined) return;
        const now = clock.now();
        await table.put({ ...stored, deletedAt: now, updatedAt: now, rev: stored.rev + 1 });
      }),
    purgeDeletedBefore: (cutoff) =>
      table.filter((row) => row.deletedAt !== undefined && row.deletedAt < cutoff).delete(),
    watch: (q, cb) => {
      const subscription = liveQuery(() => select(q)).subscribe({
        next: cb,
        error: (e: unknown) => console.error('watch failed', e),
      });
      return () => subscription.unsubscribe();
    },
  };
}
