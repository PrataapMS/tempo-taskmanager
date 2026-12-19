import { describe, expect, it, vi } from 'vitest';
import type { Task } from '@/domain';
import { aTask } from '../../../tests/support/builders';
import { FakeClock } from '../../../tests/support/fake-clock';
import { createInMemoryTaskRepository } from '../../../tests/support/in-memory-repositories';
import { createUndoManager } from '../undo';
import { createTaskUseCases } from './tasks';

function setup(seed: Task[] = []) {
  const clock = new FakeClock(1000);
  const repo = createInMemoryTaskRepository(clock, seed);
  const haptics = { tick: vi.fn() };
  const undo = createUndoManager();
  return { clock, repo, haptics, undo, uc: createTaskUseCases({ tasks: repo, clock, haptics, undo }) };
}

const unwrap = <T>(r: { ok: true; value: T } | { ok: false; error: unknown }): T => {
  if (!r.ok) throw new Error(`expected ok, got ${String(r.error)}`);
  return r.value;
};

describe('task use-cases', () => {
  it('creates an open task at the end of its list, with trimmed fields', async () => {
    const { uc } = setup([aTask({ order: 'a5' })]);
    const task = unwrap(
      await uc.create({ title: '  Call bank ', notes: '  ', projectId: null, priority: 2 }),
    );
    expect(task).toMatchObject({
      title: 'Call bank',
      projectId: null,
      priority: 2,
      status: 'open',
      createdAt: 1000,
      rev: 1,
      labelIds: [],
      reminders: [],
    });
    expect(task.notes).toBeUndefined();
    expect(task.order > 'a5').toBe(true);
  });

  it('sets labels on create and update, without duplicates', async () => {
    const { uc } = setup();
    const task = unwrap(
      await uc.create({ title: 'Buy milk', projectId: null, priority: 3, labelIds: ['a', 'b', 'a'] }),
    );
    expect(task.labelIds).toEqual(['a', 'b']);
    expect(unwrap(await uc.update(task.id, { labelIds: ['c'] })).labelIds).toEqual(['c']);
    expect(unwrap(await uc.update(task.id, { title: 'Buy oat milk' })).labelIds).toEqual(['c']);
    expect(unwrap(await uc.update(task.id, { labelIds: [] })).labelIds).toEqual([]);
  });

  it('rejects an empty title on create and update', async () => {
    const existing = aTask();
    const { uc } = setup([existing]);
    expect(await uc.create({ title: '   ', projectId: null, priority: 4 })).toEqual({
      ok: false,
      error: 'empty-title',
    });
    expect(await uc.update(existing.id, { title: ' ' })).toEqual({ ok: false, error: 'empty-title' });
  });

  it('updates fields and moves the task to the end of its new project', async () => {
    const existing = aTask({ order: 'a0' });
    const { uc } = setup([existing, aTask({ projectId: 'p1', order: 'a9' })]);
    const task = unwrap(
      await uc.update(existing.id, { notes: 'ask about fees', projectId: 'p1', priority: 1 }),
    );
    expect(task).toMatchObject({ notes: 'ask about fees', projectId: 'p1', priority: 1, rev: 1 });
    expect(task.order > 'a9').toBe(true);
  });

  it('completes with a haptic tick and uncompletes', async () => {
    const existing = aTask();
    const { uc, clock, haptics } = setup([existing]);
    clock.set(5000);
    expect(unwrap(await uc.complete(existing.id))).toMatchObject({ status: 'done', completedAt: 5000 });
    expect(haptics.tick).toHaveBeenCalledOnce();
    await uc.complete(existing.id);
    expect(haptics.tick).toHaveBeenCalledOnce();
    const reopened = unwrap(await uc.uncomplete(existing.id));
    expect(reopened.status).toBe('open');
    expect(reopened.completedAt).toBeUndefined();
  });

  it('soft deletes and restores', async () => {
    const existing = aTask();
    const { uc, repo } = setup([existing]);
    await uc.remove(existing.id);
    expect(await uc.get(existing.id)).toBeUndefined();
    expect((await repo.get(existing.id))?.deletedAt).toBe(1000);
    expect(await uc.complete(existing.id)).toEqual({ ok: false, error: 'not-found' });
    unwrap(await uc.restore(existing.id));
    expect(await uc.get(existing.id)).toMatchObject({ id: existing.id, deletedAt: undefined });
  });

  it('undoes a completion', async () => {
    const existing = aTask();
    const { uc, undo } = setup([existing]);
    unwrap(await uc.complete(existing.id));
    await undo.undo();
    expect(await uc.get(existing.id)).toMatchObject({ status: 'open', completedAt: undefined });
  });

  it('undoes a delete', async () => {
    const existing = aTask();
    const { uc, undo } = setup([existing]);
    await uc.remove(existing.id);
    await undo.undo();
    expect(await uc.get(existing.id)).toMatchObject({ id: existing.id });
  });

  describe('move', () => {
    const titles = async (repo: ReturnType<typeof setup>['repo'], q = {}) =>
      (await repo.list({ topLevel: true, ...q })).map((t) => t.title);

    it('reorders by writing only the moved task', async () => {
      const a = aTask({ title: 'A', order: 'a0' });
      const b = aTask({ title: 'B', order: 'a1' });
      const c = aTask({ title: 'C', order: 'a2' });
      const { uc, repo } = setup([a, b, c]);

      unwrap(await uc.move(c.id, null));
      expect(await titles(repo)).toEqual(['C', 'A', 'B']);
      unwrap(await uc.move(c.id, a.id));
      expect(await titles(repo)).toEqual(['A', 'C', 'B']);
      unwrap(await uc.move(a.id, b.id));
      expect(await titles(repo)).toEqual(['C', 'B', 'A']);

      expect((await repo.get(b.id))?.rev).toBe(0);
      expect(await uc.move(a.id, 'nope')).toEqual({ ok: false, error: 'not-found' });
      expect(await uc.move('nope', null)).toEqual({ ok: false, error: 'not-found' });
    });

    it('moves among the siblings of its own project only', async () => {
      const a = aTask({ title: 'A', order: 'a0', projectId: 'p' });
      const b = aTask({ title: 'B', order: 'a1', projectId: 'p' });
      const inbox = aTask({ title: 'Inbox', order: 'a0' });
      const { uc, repo } = setup([a, b, inbox]);
      unwrap(await uc.move(b.id, null));
      expect(await titles(repo, { projectId: 'p' })).toEqual(['B', 'A']);
      expect(await uc.move(b.id, inbox.id)).toEqual({ ok: false, error: 'not-found' });
    });

    it('undoes a reorder, and leaves a task deleted since', async () => {
      const a = aTask({ title: 'A', order: 'a0' });
      const b = aTask({ title: 'B', order: 'a1' });
      const c = aTask({ title: 'C', order: 'a2' });
      const { uc, repo, undo } = setup([a, b, c]);
      unwrap(await uc.move(c.id, null));
      expect(await titles(repo)).toEqual(['C', 'A', 'B']);
      await undo.undo();
      expect(await titles(repo)).toEqual(['A', 'B', 'C']);

      unwrap(await uc.move(c.id, null));
      await repo.softDelete(c.id);
      await undo.undo();
      expect((await repo.get(c.id))?.deletedAt).toBeDefined();
    });

    it('reorders subtasks within their parent', async () => {
      const parent = aTask({ order: 'a0' });
      const s1 = aTask({ title: 'S1', parentId: parent.id, order: 'a0' });
      const s2 = aTask({ title: 'S2', parentId: parent.id, order: 'a1' });
      const { uc, repo } = setup([parent, s1, s2]);
      unwrap(await uc.move(s2.id, null));
      expect((await repo.list({ parentId: parent.id })).map((t) => t.title)).toEqual(['S2', 'S1']);
    });
  });

  it('offers no undo for what did not change', async () => {
    const done = aTask({ status: 'done' });
    const { uc, undo } = setup([done]);
    const seen: (string | undefined)[] = [];
    undo.watch((latest) => seen.push(latest?.kind));
    await uc.complete(done.id);
    await uc.remove('nope');
    await uc.uncomplete(done.id);
    expect(seen).toEqual([undefined]);
  });

  it('reports a missing task', async () => {
    const { uc } = setup();
    expect(await uc.update('nope', { title: 'x' })).toEqual({ ok: false, error: 'not-found' });
    expect(await uc.restore('nope')).toEqual({ ok: false, error: 'not-found' });
  });

  it('watches tasks through the repository', async () => {
    const { uc } = setup([aTask({ title: 'Inbox task' }), aTask({ projectId: 'p1' })]);
    const seen = await new Promise<Task[]>((resolve) => {
      const stop = uc.watch({ projectId: null }, (tasks) => {
        stop();
        resolve(tasks);
      });
    });
    expect(seen.map((t) => t.title)).toEqual(['Inbox task']);
  });

  describe('subtasks', () => {
    it('adds subtasks at the end, in the parent project, one level deep', async () => {
      const parent = aTask({ projectId: 'p1' });
      const { uc } = setup([parent]);
      const first = unwrap(await uc.addSubtask(parent.id, '  Buy milk '));
      const second = unwrap(await uc.addSubtask(parent.id, 'Buy eggs'));
      expect(first).toMatchObject({
        title: 'Buy milk',
        parentId: parent.id,
        projectId: 'p1',
        status: 'open',
      });
      expect(second.order > first.order).toBe(true);
      expect(await uc.addSubtask(first.id, 'Nested')).toEqual({ ok: false, error: 'not-top-level' });
      expect(await uc.addSubtask(parent.id, '  ')).toEqual({ ok: false, error: 'empty-title' });
      expect(await uc.addSubtask('nope', 'x')).toEqual({ ok: false, error: 'not-found' });
    });

    it('reports progress per parent, leaving out deleted subtasks', async () => {
      const parent = aTask();
      const other = aTask();
      const { uc } = setup([parent, other]);
      const a = unwrap(await uc.addSubtask(parent.id, 'a'));
      const b = unwrap(await uc.addSubtask(parent.id, 'b'));
      const c = unwrap(await uc.addSubtask(parent.id, 'c'));
      await uc.complete(a.id);
      await uc.remove(c.id);
      const progress = await new Promise<Record<string, unknown>>((resolve) => {
        const stop = uc.watchProgress((value) => {
          stop();
          resolve(value);
        });
      });
      expect(progress).toEqual({ [parent.id]: { done: 1, total: 2 } });
      expect(b.parentId).toBe(parent.id);
    });

    it('moves subtasks with the parent to another project', async () => {
      const parent = aTask();
      const { uc, repo } = setup([parent]);
      const sub = unwrap(await uc.addSubtask(parent.id, 'a'));
      unwrap(await uc.update(parent.id, { projectId: 'p2' }));
      expect((await repo.get(sub.id))?.projectId).toBe('p2');
    });

    it('deletes and restores subtasks with the parent, leaving earlier deletions alone', async () => {
      const parent = aTask();
      const { uc, repo, clock } = setup([parent]);
      const early = unwrap(await uc.addSubtask(parent.id, 'early'));
      const kept = unwrap(await uc.addSubtask(parent.id, 'kept'));
      await uc.remove(early.id);
      clock.set(2000);
      await uc.remove(parent.id);
      expect((await repo.get(kept.id))?.deletedAt).toBe(2000);
      clock.set(3000);
      unwrap(await uc.restore(parent.id));
      expect(await uc.get(kept.id)).toBeDefined();
      expect(await uc.get(early.id)).toBeUndefined();
    });
  });
});
