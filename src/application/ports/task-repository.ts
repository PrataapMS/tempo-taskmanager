import type { Id, Task, TaskStatus } from '@/domain';

export type Unsubscribe = () => void;

export interface TaskQuery {
  status?: TaskStatus;
  projectId?: Id | null;
  parentId?: Id;
  includeDeleted?: boolean;
}

/** Only repositories write to the database (spec §4). */
export interface TaskRepository {
  get(id: Id): Promise<Task | undefined>;
  list(q: TaskQuery): Promise<Task[]>;
  save(t: Task): Promise<void>; // bumps updatedAt and rev
  softDelete(id: Id): Promise<void>;
  watch(q: TaskQuery, cb: (t: Task[]) => void): Unsubscribe;
}
