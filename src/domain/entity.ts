import type { Id } from '@/shared/ids';

export type { Id };

/** Sync-ready fields on every record (spec §4). */
export interface Base {
  id: Id;
  createdAt: number; // epoch ms
  updatedAt: number; // epoch ms
  rev: number; // +1 on every write
  deletedAt?: number; // soft delete (tombstone)
}
