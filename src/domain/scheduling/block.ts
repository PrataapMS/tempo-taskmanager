import type { Base, Id } from '../entity';

/** A planned work session; start and end are epoch ms. */
export interface Block extends Base {
  taskId: Id;
  start: number;
  end: number;
  state: 'proposed' | 'accepted' | 'done' | 'skipped';
  source: 'user' | 'planner';
}
