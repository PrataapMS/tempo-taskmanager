import type { Block, Label, Project, SavedFilter, Task } from '@/domain';

/** Everything a backup holds (spec §8), tombstones included. Snapshots are not part of it. */
export interface BackupData {
  tasks: Task[];
  blocks: Block[];
  projects: Project[];
  labels: Label[];
  filters: SavedFilter[];
  settings: Record<string, unknown>;
}

/** Settings under this prefix (API keys) stay out of a backup unless the user includes secrets. */
export const SECRET_SETTING_PREFIX = 'secret.';

export const isSecretSetting = (key: string): boolean => key.startsWith(SECRET_SETTING_PREFIX);

/**
 * Whole-database read and write for backup and restore. Unlike the other repositories it writes
 * records exactly as given, without bumping `updatedAt` or `rev`, so a restored backup keeps its
 * checksum and Merge can compare `updatedAt` across devices.
 */
export interface BackupRepository {
  readAll(): Promise<BackupData>;
  /** One transaction: `build` gets the current data and returns what the database holds afterwards. */
  replaceAll(build: (current: BackupData) => BackupData): Promise<void>;
}
