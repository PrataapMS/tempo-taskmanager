import { describe, expect, it } from 'vitest';
import { aLabel, aProject } from '../../../tests/support/builders';
import { FakeClock } from '../../../tests/support/fake-clock';
import {
  createInMemoryLabelRepository,
  createInMemoryProjectRepository,
  createInMemoryTaskRepository,
} from '../../../tests/support/in-memory-repositories';
import { createLabelUseCases } from './labels';
import { createProjectUseCases } from './projects';
import { createQuickAddUseCases } from './quick-add';
import { createTaskUseCases } from './tasks';

function setup() {
  const clock = new FakeClock(1000);
  const taskRepo = createInMemoryTaskRepository(clock);
  const projectRepo = createInMemoryProjectRepository(clock, [
    aProject({ id: 'home', name: 'Home' }),
    aProject({ id: 'paused', name: 'Later', state: 'paused' }),
  ]);
  const labelRepo = createInMemoryLabelRepository(clock, [aLabel({ id: 'phone', name: 'phone' })]);
  const tasks = createTaskUseCases({ tasks: taskRepo, clock, haptics: { tick: () => {} } });
  const projects = createProjectUseCases({ projects: projectRepo, tasks: taskRepo, clock });
  const labels = createLabelUseCases({ labels: labelRepo, clock });
  return { labelRepo, quickAdd: createQuickAddUseCases({ tasks, projects, labels }) };
}

describe('quick add use-case', () => {
  it('creates a task with the project, labels and priority from the line', async () => {
    const { quickAdd, labelRepo } = setup();
    const result = await quickAdd.add('Call mum #home @PHONE @family !1');
    if (!result.ok) throw new Error('expected ok');
    expect(result.value).toMatchObject({ title: 'Call mum', projectId: 'home', priority: 1 });
    expect(result.value.labelIds).toHaveLength(2);
    expect(result.value.labelIds).toContain('phone');
    const names = (await labelRepo.list({})).map((l) => l.name).sort();
    expect(names).toEqual(['family', 'phone']);
  });

  it('defaults to the Inbox and P4', async () => {
    const { quickAdd } = setup();
    const result = await quickAdd.add('  Buy milk ');
    if (!result.ok) throw new Error('expected ok');
    expect(result.value).toMatchObject({ title: 'Buy milk', projectId: null, priority: 4, labelIds: [] });
  });

  it('keeps an unknown #name in the title and files the task in the Inbox', async () => {
    const { quickAdd } = setup();
    const result = await quickAdd.add('Pay rent #Flat @bills');
    if (!result.ok) throw new Error('expected ok');
    expect(result.value).toMatchObject({ title: 'Pay rent #Flat', projectId: null });
    expect(result.value.labelIds).toHaveLength(1);
  });

  it('does not match a paused project', async () => {
    const { quickAdd } = setup();
    const result = await quickAdd.add('Read #Later');
    if (!result.ok) throw new Error('expected ok');
    expect(result.value).toMatchObject({ title: 'Read #Later', projectId: null });
  });

  it('lets the last project and priority win and drops every parsed token', async () => {
    const { quickAdd } = setup();
    const result = await quickAdd.add('A #home !3 #nowhere !2 @phone @phone');
    if (!result.ok) throw new Error('expected ok');
    expect(result.value).toMatchObject({ title: 'A #nowhere', projectId: 'home', priority: 2 });
    expect(result.value.labelIds).toEqual(['phone']);
  });

  it('refuses a line with no title, and creates no label for it', async () => {
    const { quickAdd, labelRepo } = setup();
    expect(await quickAdd.add('#home @new !1')).toEqual({ ok: false, error: 'empty-title' });
    expect(await quickAdd.add('   ')).toEqual({ ok: false, error: 'empty-title' });
    expect(await labelRepo.list({})).toHaveLength(1);
  });
});
