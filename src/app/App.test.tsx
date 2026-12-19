import { fireEvent, render, screen, waitFor, within } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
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

afterEach(() => {
  history.replaceState(null, '', '/');
  localStorage.clear();
});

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

  it('undoes a completion and a delete from the snackbar', async () => {
    history.replaceState(null, '', '/inbox');
    const { tasks } = renderApp();
    await tasks.save(aTask({ id: 't1', title: 'Pay rent' }));
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Pay rent' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Task completed'));
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Completed' })).not.toBeInTheDocument());
    expect(screen.getByRole('status')).toBeEmptyDOMElement();

    fireEvent.click(screen.getByRole('button', { name: 'Pay rent' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(screen.queryByRole('checkbox', { name: 'Pay rent' })).not.toBeInTheDocument());
    expect(screen.getByRole('status')).toHaveTextContent('Task deleted');
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(await screen.findByRole('checkbox', { name: 'Pay rent' })).toBeInTheDocument();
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

describe('Projects', () => {
  it('creates a project from Browse and opens it', async () => {
    history.replaceState(null, '', '/browse');
    renderApp();
    expect(await screen.findByRole('region', { name: 'Your projects live here' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Add project' }));
    const sheet = screen.getByRole('dialog', { name: 'New project' });
    fireEvent.input(within(sheet).getByRole('textbox', { name: 'Name' }), { target: { value: 'Home' } });
    fireEvent.click(within(sheet).getByRole('radio', { name: 'Mint' }));
    fireEvent.input(within(sheet).getByRole('textbox', { name: /Emoji/ }), { target: { value: '🏠' } });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Save' }));

    fireEvent.click(await screen.findByRole('link', { name: 'Home' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Home' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Nothing here yet' })).toBeInTheDocument();
  });

  it('groups a project’s tasks by priority and adds new tasks to it', async () => {
    history.replaceState(null, '', '/project/p1');
    const { projects, tasks } = renderApp();
    await projects.save(aProject({ id: 'p1', name: 'Work' }));
    await tasks.save(aTask({ title: 'Ship it', projectId: 'p1', priority: 1 }));
    await tasks.save(aTask({ title: 'Tidy desk', projectId: 'p1', priority: 4 }));
    await tasks.save(aTask({ title: 'Elsewhere' }));

    const p1 = await screen.findByRole('region', { name: 'Priority 1' });
    expect(within(p1).getByRole('button', { name: 'Ship it' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Priority 4' })).toBeInTheDocument();
    expect(screen.queryByText('Elsewhere')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Add task' }));
    expect(await screen.findByRole('combobox', { name: 'Project' })).toHaveValue('p1');
  });

  it('archives a project from its menu and hides it from Browse', async () => {
    history.replaceState(null, '', '/browse');
    const { projects } = renderApp();
    await projects.save(aProject({ id: 'p1', name: 'Garden' }));
    fireEvent.click(await screen.findByRole('link', { name: 'Garden' }));

    fireEvent.click(await screen.findByRole('button', { name: 'Project options' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Archive' }));
    expect(await screen.findByRole('button', { name: 'Unarchive' })).toBeInTheDocument();
    expect(screen.getByText('Archived')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('link', { name: 'Browse' }));
    expect(await screen.findByRole('region', { name: 'Your projects live here' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: 'Archived' }));
    expect(await screen.findByRole('link', { name: 'Garden' })).toBeInTheDocument();
  });

  it('deletes a project with its tasks after a confirm, and returns to Browse', async () => {
    history.replaceState(null, '', '/browse');
    const { projects, tasks } = renderApp();
    await projects.save(aProject({ id: 'p1', name: 'Old' }));
    await tasks.save(aTask({ id: 't1', title: 'Leftover', projectId: 'p1' }));
    fireEvent.click(await screen.findByRole('link', { name: 'Old' }));

    fireEvent.click(await screen.findByRole('button', { name: 'Project options' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    expect(screen.getByText('Delete this project? Its tasks go with it.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Delete project' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Browse' })).toBeInTheDocument();
    expect((await tasks.get('t1'))?.deletedAt).toBeDefined();

    fireEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    await waitFor(async () => expect((await tasks.get('t1'))?.deletedAt).toBeUndefined());
    expect((await projects.get('p1'))?.deletedAt).toBeUndefined();
    expect(await screen.findByRole('heading', { level: 1, name: 'Old' })).toBeInTheDocument();
  });
});
