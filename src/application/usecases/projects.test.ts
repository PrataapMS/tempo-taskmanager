import { describe, expect, it } from 'vitest';
import type { Project, Task } from '@/domain';
import { aProject, aTask } from '../../../tests/support/builders';
import { FakeClock } from '../../../tests/support/fake-clock';
import {
  createInMemoryProjectRepository,
  createInMemoryTaskRepository,
} from '../../../tests/support/in-memory-repositories';
import { createUndoManager } from '../undo';
import { createProjectUseCases } from './projects';

function setup(seed: { projects?: Project[]; tasks?: Task[] } = {}) {
  const clock = new FakeClock(1000);
  const projects = createInMemoryProjectRepository(clock, seed.projects);
  const tasks = createInMemoryTaskRepository(clock, seed.tasks);
  const undo = createUndoManager();
  return { clock, projects, tasks, undo, uc: createProjectUseCases({ projects, tasks, clock, undo }) };
}

const unwrap = <T>(r: { ok: true; value: T } | { ok: false; error: unknown }): T => {
  if (!r.ok) throw new Error(`expected ok, got ${String(r.error)}`);
  return r.value;
};

const names = async (uc: ReturnType<typeof setup>['uc']) =>
  new Promise<string[]>((resolve) => {
    const stop = uc.watch({}, (rows) => {
      stop();
      resolve(rows.map((p) => p.name));
    });
  });

describe('project use-cases', () => {
  it('creates an active project at the end, with trimmed fields', async () => {
    const { uc } = setup({ projects: [aProject({ order: 'a5' })] });
    const project = unwrap(await uc.create({ name: '  Home ', color: 'mint', emoji: ' 🏠 ' }));
    expect(project).toMatchObject({ name: 'Home', color: 'mint', emoji: '🏠', state: 'active', rev: 1 });
    expect(project.order > 'a5').toBe(true);
  });

  it('keeps one emoji, whole, and falls back to the default colour', async () => {
    const { uc } = setup();
    const flag = unwrap(await uc.create({ name: 'Trip', color: 'chartreuse', emoji: '🇮🇳🎉' }));
    expect(flag).toMatchObject({ emoji: '🇮🇳', color: 'violet' });
    const plain = unwrap(await uc.create({ name: 'Work', color: 'sky', emoji: '  ' }));
    expect(plain.emoji).toBeUndefined();
  });

  it('rejects an empty name on create and update', async () => {
    const existing = aProject();
    const { uc } = setup({ projects: [existing] });
    expect(await uc.create({ name: ' ', color: 'sky' })).toEqual({ ok: false, error: 'empty-name' });
    expect(await uc.update(existing.id, { name: '' })).toEqual({ ok: false, error: 'empty-name' });
  });

  it('edits name, colour and emoji, and clears the emoji', async () => {
    const existing = aProject({ emoji: '📚' });
    const { uc } = setup({ projects: [existing] });
    const edited = unwrap(await uc.update(existing.id, { name: 'Reading', color: 'pink', emoji: undefined }));
    expect(edited).toMatchObject({ name: 'Reading', color: 'pink', rev: 1 });
    expect(edited.emoji).toBeUndefined();
  });

  it('pauses, archives and activates', async () => {
    const existing = aProject();
    const { uc } = setup({ projects: [existing] });
    expect(unwrap(await uc.pause(existing.id)).state).toBe('paused');
    expect(unwrap(await uc.activate(existing.id)).state).toBe('active');
    expect(unwrap(await uc.archive(existing.id)).state).toBe('archived');
    expect(unwrap(await uc.activate(existing.id))).toMatchObject({ state: 'active', rev: 4 });
    expect(unwrap(await uc.activate(existing.id)).rev).toBe(4);
  });

  it('reorders by writing only the moved project', async () => {
    const a = aProject({ name: 'A', order: 'a0' });
    const b = aProject({ name: 'B', order: 'a1' });
    const c = aProject({ name: 'C', order: 'a2' });
    const { uc, projects } = setup({ projects: [a, b, c] });

    unwrap(await uc.move(c.id, null));
    expect(await names(uc)).toEqual(['C', 'A', 'B']);
    unwrap(await uc.move(c.id, a.id));
    expect(await names(uc)).toEqual(['A', 'C', 'B']);
    unwrap(await uc.move(a.id, b.id));
    expect(await names(uc)).toEqual(['C', 'B', 'A']);

    expect((await projects.get(b.id))?.rev).toBe(0);
    expect(await uc.move(a.id, 'nope')).toEqual({ ok: false, error: 'not-found' });
  });

  it('deletes a project with its tasks, and restore brings back exactly those', async () => {
    const project = aProject();
    const open = aTask({ projectId: project.id, title: 'Open' });
    const earlier = aTask({ projectId: project.id, title: 'Deleted before', deletedAt: 500 });
    const inbox = aTask({ title: 'Inbox' });
    const { uc, tasks, clock } = setup({ projects: [project], tasks: [open, earlier, inbox] });

    clock.set(2000);
    await uc.remove(project.id);
    expect(await uc.get(project.id)).toBeUndefined();
    expect(await tasks.list({ projectId: project.id })).toEqual([]);
    expect((await tasks.get(open.id))?.deletedAt).toBe(2000);
    expect((await tasks.get(inbox.id))?.deletedAt).toBeUndefined();

    clock.set(3000);
    unwrap(await uc.restore(project.id));
    expect(await uc.get(project.id)).toMatchObject({ id: project.id });
    expect((await tasks.list({ projectId: project.id })).map((t) => t.title)).toEqual(['Open']);
    expect((await tasks.get(earlier.id))?.deletedAt).toBe(500);
  });

  it('undoes a reorder', async () => {
    const a = aProject({ name: 'A', order: 'a0' });
    const b = aProject({ name: 'B', order: 'a1' });
    const c = aProject({ name: 'C', order: 'a2' });
    const { uc, undo } = setup({ projects: [a, b, c] });
    unwrap(await uc.move(c.id, null));
    expect(await names(uc)).toEqual(['C', 'A', 'B']);
    await undo.undo();
    expect(await names(uc)).toEqual(['A', 'B', 'C']);
  });

  it('undoes a project delete, with its tasks', async () => {
    const project = aProject();
    const task = aTask({ projectId: project.id });
    const { uc, tasks, undo } = setup({ projects: [project], tasks: [task] });
    await uc.remove(project.id);
    await undo.undo();
    expect(await uc.get(project.id)).toMatchObject({ id: project.id });
    expect((await tasks.get(task.id))?.deletedAt).toBeUndefined();
  });

  it('reports a missing project', async () => {
    const { uc } = setup();
    expect(await uc.update('nope', { name: 'x' })).toEqual({ ok: false, error: 'not-found' });
    expect(await uc.pause('nope')).toEqual({ ok: false, error: 'not-found' });
    expect(await uc.restore('nope')).toEqual({ ok: false, error: 'not-found' });
    await expect(uc.remove('nope')).resolves.toBeUndefined();
  });
});

describe('findActiveByName', () => {
  it('matches active projects by name, ignoring case', async () => {
    const { uc } = setup({
      projects: [
        aProject({ id: 'a', name: 'Home' }),
        aProject({ id: 'b', name: 'Later', state: 'paused' }),
        aProject({ id: 'c', name: 'Gone', deletedAt: 5 }),
      ],
    });
    expect((await uc.findActiveByName(' home '))?.id).toBe('a');
    expect(await uc.findActiveByName('Later')).toBeUndefined();
    expect(await uc.findActiveByName('Gone')).toBeUndefined();
  });
});
