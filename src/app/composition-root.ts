import type {
  AppLifecycle,
  BackupRepository,
  BackupStore,
  Clock,
  ErrorLog,
  Haptics,
  LabelRepository,
  ProjectRepository,
  SettingsRepository,
  StoragePersistence,
  TaskRepository,
} from '@/application/ports';
import { createUndoManager, type UndoManager } from '@/application/undo';
import { browserBackupStore } from '@/infrastructure/backup/browser-backup-store';
import { createDexieBackupRepository } from '@/infrastructure/db/backup-repository';
import {
  createDexieLabelRepository,
  createDexieProjectRepository,
  createDexieTaskRepository,
} from '@/infrastructure/db/repositories';
import { createDexieSettingsRepository } from '@/infrastructure/db/settings-repository';
import { TempoDb } from '@/infrastructure/db/tempo-db';
import { captureGlobalErrors, createLocalErrorLog } from '@/infrastructure/platform/error-log';
import { createStoragePersistence } from '@/infrastructure/platform/storage-persistence';
import { createWebAppLifecycle } from '@/infrastructure/platform/web-app-lifecycle';
import { webHaptics } from '@/infrastructure/platform/web-haptics';
import { systemClock } from '@/infrastructure/time/system-clock';
import { createPurgeDeletedRecords } from '@/application/usecases/purge';
import { startTheme } from './theme';

/** The only place that wires adapters to ports (spec §3). Tests pass fakes via overrides. */
export interface Services {
  clock: Clock;
  db: TempoDb;
  tasks: TaskRepository;
  projects: ProjectRepository;
  labels: LabelRepository;
  backups: BackupRepository;
  backupFiles: BackupStore;
  haptics: Haptics;
  settings: SettingsRepository;
  storage: StoragePersistence;
  errorLog: ErrorLog;
  lifecycle: AppLifecycle;
  undo: UndoManager;
}

export function createServices(overrides: Partial<Services> = {}): Services {
  const clock = overrides.clock ?? systemClock;
  const db = overrides.db ?? new TempoDb();
  return {
    clock,
    db,
    tasks: overrides.tasks ?? createDexieTaskRepository(db, clock),
    projects: overrides.projects ?? createDexieProjectRepository(db, clock),
    labels: overrides.labels ?? createDexieLabelRepository(db, clock),
    backups: overrides.backups ?? createDexieBackupRepository(db),
    backupFiles: overrides.backupFiles ?? browserBackupStore,
    haptics: overrides.haptics ?? webHaptics,
    settings: overrides.settings ?? createDexieSettingsRepository(db),
    storage: overrides.storage ?? createStoragePersistence(),
    errorLog: overrides.errorLog ?? createLocalErrorLog(),
    lifecycle: overrides.lifecycle ?? createWebAppLifecycle(),
    undo: overrides.undo ?? createUndoManager(),
  };
}

/** Starts the app-wide side effects once, at boot. */
export function startServices(services: Services): void {
  captureGlobalErrors(services.errorLog, services.clock);
  startTheme(services.settings);
  // Spec §4: ask on first launch so the browser does not evict the data. Settings shows the result.
  void services.storage.request();
  // Spec §4: tombstones older than 30 days go at startup. A failure reaches the error log.
  void createPurgeDeletedRecords(services)();
}
