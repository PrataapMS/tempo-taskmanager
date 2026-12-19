import type { Id } from '@/domain';

export interface ScheduledReminder {
  id: Id;
  taskId: Id;
  at: number; // epoch ms
  title: string;
  body?: string;
}

/** Implemented by WebNotifier (iteration 2) and CapacitorNotifier (iteration 6), spec §7. */
export interface Notifier {
  permission(): Promise<'granted' | 'denied' | 'prompt'>;
  request(): Promise<'granted' | 'denied'>;
  sync(items: ScheduledReminder[]): Promise<void>; // replace the whole schedule
  cancel(id: Id): Promise<void>;
}
