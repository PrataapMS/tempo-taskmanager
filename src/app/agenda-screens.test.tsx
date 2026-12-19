import { fireEvent, render, screen, waitFor, within } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Project, Task } from '@/domain';
import { aProject, aTask } from '../../tests/support/builders';
import { FakeClock } from '../../tests/support/fake-clock';
import { createMemoryErrorLog, fakeStoragePersistence } from '../../tests/support/fake-platform';
import {
  createInMemoryLabelRepository,
  createInMemoryProjectRepository,
  createInMemorySettingsRepository,
  createInMemoryTaskRepository,
} from '../../tests/support/in-memory-repositories';
import { App } from './App';
import { createServices } from './composition-root';

const NOW = new Date(2026, 11, 19, 10).getTime(); // Saturday 19 December 2026
const at = (day: number, hour = 9) => new Date(2026, 11, day, hour).getTime();

function renderApp(path: string, tasks: Task[] = [], projects: Project[] = []) {
  history.replaceState(null, '', path);
  const clock = new FakeClock(NOW);
  const services = createServices({
    clock,
    tasks: createInMemoryTaskRepository(clock, tasks),
    projects: createInMemoryProjectRepository(clock, projects),
    labels: createInMemoryLabelRepository(clock),
    haptics: { tick: vi.fn() },
    settings: createInMemorySettingsRepository(),
    storage: fakeStoragePersistence('granted'),
    errorLog: createMemoryErrorLog(),
    lifecycle: { onBack: () => () => {}, stay: vi.fn(), exit: vi.fn() },
  });
  render(<App services={services} />);
  return services;
}

afterEach(() => {
  history.replaceState(null, '', '/');
  localStorage.clear();
});

describe('Today', () => {
  it('shows overdue and due tasks, the progress ring and the streak', async () => {
    const work = aProject({ name: 'Work' });
    renderApp(
      '/today',
      [
        aTask({ title: 'File taxes', due: { date: '2026-12-17' } }),
        aTask({ title: 'Standup', projectId: work.id, due: { date: '2026-12-19', time: '09:30' } }),
        aTask({ title: 'Next week', due: { date: '2026-12-26' } }),
        aTask({ title: 'Paused', projectId: 'paused', due: { date: '2026-12-19' } }),
        aTask({ title: 'Done today', status: 'done', completedAt: at(19) }),
        aTask({ title: 'Done yesterday', status: 'done', completedAt: at(18) }),
      ],
      [work, aProject({ id: 'paused', state: 'paused' })],
    );

    const overdue = await screen.findByRole('region', { name: 'Overdue' });
    expect(within(overdue).getByRole('button', { name: /File taxes/ })).toHaveTextContent('Thu');
    const due = screen.getByRole('region', { name: 'Due today' });
    expect(within(due).getByRole('button', { name: /Standup/ })).toHaveTextContent('09:30');
    expect(within(due).getByText('Work')).toBeInTheDocument();
    expect(screen.queryByText('Next week')).not.toBeInTheDocument();
    expect(screen.queryByText('Paused')).not.toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: "Today's progress" })).toHaveAttribute(
      'aria-valuetext',
      '1 of 3 done',
    );
    expect(screen.getByText('2-day streak')).toBeInTheDocument();
  });

  it('says so when Today is clear', async () => {
    const services = renderApp('/today', [
      aTask({ id: 't1', title: 'Pay rent', due: { date: '2026-12-19' } }),
    ]);
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Pay rent' }));
    expect(await screen.findByRole('region', { name: "Today's clear" })).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Done today' })).getByRole('checkbox')).toBeChecked();
    expect((await services.tasks.get('t1'))?.status).toBe('done');
  });

  it('shows the empty state with nothing due', async () => {
    renderApp('/today');
    expect(await screen.findByRole('region', { name: 'Nothing due' })).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });
});

describe('Upcoming', () => {
  it('groups tasks by day under a week strip that jumps to a day', async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    renderApp('/upcoming', [
      aTask({ title: 'Late', due: { date: '2026-12-01' } }),
      aTask({ title: 'Haircut', due: { date: '2026-12-20' } }),
      aTask({ title: 'Party', due: { date: '2026-12-31' } }),
    ]);

    expect(await screen.findByRole('region', { name: 'Overdue' })).toHaveTextContent('Late');
    expect(screen.getByRole('region', { name: /^Tomorrow · / })).toHaveTextContent('Haircut');
    expect(screen.getByRole('region', { name: /31/ })).toHaveTextContent('Party');

    const week = screen.getByRole('navigation', { name: 'This week' });
    const days = within(week).getAllByRole('button');
    expect(days).toHaveLength(7);
    expect(days[0]).toHaveAttribute('aria-current', 'date');
    expect(days[0]).toBeDisabled();
    expect(days[1]).toHaveAccessibleName(/^Tomorrow · .*, 1 task$/);
    fireEvent.click(days[1]!);
    expect(scrollIntoView).toHaveBeenCalledOnce();
  });

  it('shows the empty state with nothing ahead', async () => {
    renderApp('/upcoming');
    expect(await screen.findByRole('region', { name: 'All clear ahead' })).toBeInTheDocument();
  });
});

describe('Inbox', () => {
  it('shows a task whose project was deleted', async () => {
    const gone = aProject({ deletedAt: 1 });
    renderApp('/inbox', [aTask({ title: 'Orphan', projectId: gone.id })], [gone]);
    const todo = await screen.findByRole('region', { name: 'To do' });
    expect(within(todo).getByRole('checkbox', { name: 'Orphan' })).toBeInTheDocument();
  });

  it('shows the latest completed tasks until asked for all', async () => {
    const done = Array.from({ length: 12 }, (_, i) =>
      aTask({ title: `Done ${i}`, status: 'done', completedAt: at(1 + i) }),
    );
    renderApp('/inbox', done);
    const completed = await screen.findByRole('region', { name: 'Completed' });
    expect(within(completed).getAllByRole('checkbox')).toHaveLength(10);
    expect(within(completed).queryByText('Done 0')).not.toBeInTheDocument();
    fireEvent.click(within(completed).getByRole('button', { name: 'Show all 12' }));
    expect(within(completed).getAllByRole('checkbox')).toHaveLength(12);
  });
});

describe('Navigation', () => {
  it('opens on the last tab', async () => {
    renderApp('/upcoming');
    await screen.findByRole('heading', { level: 1, name: 'Upcoming' });
    await waitFor(() => expect(localStorage.getItem('tempo.place')).toContain('/upcoming'));
  });

  it('restores the last tab on the next start', async () => {
    localStorage.setItem('tempo.place', JSON.stringify({ tab: '/browse', scroll: {} }));
    renderApp('/');
    expect(await screen.findByRole('heading', { level: 1, name: 'Browse' })).toBeInTheDocument();
  });

  it('ignores a saved tab that is not a tab', async () => {
    localStorage.setItem('tempo.place', JSON.stringify({ tab: '/settings', scroll: {} }));
    renderApp('/');
    expect(await screen.findByRole('heading', { level: 1, name: 'Today' })).toBeInTheDocument();
  });

  it('opens a task deep link in the editor', async () => {
    renderApp('/task/t1', [aTask({ id: 't1', title: 'Pay rent' })]);
    expect(await screen.findByRole('textbox', { name: 'Title' })).toHaveValue('Pay rent');
    expect(location.pathname + location.search).toBe('/inbox?task=t1');
  });
});
