import { expect, it } from 'vitest';
import {
  createInMemoryLabelRepository,
  createInMemoryProjectRepository,
  createInMemoryTaskRepository,
} from '../../../tests/support/in-memory-repositories';
import { aLabel, aProject, aTask } from '../../../tests/support/builders';
import { FakeClock } from '../../../tests/support/fake-clock';
import { createPurgeDeletedRecords, TOMBSTONE_TTL_MS } from './purge';

const DAY = 24 * 60 * 60 * 1000;

const setup = () => {
  const clock = new FakeClock(100 * DAY);
  const tasks = createInMemoryTaskRepository(clock);
  const projects = createInMemoryProjectRepository(clock);
  const labels = createInMemoryLabelRepository(clock);
  return {
    clock,
    tasks,
    projects,
    labels,
    purge: createPurgeDeletedRecords({ tasks, projects, labels, clock }),
  };
};

it('removes tasks, projects and labels deleted more than 30 days ago', async () => {
  const { clock, tasks, projects, labels, purge } = setup();
  const [t, p, l] = [aTask(), aProject(), aLabel()];
  await Promise.all([tasks.save(t), projects.save(p), labels.save(l)]);
  await Promise.all([tasks.softDelete(t.id), projects.softDelete(p.id), labels.softDelete(l.id)]);
  clock.advance(TOMBSTONE_TTL_MS + 1);

  expect(await purge()).toBe(3);
  expect(await tasks.get(t.id)).toBeUndefined();
  expect(await projects.get(p.id)).toBeUndefined();
  expect(await labels.get(l.id)).toBeUndefined();
});

it('keeps records deleted 30 days ago or less, and records that are not deleted', async () => {
  const { clock, tasks, purge } = setup();
  const live = aTask();
  const recent = aTask();
  await tasks.save(live);
  await tasks.save(recent);
  await tasks.softDelete(recent.id);
  clock.advance(TOMBSTONE_TTL_MS);

  expect(await purge()).toBe(0);
  expect(await tasks.get(live.id)).toBeDefined();
  expect(await tasks.get(recent.id)).toBeDefined();
});

it('keeps a restored record', async () => {
  const { clock, tasks, purge } = setup();
  const t = aTask();
  await tasks.save(t);
  await tasks.softDelete(t.id);
  await tasks.save(t);
  clock.advance(TOMBSTONE_TTL_MS + 1);

  expect(await purge()).toBe(0);
  expect(await tasks.list({})).toHaveLength(1);
});
