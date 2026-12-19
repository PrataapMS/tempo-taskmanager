import type { BackupData, BackupRepository } from '@/application/ports';
import type { TempoDb } from './tempo-db';

/** Restore is the one write that keeps `updatedAt` and `rev` as given (see the port). */
export function createDexieBackupRepository(db: TempoDb): BackupRepository {
  const tables = [db.tasks, db.blocks, db.projects, db.labels, db.filters, db.settings];

  const read = async (): Promise<BackupData> => ({
    tasks: await db.tasks.toArray(),
    blocks: await db.blocks.toArray(),
    projects: await db.projects.toArray(),
    labels: await db.labels.toArray(),
    filters: await db.filters.toArray(),
    settings: Object.fromEntries((await db.settings.toArray()).map((row) => [row.key, row.value])),
  });

  return {
    readAll: () => db.transaction('r', tables, read),
    replaceAll: (build) =>
      db.transaction('rw', tables, async () => {
        const next = build(await read());
        await Promise.all(tables.map((table) => table.clear()));
        await db.tasks.bulkPut(next.tasks);
        await db.blocks.bulkPut(next.blocks);
        await db.projects.bulkPut(next.projects);
        await db.labels.bulkPut(next.labels);
        await db.filters.bulkPut(next.filters);
        await db.settings.bulkPut(Object.entries(next.settings).map(([key, value]) => ({ key, value })));
      }),
  };
}
