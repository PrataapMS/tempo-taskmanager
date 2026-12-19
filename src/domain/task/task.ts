import type { Base, Id } from '../entity';

export type Priority = 1 | 2 | 3 | 4;
export const PRIORITIES: readonly Priority[] = [1, 2, 3, 4];
export const DEFAULT_PRIORITY: Priority = 4;

export const isPriority = (value: unknown): value is Priority =>
  (PRIORITIES as readonly unknown[]).includes(value);
export type TaskStatus = 'open' | 'done' | 'dropped';
export type Complexity = 'S' | 'M' | 'L' | 'XL';

export interface Reminder {
  id: Id;
  kind: 'at' | 'before' | 'daily' | 'repeat';
  offsetMin?: number;
  time?: string;
}

export interface Task extends Base {
  title: string;
  notes?: string;
  projectId: Id | null; // null = Inbox
  parentId?: Id; // subtask
  labelIds: Id[];
  priority: Priority;
  status: TaskStatus;
  completedAt?: number;
  due?: { date: string; time?: string }; // floating local 'YYYY-MM-DD' / 'HH:mm'
  recurrence?: { rrule: string; mode: 'fixed' | 'after-completion' };
  estimateMin?: number;
  actualMin?: number;
  complexity?: Complexity;
  order: string; // fractional index for manual sorting
  reminders: Reminder[];
  localOnly?: boolean; // never send to an AI provider
}
