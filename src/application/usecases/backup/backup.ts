import { format } from 'date-fns';
import {
  isSecretSetting,
  type BackupData,
  type BackupRepository,
  type BackupStore,
  type Clock,
} from '@/application/ports';
import type { Base } from '@/domain';
import { ok, type Result } from '@/shared/result';
import {
  createBackupFile,
  parseBackupFile,
  serializeBackupFile,
  type BackupError,
  type BackupFile,
} from './backup-file';

/** The composition root's `Services` satisfies this, so callers can pass it directly. */
export interface BackupDeps {
  clock: Clock;
  backups: BackupRepository;
  backupFiles: BackupStore;
}

export type ImportMode = 'replace' | 'merge';

export interface ExportResult {
  status: 'saved' | 'cancelled';
  fileName: string;
  exportedAt: number; // epoch ms
  checksum: string;
}

export interface BackupPreview {
  file: BackupFile;
  exportedAt: number; // epoch ms
  counts: { tasks: number; projects: number; labels: number }; // not deleted
  includesSecrets: boolean;
}

type Settings = BackupData['settings'];

const settingsWhere = (settings: Settings, keep: (key: string) => boolean): Settings =>
  Object.fromEntries(Object.entries(settings).filter(([key]) => keep(key)));
const withoutSecrets = (s: Settings) => settingsWhere(s, (key) => !isSecretSetting(key));
const onlySecrets = (s: Settings) => settingsWhere(s, isSecretSetting);

/** Saves every record as one JSON file. API keys stay out unless `includeSecrets` is set (spec §8). */
export async function exportBackup(
  { clock, backups, backupFiles }: BackupDeps,
  { includeSecrets = false }: { includeSecrets?: boolean } = {},
): Promise<ExportResult> {
  const now = clock.now();
  const data = await backups.readAll();
  const settings = includeSecrets ? data.settings : withoutSecrets(data.settings);
  const file = await createBackupFile({ ...data, settings }, now, includeSecrets);
  const fileName = `tempo-${format(now, 'yyyy-MM-dd')}.json`;
  const status = await backupFiles.save(fileName, serializeBackupFile(file));
  return { status, fileName, exportedAt: now, checksum: file.checksum };
}

/** Validates backup text and summarises it for the restore preview. Nothing is written. */
export async function readBackup(text: string): Promise<Result<BackupPreview, BackupError>> {
  const parsed = await parseBackupFile(text);
  if (!parsed.ok) return parsed;
  const file = parsed.value;
  const live = (rows: Base[]) => rows.filter((r) => r.deletedAt === undefined).length;
  return ok({
    file,
    exportedAt: Date.parse(file.exportedAt),
    counts: {
      tasks: live(file.data.tasks),
      projects: live(file.data.projects),
      labels: live(file.data.labels),
    },
    includesSecrets: file.includes.secrets,
  });
}

/** Shows the file picker and reads the chosen file. `undefined` when the user cancels. */
export async function openBackup({
  backupFiles,
}: Pick<BackupDeps, 'backupFiles'>): Promise<Result<BackupPreview, BackupError> | undefined> {
  const text = await backupFiles.open();
  return text === undefined ? undefined : readBackup(text);
}

/** Matches records by id and keeps the newer `updatedAt`; a tie keeps the local record. */
function mergeRecords<T extends Base>(local: T[], incoming: T[]): T[] {
  const byId = new Map(local.map((r) => [r.id, r]));
  for (const r of incoming) {
    const mine = byId.get(r.id);
    if (!mine || r.updatedAt > mine.updatedAt) byId.set(r.id, r);
  }
  return [...byId.values()];
}

/**
 * Replace: the database becomes the backup. Merge: records merge by `updatedAt`; settings keep the
 * local value and gain keys only the backup has. Either way, local API keys survive a backup that
 * excludes secrets.
 */
function restoredData(local: BackupData, file: BackupFile, mode: ImportMode): BackupData {
  const incoming = file.data;
  const incomingSettings = file.includes.secrets ? incoming.settings : withoutSecrets(incoming.settings);
  if (mode === 'replace') {
    const keptSecrets = file.includes.secrets ? {} : onlySecrets(local.settings);
    return { ...incoming, settings: { ...incomingSettings, ...keptSecrets } };
  }
  return {
    tasks: mergeRecords(local.tasks, incoming.tasks),
    blocks: mergeRecords(local.blocks, incoming.blocks),
    projects: mergeRecords(local.projects, incoming.projects),
    labels: mergeRecords(local.labels, incoming.labels),
    filters: mergeRecords(local.filters, incoming.filters),
    settings: { ...incomingSettings, ...local.settings },
  };
}

/** Writes a validated backup (from `readBackup` or `openBackup`) in one transaction. */
export async function importBackup(
  { backups }: Pick<BackupDeps, 'backups'>,
  file: BackupFile,
  mode: ImportMode,
): Promise<void> {
  // Spec §8 takes a snapshot first; snapshots arrive in iteration 2.
  await backups.replaceAll((local) => restoredData(local, file, mode));
}
