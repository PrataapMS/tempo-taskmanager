import { describe, expect, it, vi } from 'vitest';
import { aTask } from '../../../../tests/support/builders';
import { FakeClock } from '../../../../tests/support/fake-clock';
import { createInMemoryBackupRepository, FakeBackupStore } from '../../../../tests/support/in-memory-backup';
import {
  createInMemorySettingsRepository,
  createInMemoryTaskRepository,
} from '../../../../tests/support/in-memory-repositories';
import { createBackupUseCases, isExportDue } from './backup-settings';

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 11, 19, 10);

describe('isExportDue', () => {
  it('stays quiet with no tasks', () => {
    expect(isExportDue({ lastExportAt: undefined, oldestTaskAt: undefined, now: NOW })).toBe(false);
  });

  it('counts from the oldest task when there was never an export', () => {
    expect(isExportDue({ lastExportAt: undefined, oldestTaskAt: NOW - 13 * DAY, now: NOW })).toBe(false);
    expect(isExportDue({ lastExportAt: undefined, oldestTaskAt: NOW - 14 * DAY, now: NOW })).toBe(true);
  });

  it('counts from the last export', () => {
    const old = NOW - 100 * DAY;
    expect(isExportDue({ lastExportAt: NOW - 13 * DAY, oldestTaskAt: old, now: NOW })).toBe(false);
    expect(isExportDue({ lastExportAt: NOW - 14 * DAY, oldestTaskAt: old, now: NOW })).toBe(true);
  });
});

describe('createBackupUseCases', () => {
  const install = () => {
    const clock = new FakeClock(NOW);
    const deps = {
      clock,
      backups: createInMemoryBackupRepository(),
      backupFiles: new FakeBackupStore(),
      settings: createInMemorySettingsRepository(),
      tasks: createInMemoryTaskRepository(clock, [aTask({ createdAt: NOW - 20 * DAY })]),
    };
    return { ...deps, backup: createBackupUseCases(deps) };
  };

  it('remembers a saved export and clears the reminder', async () => {
    const { backup, settings } = install();
    const cb = vi.fn();
    backup.watchStatus(cb);
    await vi.waitFor(() =>
      expect(cb).toHaveBeenLastCalledWith({ lastExportAt: undefined, reminderDue: true }),
    );

    await backup.exportNow();
    expect(await settings.get('lastExportAt')).toBe(NOW);
    await vi.waitFor(() => expect(cb).toHaveBeenLastCalledWith({ lastExportAt: NOW, reminderDue: false }));
  });

  it('does not count a cancelled export', async () => {
    const { backup, backupFiles, settings } = install();
    backupFiles.saveResult = 'cancelled';
    expect((await backup.exportNow()).status).toBe('cancelled');
    expect(await settings.get('lastExportAt')).toBeUndefined();
  });
});
