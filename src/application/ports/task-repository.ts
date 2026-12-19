import { compareOrder, type Id, type Task, type TaskStatus } from '@/domain';

export type Unsubscribe = () => void;

/** Unset fields match everything. `projectId: null` is the Inbox. Deleted tasks are hidden by default. */
export interface TaskQuery {
  status?: TaskStatus;
  projectId?: Id | null;
  parentId?: Id;
  /** Only tasks that are not subtasks. */
  topLevel?: boolean;
  includeDeleted?: boolean;
}

/** Only repositories write to the database (spec §4). */
export interface TaskRepository {
  get(id: Id): Promise<Task | undefined>;
  list(q: TaskQuery): Promise<Task[]>; // sorted by order
  save(t: Task): Promise<void>; // bumps updatedAt and rev
  softDelete(id: Id): Promise<void>;
  /** Hard deletes records soft deleted before `cutoff` (epoch ms); returns how many. */
  purgeDeletedBefore(cutoff: number): Promise<number>;
  watch(q: TaskQuery, cb: (t: Task[]) => void): Unsubscribe;
}

/** The query semantics every TaskRepository implementation shares: filter, then sort by order. */
export const selectTasks = (rows: Task[], q: TaskQuery): Task[] =>
  rows
    .filter(
      (t) =>
        (q.includeDeleted || t.deletedAt === undefined) &&
        (q.status === undefined || t.status === q.status) &&
        (q.projectId === undefined || t.projectId === q.projectId) &&
        (q.parentId === undefined || t.parentId === q.parentId) &&
        (!q.topLevel || t.parentId === undefined),
    )
    .sort(compareOrder);
