import type { Id, Project, ProjectState } from '@/domain';
import type { Unsubscribe } from './task-repository';

export interface ProjectQuery {
  state?: ProjectState;
  includeDeleted?: boolean;
}

export interface ProjectRepository {
  get(id: Id): Promise<Project | undefined>;
  list(q: ProjectQuery): Promise<Project[]>;
  save(p: Project): Promise<void>; // bumps updatedAt and rev
  softDelete(id: Id): Promise<void>;
  watch(q: ProjectQuery, cb: (p: Project[]) => void): Unsubscribe;
}
