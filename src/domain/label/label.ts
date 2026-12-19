import type { Base } from '../entity';

export interface Label extends Base {
  name: string;
  color?: string;
}
