import { fireEvent, render, screen, waitFor } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createTaskUseCases } from '@/application/usecases/tasks';
import type { Project, Task } from '@/domain';
import { aProject, aTask } from '../../../tests/support/builders';
import { FakeClock } from '../../../tests/support/fake-clock';
import {
  createInMemoryProjectRepository,
  createInMemoryTaskRepository,
} from '../../../tests/support/in-memory-repositories';
import { TaskEditor } from './TaskEditor';

function setup(seed: Task[] = [], projectSeed: Project[] = []) {
  const clock = new FakeClock(1000);
  const repo = createInMemoryTaskRepository(clock, seed);
  const projectRepo = createInMemoryProjectRepository(clock, projectSeed);
  const tasks = createTaskUseCases({ tasks: repo, clock, haptics: { tick: vi.fn() } });
  render(<TaskEditor tasks={tasks} projects={(cb) => projectRepo.watch({}, cb)} />);
  return { repo };
}

const openAt = (search: string) => history.replaceState(null, '', `/inbox${search}`);

afterEach(() => history.replaceState(null, '', '/'));

describe('TaskEditor', () => {
  it('stays closed without a task in the URL', () => {
    openAt('');
    setup();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('creates a task and closes', async () => {
    openAt('?task=new');
    const { repo } = setup();
    expect(screen.getByRole('dialog', { name: 'New task' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Project' })).not.toBeInTheDocument();
    fireEvent.input(screen.getByRole('textbox', { name: 'Title' }), { target: { value: 'Call bank' } });
    fireEvent.input(screen.getByRole('textbox', { name: 'Notes' }), { target: { value: 'About fees' } });
    fireEvent.click(screen.getByRole('radio', { name: 'P1' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(location.search).toBe(''));
    expect(await repo.list({})).toMatchObject([
      { title: 'Call bank', notes: 'About fees', priority: 1, projectId: null },
    ]);
  });

  it('shows an error for an empty title', async () => {
    openAt('?task=new');
    setup();
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Give it a name first.')).toBeInTheDocument();
    expect(location.search).toBe('?task=new');
  });

  it('edits a task, including its project', async () => {
    const task = aTask({ title: 'Call bank' });
    const home = aProject({ name: 'Home', emoji: '🏠' });
    openAt(`?task=${task.id}`);
    const { repo } = setup([task], [home, aProject({ name: 'Old', state: 'archived' })]);
    const title = await screen.findByRole('textbox', { name: 'Title' });
    expect(title).toHaveValue('Call bank');
    const project = await screen.findByRole('combobox', { name: 'Project' });
    expect([...project.querySelectorAll('option')].map((o) => o.textContent)).toEqual(['Inbox', '🏠 Home']);
    fireEvent.input(title, { target: { value: 'Call the bank' } });
    fireEvent.change(project, { target: { value: home.id } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(location.search).toBe(''));
    expect(await repo.get(task.id)).toMatchObject({ title: 'Call the bank', projectId: home.id });
  });

  it('deletes a task', async () => {
    const task = aTask();
    openAt(`?task=${task.id}`);
    const { repo } = setup([task]);
    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(location.search).toBe(''));
    expect((await repo.get(task.id))?.deletedAt).toBe(1000);
  });

  it('says when the task is gone', async () => {
    openAt('?task=missing');
    setup();
    expect(await screen.findByText(/This task is gone/)).toBeInTheDocument();
  });
});
