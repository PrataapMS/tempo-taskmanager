import { orderAfter, orderBetween, type Id, type Priority, type Task } from '@/domain';
import { newId } from '@/shared/ids';
import { err, ok, type Result } from '@/shared/result';
import type { Clock, Haptics, TaskQuery, TaskRepository, Unsubscribe } from '../ports';
import type { UndoManager } from '../undo';

/** The fields the task editor sets. Subtasks are added by their own use-case, `addSubtask`. */
export interface TaskDraft {
  title: string;
  notes?: string;
  projectId: Id | null;
  priority: Priority;
  /** Ids of labels; none when left out. */
  labelIds?: Id[];
}

export type TaskError = 'empty-title' | 'not-found' | 'not-top-level';

/** Subtasks of one task that are done, out of all its live subtasks. */
export interface SubtaskProgress {
  done: number;
  total: number;
}

export interface TaskUseCases {
  watch(q: TaskQuery, cb: (tasks: Task[]) => void): Unsubscribe;
  /** Undefined for a missing or deleted task. */
  get(id: Id): Promise<Task | undefined>;
  create(draft: TaskDraft): Promise<Result<Task, TaskError>>;
  /**
   * Adds a subtask at the end of the parent's subtasks, in the parent's project. Subtasks go one
   * level deep: a subtask cannot have subtasks.
   */
  addSubtask(parentId: Id, title: string): Promise<Result<Task, TaskError>>;
  /** Progress per parent task (only parents with at least one subtask), kept up to date. */
  watchProgress(cb: (progress: Record<Id, SubtaskProgress>) => void): Unsubscribe;
  update(id: Id, changes: Partial<TaskDraft>): Promise<Result<Task, TaskError>>;
  complete(id: Id): Promise<Result<Task, TaskError>>;
  uncomplete(id: Id): Promise<Result<Task, TaskError>>;
  /**
   * Places the task right after `afterId` among its siblings (same project and level), or first when
   * it is null. Writes only this task and registers an undo that restores the old key.
   */
  move(id: Id, afterId: Id | null): Promise<Result<Task, TaskError>>;
  /** Soft deletes the task together with its subtasks. */
  remove(id: Id): Promise<void>;
  /** Restores the task and the subtasks that were deleted with it. */
  restore(id: Id): Promise<Result<Task, TaskError>>;
}

export interface TaskDeps {
  tasks: TaskRepository;
  clock: Clock;
  haptics: Haptics;
  /** Complete and delete register an undo here (spec §3, Command). */
  undo?: UndoManager;
}

export function createTaskUseCases({ tasks, clock, haptics, undo }: TaskDeps): TaskUseCases {
  const live = async (id: Id) => {
    const task = await tasks.get(id);
    return task && task.deletedAt === undefined ? task : undefined;
  };

  // Deleted tasks count too, so a restored task never shares an order key with a new one.
  const orderAtEnd = async (projectId: Id | null) => {
    const siblings = await tasks.list({ projectId, topLevel: true, includeDeleted: true });
    return orderBetween(siblings.at(-1)?.order ?? null, null);
  };

  const subtasksOf = (parentId: Id, includeDeleted = false) => tasks.list({ parentId, includeDeleted });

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

  const uc: TaskUseCases = {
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

    async addSubtask(parentId, title) {
      const parent = await live(parentId);
      if (!parent) return err('not-found');
      if (parent.parentId !== undefined) return err('not-top-level');
      const name = title.trim();
      if (!name) return err('empty-title');
      const siblings = await subtasksOf(parentId, true);
      const now = clock.now();
      return write({
        id: newId(),
        createdAt: now,
        updatedAt: now,
        rev: 0,
        title: name,
        projectId: parent.projectId,
        parentId,
        labelIds: [],
        priority: 4,
        status: 'open',
        order: orderBetween(siblings.at(-1)?.order ?? null, null),
        reminders: [],
      });
    },

    watchProgress: (cb) =>
      tasks.watch({}, (rows) => {
        const progress: Record<Id, SubtaskProgress> = {};
        for (const row of rows) {
          if (row.parentId === undefined) continue;
          const entry = (progress[row.parentId] ??= { done: 0, total: 0 });
          entry.total += 1;
          if (row.status === 'done') entry.done += 1;
        }
        cb(progress);
      }),

    async update(id, changes) {
      const task = await live(id);
      if (!task) return err('not-found');
      const fields = clean(changes);
      if (fields.title === '') return err('empty-title');
      if (task.parentId !== undefined) delete fields.projectId; // a subtask stays in its parent's project
      const next: Task = { ...task, ...fields };
      if (fields.projectId !== undefined && fields.projectId !== task.projectId) {
        next.order = await orderAtEnd(fields.projectId);
      }
      const result = await write(next);
      // Subtasks stay in their parent's project.
      if (result.ok && next.projectId !== task.projectId) {
        for (const sub of await subtasksOf(id)) await tasks.save({ ...sub, projectId: next.projectId });
      }
      return result;
    },

    async complete(id) {
      const task = await live(id);
      if (!task) return err('not-found');
      if (task.status === 'done') return ok(task);
      haptics.tick(); // spec §9: completing gives a small haptic tick
      const result = await write({ ...task, status: 'done', completedAt: clock.now() });
      if (result.ok) {
        undo?.push({ kind: 'task.completed', undo: async () => void (await uc.uncomplete(id)) });
      }
      return result;
    },

    async uncomplete(id) {
      const task = await live(id);
      if (!task) return err('not-found');
      if (task.status === 'open') return ok(task);
      return write({ ...task, status: 'open', completedAt: undefined });
    },

    async move(id, afterId) {
      const task = await live(id);
      if (!task) return err('not-found');
      const siblings = await tasks.list(
        task.parentId === undefined
          ? { projectId: task.projectId, topLevel: true, includeDeleted: true }
          : { parentId: task.parentId, includeDeleted: true },
      );
      const order = orderAfter(
        siblings.filter((s) => s.id !== id),
        afterId,
      );
      if (order === undefined) return err('not-found');
      const result = await write({ ...task, order });
      if (result.ok) {
        undo?.push({
          kind: 'task.moved',
          undo: async () => {
            const current = await live(id);
            if (current) await write({ ...current, order: task.order });
          },
        });
      }
      return result;
    },

    async remove(id) {
      const task = await live(id);
      if (!task) return;
      // One shared deletedAt marks the subtasks that go with the task, so restore brings back exactly
      // those. Subtasks first: if this stops halfway, no live subtask has a deleted parent.
      const deletedAt = clock.now();
      for (const sub of await subtasksOf(id)) await tasks.save({ ...sub, deletedAt });
      await tasks.save({ ...task, deletedAt });
      undo?.push({ kind: 'task.deleted', undo: async () => void (await uc.restore(id)) });
    },

    async restore(id) {
      const task = await tasks.get(id);
      if (!task) return err('not-found');
      if (task.deletedAt !== undefined) {
        for (const sub of await subtasksOf(id, true)) {
          if (sub.deletedAt === task.deletedAt) await tasks.save({ ...sub, deletedAt: undefined });
        }
      }
      return write({ ...task, deletedAt: undefined });
    },
  };
  return uc;
}
