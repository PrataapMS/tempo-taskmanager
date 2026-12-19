import type {
  BackupRepository,
  BackupStore,
  Clock,
  Haptics,
  LabelRepository,
  ProjectRepository,
  SettingsRepository,
  TaskRepository,
} from '@/application/ports';
import { browserBackupStore } from '@/infrastructure/backup/browser-backup-store';
import { createDexieBackupRepository } from '@/infrastructure/db/backup-repository';
import {
  createDexieLabelRepository,
  createDexieProjectRepository,
  createDexieTaskRepository,
} from '@/infrastructure/db/repositories';
import { createDexieSettingsRepository } from '@/infrastructure/db/settings-repository';
import { TempoDb } from '@/infrastructure/db/tempo-db';
import {
  requestPersistentStorage,
  type PersistenceState,
} from '@/infrastructure/platform/storage-persistence';
import { webHaptics } from '@/infrastructure/platform/web-haptics';
import { systemClock } from '@/infrastructure/time/system-clock';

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
  persistence: Promise<PersistenceState>;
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
    persistence: overrides.persistence ?? requestPersistentStorage(),
  };
}
