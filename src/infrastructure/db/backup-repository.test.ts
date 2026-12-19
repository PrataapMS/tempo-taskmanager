import { afterEach, describe, expect, it } from 'vitest';
import { checksumOf } from '@/application/usecases/backup/backup-file';
import { exportBackup, importBackup, readBackup } from '@/application/usecases/backup';
import { newId } from '@/shared/ids';
import { aBackupData, aTask } from '../../../tests/support/builders';
import { FakeClock } from '../../../tests/support/fake-clock';
import { FakeBackupStore } from '../../../tests/support/in-memory-backup';
import { createDexieBackupRepository } from './backup-repository';
import { createDexieTaskRepository } from './repositories';
import { TempoDb } from './tempo-db';

const dbs: TempoDb[] = [];
const install = () => {
  const db = new TempoDb(`test-${newId()}`);
  dbs.push(db);
  return {
    db,
    clock: new FakeClock(Date.UTC(2026, 11, 19)),
    backups: createDexieBackupRepository(db),
    backupFiles: new FakeBackupStore(),
  };
};

afterEach(async () => {
  await Promise.all(dbs.splice(0).map((db) => db.delete()));
});

describe('Dexie backup repository', () => {
  it('imports an export into a fresh install with identical records and checksum', async () => {
    const source = install();
    await source.backups.replaceAll(() => aBackupData());
    // A record written the normal way, with an optional field present but undefined.
    await createDexieTaskRepository(source.db, source.clock).save(aTask({ notes: undefined }));
    const before = await source.backups.readAll();

    const { checksum } = await exportBackup(source);
    const preview = await readBackup(source.backupFiles.saved[0]?.contents ?? '');
    if (!preview.ok) throw new Error(preview.error.kind);

    const fresh = install();
    await importBackup(fresh, preview.value.file, 'replace');
    const after = await fresh.backups.readAll();
    expect(await checksumOf(after)).toBe(checksum);
    expect(await checksumOf(before)).toBe(checksum);
    expect(after.tasks).toHaveLength(before.tasks.length);
    expect(after.settings).toEqual(before.settings);
  });

  it('writes records as given, without bumping updatedAt or rev', async () => {
    const app = install();
    const task = aTask({ updatedAt: 5, rev: 7 });
    await app.backups.replaceAll((current) => ({ ...current, tasks: [task] }));
    expect(await app.db.tasks.get(task.id)).toEqual(task);
  });

  it('leaves snapshots alone and rolls back entirely when a write fails', async () => {
    const app = install();
    await app.backups.replaceAll(() => aBackupData());
    await app.db.snapshots.add({ id: 's1', takenAt: 1, reason: 'daily', data: new Blob() });
    const before = await app.backups.readAll();

    // The tables are cleared before the bad row fails to write; the transaction rolls that back.
    const keyless = { ...aTask(), id: undefined as unknown as string };
    await expect(app.backups.replaceAll((current) => ({ ...current, tasks: [keyless] }))).rejects.toThrow();
    expect(await app.backups.readAll()).toEqual(before);

    await app.backups.replaceAll((current) => ({ ...current, tasks: [] }));
    expect(await app.db.snapshots.count()).toBe(1);
  });
});
