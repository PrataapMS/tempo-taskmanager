import Dexie, { type Table } from 'dexie';
import type { Block, Id, Label, Project, SavedFilter, Task } from '@/domain';

export interface SnapshotRow {
  id: Id;
  takenAt: number;
  reason: 'daily' | 'weekly' | 'pre-migration' | 'pre-import' | 'pre-restore';
  data: Blob; // compressed backup file
}

export interface SettingRow {
  key: string;
  value: unknown;
}

export const DB_NAME = 'tempo';

/**
 * Tables and indexes from spec §4. Never edit a released version: add `this.version(n + 1)`
 * with an explicit `.upgrade()` and a fixture test from the previous release.
 */
export class TempoDb extends Dexie {
  tasks!: Table<Task, Id>;
  blocks!: Table<Block, Id>;
  projects!: Table<Project, Id>;
  labels!: Table<Label, Id>;
  filters!: Table<SavedFilter, Id>;
  snapshots!: Table<SnapshotRow, Id>;
  settings!: Table<SettingRow, string>;

  constructor(name: string = DB_NAME) {
    super(name);
    this.version(1).stores({
      tasks: 'id, [status+due.date], [projectId+status], parentId, updatedAt',
      blocks: 'id, start, taskId, state',
      projects: 'id, state',
      labels: 'id, name',
      filters: 'id, name',
      snapshots: 'id, takenAt',
      settings: 'key',
    });
  }
}
