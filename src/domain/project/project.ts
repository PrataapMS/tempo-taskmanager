import type { Base } from '../entity';

export type ProjectState = 'active' | 'paused' | 'archived';

export interface Project extends Base {
  name: string;
  color: string;
  emoji?: string;
  state: ProjectState;
  order: string;
}
