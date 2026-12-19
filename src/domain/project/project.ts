import type { Base } from '../entity';

export type ProjectState = 'active' | 'paused' | 'archived';

export interface Project extends Base {
  name: string;
  color: string;
  emoji?: string;
  state: ProjectState;
  order: string;
}

/** Project colours are the 8 accent names from the token palette (spec §9). */
export const PROJECT_COLORS = ['violet', 'coral', 'mint', 'sky', 'pink', 'lime', 'amber', 'red'] as const;
export type ProjectColor = (typeof PROJECT_COLORS)[number];
export const DEFAULT_PROJECT_COLOR: ProjectColor = 'violet';

export const isProjectColor = (value: string): value is ProjectColor =>
  (PROJECT_COLORS as readonly string[]).includes(value);
