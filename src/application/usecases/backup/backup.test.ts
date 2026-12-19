import { describe, expect, it } from 'vitest';
import type { BackupData } from '@/application/ports';
import { aBackupData, aLabel, aProject, aTask } from '../../../../tests/support/builders';
import { FakeClock } from '../../../../tests/support/fake-clock';
import {
  createInMemoryBackupRepository,
  emptyBackupData,
  FakeBackupStore,
} from '../../../../tests/support/in-memory-backup';
import { checksumOf, type BackupFile } from './backup-file';
import { exportBackup, importBackup, openBackup, readBackup } from './backup';

const NOW = Date.UTC(2026, 11, 19, 10);

const install = (seed: Partial<BackupData> = {}) => ({
  clock: new FakeClock(NOW),
  backups: createInMemoryBackupRepository(seed),
  backupFiles: new FakeBackupStore(),
});

/** Exports `seed` and reads the file back, as the Settings screen would. */
const backupOf = async (seed: Partial<BackupData>, includeSecrets = false): Promise<BackupFile> => {
  const app = install(seed);
  await exportBackup(app, { includeSecrets });
  const preview = await readBackup(app.backupFiles.saved[0]?.contents ?? '');
  if (!preview.ok) throw new Error(preview.error.kind);
  return preview.value.file;
};

const ids = (rows: { id: string }[]) => rows.map((r) => r.id).sort();

describe('exportBackup', () => {
  it('saves a dated JSON file and reports its checksum', async () => {
    const app = install(aBackupData());
    const result = await exportBackup(app);
    expect(result).toMatchObject({ status: 'saved', fileName: 'tempo-2026-12-19.json', exportedAt: NOW });
    expect(app.backupFiles.saved).toHaveLength(1);
    expect(JSON.parse(app.backupFiles.saved[0]?.contents ?? '')).toMatchObject({ checksum: result.checksum });
  });

  it('passes on a cancelled save dialog', async () => {
    const app = install();
    app.backupFiles.saveResult = 'cancelled';
    expect((await exportBackup(app)).status).toBe('cancelled');
  });

  it('leaves API keys out by default and includes them only when asked', async () => {
    const settings = { theme: 'dark', 'secret.ai.apiKey': 'sk-123' };
    const plain = await backupOf({ settings });
    expect(plain.includes.secrets).toBe(false);
    expect(plain.data.settings).toEqual({ theme: 'dark' });

    const withSecrets = await backupOf({ settings }, true);
    expect(withSecrets.includes.secrets).toBe(true);
    expect(withSecrets.data.settings).toEqual(settings);
  });
});

describe('readBackup and openBackup', () => {
  it('previews counts of records that are not deleted, and the backup date', async () => {
    const app = install(aBackupData());
    await exportBackup(app);
    const preview = await readBackup(app.backupFiles.saved[0]?.contents ?? '');
    expect(preview.ok && preview.value).toMatchObject({
      exportedAt: NOW,
      counts: { tasks: 1, projects: 1, labels: 1 },
      includesSecrets: false,
    });
  });

  it('returns undefined when the picker is cancelled, and an error for a bad file', async () => {
    const app = install();
    expect(await openBackup(app)).toBeUndefined();
    app.backupFiles.nextOpen = '{"format": "tempo-backup", "version": 99}';
    expect(await openBackup(app)).toEqual({ ok: false, error: { kind: 'future-version', version: 99 } });
  });
});

describe('importBackup', () => {
  it('imports an export into a fresh install with an identical checksum', async () => {
    const data = aBackupData();
    const file = await backupOf(data);
    const fresh = install();
    await importBackup(fresh, file, 'replace');

    expect(await checksumOf(await fresh.backups.readAll())).toBe(file.checksum);
    expect(await checksumOf(await fresh.backups.readAll())).toBe(await checksumOf(data));
    await exportBackup(fresh);
    expect(JSON.parse(fresh.backupFiles.saved[0]?.contents ?? '').checksum).toBe(file.checksum);
  });

  it('Replace drops local records the backup does not have and keeps local API keys', async () => {
    const file = await backupOf({ tasks: [aTask({ title: 'From backup' })], settings: { theme: 'dark' } });
    const app = install({
      tasks: [aTask({ title: 'Local only' })],
      labels: [aLabel()],
      settings: { theme: 'light', 'secret.ai.apiKey': 'sk-local' },
    });
    await importBackup(app, file, 'replace');

    const after = await app.backups.readAll();
    expect(after.tasks.map((t) => t.title)).toEqual(['From backup']);
    expect(after.labels).toEqual([]);
    expect(after.settings).toEqual({ theme: 'dark', 'secret.ai.apiKey': 'sk-local' });
  });

  it('Replace with secrets restores the API keys from the backup', async () => {
    const file = await backupOf({ settings: { 'secret.ai.apiKey': 'sk-backup' } }, true);
    const app = install({ settings: { 'secret.ai.apiKey': 'sk-local', 'secret.other': 'x' } });
    await importBackup(app, file, 'replace');
    expect((await app.backups.readAll()).settings).toEqual({ 'secret.ai.apiKey': 'sk-backup' });
  });

  it('Merge keeps the newer updatedAt for each id, and every record from both sides', async () => {
    const shared = aTask({ title: 'Shared' });
    const tie = aProject({ name: 'Tie' });
    const deleted = aTask({ title: 'Deleted' });
    const file = await backupOf({
      tasks: [
        { ...shared, title: 'Newer in backup', updatedAt: 20, rev: 3 },
        { ...deleted, deletedAt: 30, updatedAt: 30 },
        aTask({ title: 'Backup only' }),
      ],
      projects: [{ ...tie, name: 'Tie from backup', updatedAt: 10 }],
      labels: [aLabel({ id: 'l1', name: 'Older in backup', updatedAt: 1 })],
    });
    const app = install({
      tasks: [{ ...shared, title: 'Older local', updatedAt: 10 }, deleted, aTask({ title: 'Local only' })],
      projects: [{ ...tie, name: 'Tie local', updatedAt: 10 }],
      labels: [aLabel({ id: 'l1', name: 'Newer local', updatedAt: 5 })],
    });
    await importBackup(app, file, 'merge');

    const after = await app.backups.readAll();
    const titles = after.tasks.map((t) => t.title).sort();
    expect(titles).toEqual(['Backup only', 'Deleted', 'Local only', 'Newer in backup']);
    expect(after.tasks.find((t) => t.id === shared.id)).toMatchObject({ updatedAt: 20, rev: 3 });
    expect(after.tasks.find((t) => t.id === deleted.id)?.deletedAt).toBe(30);
    expect(after.projects.map((p) => p.name)).toEqual(['Tie local']);
    expect(after.labels.map((l) => l.name)).toEqual(['Newer local']);
  });

  it('Merge keeps local settings and adds keys only the backup has', async () => {
    const file = await backupOf({ settings: { theme: 'dark', accent: 'teal' } });
    const app = install({ settings: { theme: 'light', 'secret.ai.apiKey': 'sk-local' } });
    await importBackup(app, file, 'merge');
    expect((await app.backups.readAll()).settings).toEqual({
      theme: 'light',
      accent: 'teal',
      'secret.ai.apiKey': 'sk-local',
    });
  });

  it('merging a backup into the install it came from changes nothing', async () => {
    const data = aBackupData();
    const file = await backupOf(data);
    const app = install(data);
    await importBackup(app, file, 'merge');
    expect(ids((await app.backups.readAll()).tasks)).toEqual(ids(data.tasks));
    expect(await checksumOf(await app.backups.readAll())).toBe(file.checksum);
  });

  it('an empty backup with Replace empties the database', async () => {
    const file = await backupOf(emptyBackupData());
    const app = install(aBackupData());
    await importBackup(app, file, 'replace');
    expect(await app.backups.readAll()).toEqual(emptyBackupData());
  });
});
