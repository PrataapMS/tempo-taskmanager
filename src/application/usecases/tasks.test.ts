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
});
