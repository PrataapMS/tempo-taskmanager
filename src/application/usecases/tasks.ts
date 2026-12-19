import { orderBetween, type Id, type Priority, type Task } from '@/domain';
import { newId } from '@/shared/ids';
import { err, ok, type Result } from '@/shared/result';
import type { Clock, Haptics, TaskQuery, TaskRepository, Unsubscribe } from '../ports';

/** The fields the task editor sets. Subtasks (#7) are added by their own use-case. */
export interface TaskDraft {
  title: string;
  notes?: string;
  projectId: Id | null;
  priority: Priority;
  /** Ids of labels; none when left out. */
  labelIds?: Id[];
}

export type TaskError = 'empty-title' | 'not-found';

export interface TaskUseCases {
  watch(q: TaskQuery, cb: (tasks: Task[]) => void): Unsubscribe;
  /** Undefined for a missing or deleted task. */
  get(id: Id): Promise<Task | undefined>;
  create(draft: TaskDraft): Promise<Result<Task, TaskError>>;
  update(id: Id, changes: Partial<TaskDraft>): Promise<Result<Task, TaskError>>;
  complete(id: Id): Promise<Result<Task, TaskError>>;
  uncomplete(id: Id): Promise<Result<Task, TaskError>>;
  remove(id: Id): Promise<void>;
  restore(id: Id): Promise<Result<Task, TaskError>>;
}

export interface TaskDeps {
  tasks: TaskRepository;
  clock: Clock;
  haptics: Haptics;
}

export function createTaskUseCases({ tasks, clock, haptics }: TaskDeps): TaskUseCases {
  const live = async (id: Id) => {
    const task = await tasks.get(id);
    return task && task.deletedAt === undefined ? task : undefined;
  };

  // Deleted tasks count too, so a restored task never shares an order key with a new one.
  const orderAtEnd = async (projectId: Id | null) => {
    const siblings = await tasks.list({ projectId, includeDeleted: true });
    return orderBetween(siblings.at(-1)?.order ?? null, null);
  };

  const write = async (task: Task): Promise<Result<Task, TaskError>> => {
    await tasks.save(task);
    const saved = await tasks.get(task.id);
    return saved ? ok(saved) : err('not-found');
  };

  const clean = (changes: Partial<TaskDraft>) => {
    const out = { ...changes };
    if (out.title !== undefined) out.title = out.title.trim();
    if (out.notes !== undefined) out.notes = out.notes.trim() || undefined;
    if (out.labelIds !== undefined) out.labelIds = [...new Set(out.labelIds)];
    return out;
  };

  return {
    watch: (q, cb) => tasks.watch(q, cb),
    get: live,

    async create(draft) {
      const fields = clean(draft) as TaskDraft;
      if (!fields.title) return err('empty-title');
      const now = clock.now();
      return write({
        id: newId(),
        createdAt: now,
        updatedAt: now,
        rev: 0,
        title: fields.title,
        notes: fields.notes,
        projectId: fields.projectId,
        labelIds: fields.labelIds ?? [],
        priority: fields.priority,
        status: 'open',
        order: await orderAtEnd(fields.projectId),
        reminders: [],
      });
    },

    async update(id, changes) {
      const task = await live(id);
      if (!task) return err('not-found');
      const fields = clean(changes);
      if (fields.title === '') return err('empty-title');
      const next: Task = { ...task, ...fields };
      if (fields.projectId !== undefined && fields.projectId !== task.projectId) {
        next.order = await orderAtEnd(fields.projectId);
      }
      return write(next);
    },

    async complete(id) {
      const task = await live(id);
      if (!task) return err('not-found');
      if (task.status === 'done') return ok(task);
      haptics.tick(); // spec §9: completing gives a small haptic tick
      return write({ ...task, status: 'done', completedAt: clock.now() });
    },

    async uncomplete(id) {
      const task = await live(id);
      if (!task) return err('not-found');
      if (task.status === 'open') return ok(task);
      return write({ ...task, status: 'open', completedAt: undefined });
    },

    remove: (id) => tasks.softDelete(id),

    async restore(id) {
      const task = await tasks.get(id);
      if (!task) return err('not-found');
      return write({ ...task, deletedAt: undefined });
    },
  };
}
