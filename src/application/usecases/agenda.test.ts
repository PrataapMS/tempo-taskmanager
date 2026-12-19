import { describe, expect, it } from 'vitest';
import { aProject, aTask } from '../../../tests/support/builders';
import { FakeClock } from '../../../tests/support/fake-clock';
import {
  createInMemoryProjectRepository,
  createInMemoryTaskRepository,
} from '../../../tests/support/in-memory-repositories';
import { createAgendaUseCases, type AgendaSnapshot } from './agenda';

describe('agenda use-cases', () => {
  it("gives today's local date from the clock", () => {
    const clock = new FakeClock(new Date(2026, 11, 19, 23, 30).getTime());
    const agenda = createAgendaUseCases({
      tasks: createInMemoryTaskRepository(clock),
      projects: createInMemoryProjectRepository(clock),
      clock,
    });
    expect(agenda.today()).toBe('2026-12-19');
  });

  it('emits live tasks with live projects once both have loaded, and on every change', async () => {
    const clock = new FakeClock(1000);
    const project = aProject({ name: 'Home' });
    const tasks = createInMemoryTaskRepository(clock, [aTask({ title: 'A' }), aTask({ deletedAt: 1 })]);
    const projects = createInMemoryProjectRepository(clock, [project, aProject({ deletedAt: 1 })]);
    const agenda = createAgendaUseCases({ tasks, projects, clock });

    const seen: AgendaSnapshot[] = [];
    const stop = agenda.watch((s) => seen.push(s));
    await Promise.resolve();
    await Promise.resolve();
    expect(seen).toHaveLength(1);
    expect(seen[0]!.tasks.map((t) => t.title)).toEqual(['A']);
    expect([...seen[0]!.projects.values()].map((p) => p.name)).toEqual(['Home']);

    await tasks.save(aTask({ title: 'B', order: 'a1' }));
    await Promise.resolve();
    expect(seen.at(-1)!.tasks.map((t) => t.title)).toEqual(['A', 'B']);

    stop();
    await tasks.save(aTask({ title: 'C', order: 'a2' }));
    await Promise.resolve();
    expect(seen.at(-1)!.tasks).toHaveLength(2);
  });
});
