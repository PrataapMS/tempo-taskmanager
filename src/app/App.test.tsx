import { fireEvent, render, screen, waitFor, within } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { aTask } from '../../tests/support/builders';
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

function renderApp() {
  const clock = new FakeClock(1000);
  const services = createServices({
    clock,
    tasks: createInMemoryTaskRepository(clock),
    projects: createInMemoryProjectRepository(clock),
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

afterEach(() => history.replaceState(null, '', '/'));

describe('App shell', () => {
  it('shows the four tabs and opens Today by default', () => {
    renderApp();
    const nav = screen.getByRole('navigation', { name: 'Main' });
    for (const name of ['Inbox', 'Today', 'Upcoming', 'Browse']) {
      expect(nav).toContainElement(screen.getByRole('link', { name }));
    }
    expect(screen.getByRole('heading', { level: 1, name: 'Today' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Today' })).toHaveAttribute('aria-current', 'page');
  });

  it('switches tabs without adding history entries', () => {
    renderApp();
    const length = history.length;
    fireEvent.click(screen.getByRole('link', { name: 'Browse' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Browse' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('link', { name: 'Inbox' }));
    expect(history.length).toBe(length);
  });

  it('routes the design system gallery in dev builds', () => {
    history.pushState(null, '', '/gallery');
    renderApp();
    expect(screen.getByRole('heading', { level: 1, name: 'Gallery' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Open dialog' }));
    expect(screen.getByRole('dialog', { name: 'Delete task?' })).toBeInTheDocument();
  });

  it('opens Settings from Browse', async () => {
    renderApp();
    fireEvent.click(screen.getByRole('link', { name: 'Browse' }));
    fireEvent.click(screen.getByRole('link', { name: 'Settings' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument();
  });
});

describe('Inbox tasks', () => {
  it('adds, completes and reopens a task, with a haptic tick', async () => {
    history.replaceState(null, '', '/inbox');
    const { haptics } = renderApp();
    expect(await screen.findByRole('region', { name: 'Inbox zero' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Add task' }));
    fireEvent.input(screen.getByRole('textbox', { name: 'Title' }), { target: { value: 'Call bank' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    const todo = await screen.findByRole('region', { name: 'To do' });
    fireEvent.click(within(todo).getByRole('checkbox', { name: 'Call bank' }));
    const completed = await screen.findByRole('region', { name: 'Completed' });
    expect(within(completed).getByRole('checkbox', { name: 'Call bank' })).toBeChecked();
    expect(haptics.tick).toHaveBeenCalledOnce();

    fireEvent.click(within(completed).getByRole('checkbox', { name: 'Call bank' }));
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Completed' })).not.toBeInTheDocument());
  });

  it('opens a task in the editor from its row', async () => {
    history.replaceState(null, '', '/inbox');
    const { tasks } = renderApp();
    await tasks.save(aTask({ id: 't1', title: 'Pay rent', priority: 2 }));
    fireEvent.click(await screen.findByRole('button', { name: 'Pay rent' }));
    expect(location.search).toBe('?task=t1');
    expect(await screen.findByRole('textbox', { name: 'Title' })).toHaveValue('Pay rent');
  });
});
