import type { SettingsRepository, TaskRepository, Unsubscribe } from '@/application/ports';
import type { Result } from '@/shared/result';
import {
  exportBackup,
  importBackup,
  openBackup,
  type BackupDeps,
  type BackupPreview,
  type ExportResult,
  type ImportMode,
} from './backup';
import type { BackupError, BackupFile } from './backup-file';

/** Spec §8: a reminder appears when no export was made in 14 days. */
export const EXPORT_REMINDER_DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Due when there is something to lose and the last export, or the oldest task when there was never
 * one, is 14 or more days old. A new user is not nagged on day one.
 */
export function isExportDue(input: {
  lastExportAt: number | undefined;
  oldestTaskAt: number | undefined;
  now: number;
}): boolean {
  if (input.oldestTaskAt === undefined) return false;
  const since = input.lastExportAt ?? input.oldestTaskAt;
  return input.now - since >= EXPORT_REMINDER_DAYS * DAY_MS;
}

export interface BackupStatus {
  lastExportAt: number | undefined;
  reminderDue: boolean;
}

export interface BackupUseCases {
  /** Saves the file and, when saved, remembers the time for the reminder. */
  exportNow(): Promise<ExportResult>;
  open(): Promise<Result<BackupPreview, BackupError> | undefined>;
  restore(file: BackupFile, mode: ImportMode): Promise<void>;
  watchStatus(cb: (status: BackupStatus) => void): Unsubscribe;
}

export function createBackupUseCases(
  deps: BackupDeps & { settings: SettingsRepository; tasks: TaskRepository },
): BackupUseCases {
  return {
    async exportNow() {
      const result = await exportBackup(deps);
      if (result.status === 'saved') await deps.settings.set('lastExportAt', result.exportedAt);
      return result;
    },
    open: () => openBackup(deps),
    restore: (file, mode) => importBackup(deps, file, mode),
    watchStatus(cb) {
      let lastExportAt: number | undefined;
      let oldestTaskAt: number | undefined;
      let ready = { settings: false, tasks: false };
      const emit = () => {
        if (!ready.settings || !ready.tasks) return;
        cb({ lastExportAt, reminderDue: isExportDue({ lastExportAt, oldestTaskAt, now: deps.clock.now() }) });
      };
      const stopSettings = deps.settings.watch('lastExportAt', (value) => {
        lastExportAt = value;
        ready = { ...ready, settings: true };
        emit();
      });
      const stopTasks = deps.tasks.watch({}, (tasks) => {
        oldestTaskAt = tasks.length ? Math.min(...tasks.map((t) => t.createdAt)) : undefined;
        ready = { ...ready, tasks: true };
        emit();
      });
      return () => {
        stopSettings();
        stopTasks();
      };
    },
  };
}
