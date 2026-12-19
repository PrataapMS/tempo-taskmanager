import type { Id, Label } from '@/domain';
import type { Unsubscribe } from './task-repository';

export interface LabelQuery {
  includeDeleted?: boolean;
}

export interface LabelRepository {
  get(id: Id): Promise<Label | undefined>;
  list(q: LabelQuery): Promise<Label[]>; // sorted by name
  save(l: Label): Promise<void>; // bumps updatedAt and rev
  softDelete(id: Id): Promise<void>;
  /** Hard deletes records soft deleted before `cutoff` (epoch ms); returns how many. */
  purgeDeletedBefore(cutoff: number): Promise<number>;
  watch(q: LabelQuery, cb: (l: Label[]) => void): Unsubscribe;
}

export const selectLabels = (rows: Label[], q: LabelQuery): Label[] =>
  rows
    .filter((l) => q.includeDeleted || l.deletedAt === undefined)
    .sort(
      (a, b) =>
        a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }) ||
        (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
    );
