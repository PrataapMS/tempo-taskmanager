import { compareOrder, type Id, type Project, type ProjectState } from '@/domain';
import type { Unsubscribe } from './task-repository';

export interface ProjectQuery {
  state?: ProjectState;
  includeDeleted?: boolean;
}

export interface ProjectRepository {
  get(id: Id): Promise<Project | undefined>;
  list(q: ProjectQuery): Promise<Project[]>; // sorted by order
  save(p: Project): Promise<void>; // bumps updatedAt and rev
  softDelete(id: Id): Promise<void>;
  watch(q: ProjectQuery, cb: (p: Project[]) => void): Unsubscribe;
}

export const selectProjects = (rows: Project[], q: ProjectQuery): Project[] =>
  rows
    .filter(
      (p) =>
        (q.includeDeleted || p.deletedAt === undefined) && (q.state === undefined || p.state === q.state),
    )
    .sort(compareOrder);
