import { describe, expect, it } from 'vitest';
import type { BackupData } from '@/application/ports';
import { aBackupData } from '../../../../tests/support/builders';
import { checksumOf, createBackupFile, parseBackupFile, serializeBackupFile } from './backup-file';

const NOW = Date.UTC(2026, 11, 19, 10);

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- tests edit arbitrary JSON
type Json = any;

// Tables are sorted by id, so find the task that has a due date rather than assume its index.
const dueOf = (f: Json): Json => f.data.tasks.find((t: Json) => t.due).due;

const fileText = async (data = aBackupData()) =>
  serializeBackupFile(await createBackupFile(data, NOW, false));

const edit = async (change: (file: Json) => void) => {
  const file = JSON.parse(await fileText()) as Json;
  change(file);
  return JSON.stringify(file);
};

describe('backup file', () => {
  it('round-trips through JSON with the same data and checksum', async () => {
    const data = aBackupData();
    const file = await createBackupFile(data, NOW, false);
    expect(file).toMatchObject({
      format: 'tempo-backup',
      version: 1,
      exportedAt: '2026-12-19T10:00:00.000Z',
      includes: { secrets: false },
    });

    const parsed = await parseBackupFile(serializeBackupFile(file));
    expect(parsed).toEqual({ ok: true, value: file });
    if (parsed.ok) expect(await checksumOf(parsed.value.data)).toBe(file.checksum);
  });

  it('keeps the checksum when row order or key order changes', async () => {
    const data = aBackupData();
    const shuffled: BackupData = {
      ...data,
      tasks: [...data.tasks]
        .reverse()
        .map((t) => Object.fromEntries(Object.entries(t).reverse()) as typeof t),
      settings: { planner: { dayStart: '09:00' }, theme: 'dark' },
    };
    expect(await checksumOf(shuffled)).toBe(await checksumOf(data));
    expect(await checksumOf(data)).toMatch(/^sha256:[0-9a-f]{64}$/);
  });

  it('changes the checksum when any record changes', async () => {
    const data = aBackupData();
    const changed = { ...data, tasks: data.tasks.map((t, i) => (i === 0 ? { ...t, rev: t.rev + 1 } : t)) };
    expect(await checksumOf(changed)).not.toBe(await checksumOf(data));
  });

  it('rejects text that is not JSON', async () => {
    expect(await parseBackupFile('{ nope')).toEqual({ ok: false, error: { kind: 'invalid-json' } });
  });

  it('rejects JSON that is not a Tempo backup', async () => {
    for (const text of ['[]', '{"tasks": []}', '{"format": "other", "version": 1}']) {
      expect(await parseBackupFile(text)).toEqual({ ok: false, error: { kind: 'not-a-backup' } });
    }
  });

  it('rejects a file from a newer version of the app', async () => {
    const text = await edit((f) => (f.version = 2));
    expect(await parseBackupFile(text)).toEqual({ ok: false, error: { kind: 'future-version', version: 2 } });
  });

  it.each([
    ['a missing table', (f: Json) => delete f.data.labels],
    ['a wrong field type', (f: Json) => (f.data.tasks[0].priority = 5)],
    ['an unknown field', (f: Json) => (f.data.projects[0].extra = true)],
    ['a bad due date', (f: Json) => (dueOf(f).date = '2026-13-01')],
    ['a bad due time', (f: Json) => (dueOf(f).time = '9:30')],
    ['a duplicate id', (f: Json) => f.data.tasks.push(f.data.tasks[0])],
    ['a malformed checksum', (f: Json) => (f.checksum = 'md5:abc')],
  ])('rejects a file with %s', async (_name, change) => {
    const result = await parseBackupFile(await edit(change));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.kind).toBe('invalid');
  });

  it('rejects a file whose data does not match its checksum', async () => {
    const text = await edit((f) => (f.data.tasks[0].title = 'Tampered'));
    expect(await parseBackupFile(text)).toEqual({ ok: false, error: { kind: 'checksum-mismatch' } });
  });
});
