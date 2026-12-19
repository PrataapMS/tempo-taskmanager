import { fireEvent, render, screen, waitFor, within } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { createLabelUseCases } from '@/application/usecases/labels';
import { createProjectUseCases } from '@/application/usecases/projects';
import { createQuickAddUseCases } from '@/application/usecases/quick-add';
import { createTaskUseCases } from '@/application/usecases/tasks';
import { aLabel, aProject } from '../../../tests/support/builders';
import { FakeClock } from '../../../tests/support/fake-clock';
import {
  createInMemoryLabelRepository,
  createInMemoryProjectRepository,
  createInMemoryTaskRepository,
} from '../../../tests/support/in-memory-repositories';
import { QuickAdd } from './QuickAdd';

function setup() {
  const clock = new FakeClock(1000);
  const taskRepo = createInMemoryTaskRepository(clock);
  const projectRepo = createInMemoryProjectRepository(clock, [
    aProject({ id: 'home', name: 'Home' }),
    aProject({ id: 'work', name: 'Work' }),
  ]);
  const labelRepo = createInMemoryLabelRepository(clock, [aLabel({ id: 'phone', name: 'phone' })]);
  const tasks = createTaskUseCases({ tasks: taskRepo, clock, haptics: { tick: () => {} } });
  const projects = createProjectUseCases({ projects: projectRepo, tasks: taskRepo, clock });
  const labels = createLabelUseCases({ labels: labelRepo, clock });
  render(
    <QuickAdd
      quickAdd={createQuickAddUseCases({ tasks, projects, labels })}
      projects={(cb) => projects.watch({}, cb)}
      labels={(cb) => labels.watch({}, cb)}
    />,
  );
  return { taskRepo };
}

const input = () => screen.getByRole('textbox', { name: 'Quick add a task' }) as HTMLInputElement;
const type = (value: string) => fireEvent.input(input(), { target: { value } });

describe('QuickAdd', () => {
  it('shows chips for the parsed pieces as you type', async () => {
    setup();
    type('Call mum #home @phone @new !1');
    expect(await screen.findByRole('button', { name: '#Home' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '@phone' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '@new (new)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'P1' })).toBeInTheDocument();
    type('Call mum');
    expect(screen.queryByRole('button', { name: 'P1' })).not.toBeInTheDocument();
  });

  it('marks an unknown project', async () => {
    setup();
    type('Pay rent #Flat');
    expect(await screen.findByRole('button', { name: 'No project "Flat"' })).toBeInTheDocument();
  });

  it('lets a chip pick another project, which edits the line', async () => {
    setup();
    type('Pay rent #Flat');
    fireEvent.click(await screen.findByRole('button', { name: 'No project "Flat"' }));
    const fix = screen.getByRole('group', { name: 'Change project' });
    fireEvent.click(within(fix).getByRole('button', { name: 'Work' }));
    expect(input().value).toBe('Pay rent #Work');
    expect(screen.getByRole('button', { name: '#Work' })).toBeInTheDocument();
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
  });

  it('lets a chip change the priority or be removed', async () => {
    setup();
    type('Buy milk !3 @phone');
    fireEvent.click(await screen.findByRole('button', { name: 'P3' }));
    fireEvent.click(
      within(screen.getByRole('group', { name: 'Change priority' })).getByRole('button', { name: 'P1' }),
    );
    expect(input().value).toBe('Buy milk !1 @phone');
    fireEvent.click(screen.getByRole('button', { name: '@phone' }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
    expect(input().value).toBe('Buy milk !1');
  });

  it('saves with the parsed pieces and clears the line', async () => {
    const { taskRepo } = setup();
    type('Call mum #home !2');
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(await screen.findByText('Added to Home')).toBeInTheDocument();
    expect(input().value).toBe('');
    const [task] = await taskRepo.list({});
    expect(task).toMatchObject({ title: 'Call mum', projectId: 'home', priority: 2 });
  });

  it('asks for a title when the line has none', async () => {
    const { taskRepo } = setup();
    type('#home !1');
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(await screen.findByText('Give it a name first.')).toBeInTheDocument();
    await waitFor(async () => expect(await taskRepo.list({})).toHaveLength(0));
    expect(input().value).toBe('#home !1');
  });

  it('keeps a line typed while the previous one was saving', async () => {
    const { taskRepo } = setup();
    type('Buy milk');
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    type('Call mum');
    expect(await screen.findByText('Added to Inbox')).toBeInTheDocument();
    expect(input().value).toBe('Call mum');
    expect((await taskRepo.list({})).map((task) => task.title)).toEqual(['Buy milk']);
  });
});
