import { describe, expect, it, vi } from 'vitest';
import type { LabelRepository, ProjectRepository, TaskRepository } from '@/application/ports';
import { orderBetween } from '@/domain';
import { FakeClock } from './fake-clock';
import { aLabel, aProject, aTask } from './builders';

export interface Repositories {
  tasks: TaskRepository;
  projects: ProjectRepository;
  labels: LabelRepository;
}

/** The behaviour every repository implementation shares: Dexie and the in-memory fakes. */
export function repositoryContract(name: string, create: (clock: FakeClock) => Repositories) {
  const setup = () => {
    const clock = new FakeClock(1_000);
    return { clock, ...create(clock) };
  };

  describe(`${name} repositories`, () => {
    it('saves a new record with rev 1 and updatedAt from the clock', async () => {
      const { tasks } = setup();
      const t = aTask({ createdAt: 5 });
      await tasks.save(t);
      expect(await tasks.get(t.id)).toEqual({ ...t, createdAt: 5, updatedAt: 1_000, rev: 1 });
    });

    it('bumps rev and updatedAt on every write, from the stored rev', async () => {
      const { clock, tasks } = setup();
      const t = aTask();
      await tasks.save(t);
      clock.advance(10);
      await tasks.save({ ...t, title: 'Renamed' }); // a stale copy still advances rev
      expect(await tasks.get(t.id)).toMatchObject({ title: 'Renamed', rev: 2, updatedAt: 1_010 });
    });

    it('soft deletes: sets deletedAt, bumps rev, hides the record from lists', async () => {
      const { clock, tasks } = setup();
      const t = aTask();
      await tasks.save(t);
      clock.advance(5);
      await tasks.softDelete(t.id);
      expect(await tasks.get(t.id)).toMatchObject({ deletedAt: 1_005, updatedAt: 1_005, rev: 2 });
      expect(await tasks.list({})).toEqual([]);
      expect((await tasks.list({ includeDeleted: true })).map((x) => x.id)).toEqual([t.id]);
    });

    it('ignores deleting a missing or already deleted record', async () => {
      const { clock, tasks } = setup();
      const t = aTask();
      await tasks.save(t);
      await tasks.softDelete(t.id);
      clock.advance(5);
      await tasks.softDelete(t.id);
      await tasks.softDelete('missing');
      expect(await tasks.get(t.id)).toMatchObject({ deletedAt: 1_000, rev: 2 });
      expect(await tasks.get('missing')).toBeUndefined();
    });

    it('purges only records deleted before the cutoff, for good', async () => {
      const { clock, tasks, projects, labels } = setup();
      const [old, recent, live] = [aTask(), aTask(), aTask()];
      for (const t of [old, recent, live]) await tasks.save(t);
      await tasks.softDelete(old.id); // deletedAt 1_000
      clock.advance(100);
      await tasks.softDelete(recent.id); // deletedAt 1_100

      expect(await tasks.purgeDeletedBefore(1_100)).toBe(1);
      expect(await tasks.get(old.id)).toBeUndefined();
      expect(await tasks.get(recent.id)).toBeDefined();
      expect(await tasks.get(live.id)).toBeDefined();
      expect(await tasks.purgeDeletedBefore(1_100)).toBe(0);

      const [p, l] = [aProject(), aLabel()];
      await projects.save(p);
      await labels.save(l);
      await projects.softDelete(p.id);
      await labels.softDelete(l.id);
      expect(await projects.purgeDeletedBefore(2_000)).toBe(1);
      expect(await labels.purgeDeletedBefore(2_000)).toBe(1);
      expect(await projects.get(p.id)).toBeUndefined();
      expect(await labels.get(l.id)).toBeUndefined();
    });

    it('restores a deleted record by saving it without deletedAt', async () => {
      const { tasks } = setup();
      const t = aTask();
      await tasks.save(t);
      await tasks.softDelete(t.id);
      await tasks.save(t);
      expect(await tasks.list({})).toHaveLength(1);
    });

    it('filters tasks by status, project, Inbox and parent, sorted by order', async () => {
      const { tasks } = setup();
      const second = orderBetween('a0', 'a2');
      const inbox = aTask({ title: 'inbox' });
      const work = aTask({ title: 'work', projectId: 'p1', order: second });
      const workFirst = aTask({ title: 'work first', projectId: 'p1' });
      const done = aTask({ title: 'done', projectId: 'p1', status: 'done' });
      const sub = aTask({ title: 'sub', projectId: 'p1', parentId: work.id, order: 'a2' });
      for (const t of [inbox, work, workFirst, done, sub]) await tasks.save(t);

      const titles = async (q: Parameters<TaskRepository['list']>[0]) =>
        (await tasks.list(q)).map((t) => t.title);
      expect(await titles({ projectId: null })).toEqual(['inbox']);
      expect(await titles({ projectId: 'p1', status: 'open' })).toEqual(['work first', 'work', 'sub']);
      expect(await titles({ projectId: 'p1' })).toHaveLength(4);
      expect(await titles({ status: 'done' })).toEqual(['done']);
      expect(await titles({ parentId: work.id })).toEqual(['sub']);
      const topLevel = await titles({ projectId: 'p1', topLevel: true });
      expect(topLevel).toHaveLength(3);
      expect(topLevel).not.toContain('sub');
    });

    it('filters projects by state and sorts them by order', async () => {
      const { projects } = setup();
      await projects.save(aProject({ name: 'B', order: 'a1' }));
      await projects.save(aProject({ name: 'A', order: 'a0' }));
      await projects.save(aProject({ name: 'Old', state: 'archived' }));
      expect((await projects.list({ state: 'active' })).map((p) => p.name)).toEqual(['A', 'B']);
      expect(await projects.list({})).toHaveLength(3);
    });

    it('sorts labels by name, ignoring case', async () => {
      const { labels } = setup();
      for (const name of ['work', 'Errands', 'home']) await labels.save(aLabel({ name }));
      expect((await labels.list({})).map((l) => l.name)).toEqual(['Errands', 'home', 'work']);
    });

    it('watch emits the current result, then every change, until unsubscribed', async () => {
      const { tasks } = setup();
      const cb = vi.fn();
      const stop = tasks.watch({ status: 'open' }, cb);
      await vi.waitFor(() => expect(cb).toHaveBeenLastCalledWith([]));

      const t = aTask();
      await tasks.save(t);
      await vi.waitFor(() => expect(cb.mock.lastCall?.[0]).toHaveLength(1));

      await tasks.softDelete(t.id);
      await vi.waitFor(() => expect(cb).toHaveBeenLastCalledWith([]));

      stop();
      const calls = cb.mock.calls.length;
      await tasks.save(aTask());
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(cb).toHaveBeenCalledTimes(calls);
    });
  });
}
