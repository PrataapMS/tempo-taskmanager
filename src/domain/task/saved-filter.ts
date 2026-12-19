import type { Base } from '../entity';

export interface SavedFilter extends Base {
  name: string;
  query: string;
  icon?: string;
}
