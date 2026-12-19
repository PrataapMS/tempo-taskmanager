import {
  DEFAULT_PROJECT_COLOR,
  isProjectColor,
  orderBetween,
  findByName,
  type Id,
  type Project,
  type ProjectState,
} from '@/domain';
import { newId } from '@/shared/ids';
import { err, ok, type Result } from '@/shared/result';
import type { Clock, ProjectQuery, ProjectRepository, TaskRepository, Unsubscribe } from '../ports';
import type { UndoManager } from '../undo';

/** The fields the project editor sets. `color` is one of PROJECT_COLORS. */
export interface ProjectDraft {
  name: string;
  color: string;
  emoji?: string;
}

export type ProjectError = 'empty-name' | 'not-found';

export interface ProjectUseCases {
  watch(q: ProjectQuery, cb: (projects: Project[]) => void): Unsubscribe;
  /** Undefined for a missing or deleted project. */
  get(id: Id): Promise<Project | undefined>;
  /** The active project with this name, ignoring case. Paused and archived projects do not match. */
  findActiveByName(name: string): Promise<Project | undefined>;
  create(draft: ProjectDraft): Promise<Result<Project, ProjectError>>;
  update(id: Id, changes: Partial<ProjectDraft>): Promise<Result<Project, ProjectError>>;
  pause(id: Id): Promise<Result<Project, ProjectError>>;
  archive(id: Id): Promise<Result<Project, ProjectError>>;
  /** Resumes a paused project or unarchives an archived one. */
  activate(id: Id): Promise<Result<Project, ProjectError>>;
  /** Places the project right after `afterId`, or first when it is null. Writes only this project. */
  move(id: Id, afterId: Id | null): Promise<Result<Project, ProjectError>>;
  /** Soft deletes the project together with its tasks (spec §4). */
  remove(id: Id): Promise<void>;
  /** Restores the project and the tasks that were deleted with it. */
  restore(id: Id): Promise<Result<Project, ProjectError>>;
}

export interface ProjectDeps {
  projects: ProjectRepository;
  tasks: TaskRepository;
  clock: Clock;
  /** Move and remove register an undo here (spec §3, Command). */
  undo?: UndoManager;
}

// Keeps the first user-perceived character, so a flag or a family emoji stays whole.
const firstGrapheme = (text: string): string | undefined => {
  const [first] = new Intl.Segmenter().segment(text.trim());
  return first?.segment;
};

export function createProjectUseCases({ projects, tasks, clock, undo }: ProjectDeps): ProjectUseCases {
  const live = async (id: Id) => {
    const project = await projects.get(id);
    return project && project.deletedAt === undefined ? project : undefined;
  };

  const write = async (project: Project): Promise<Result<Project, ProjectError>> => {
    await projects.save(project);
    const saved = await projects.get(project.id);
    return saved ? ok(saved) : err('not-found');
  };

  const clean = (changes: Partial<ProjectDraft>) => {
    const out = { ...changes };
    if (out.name !== undefined) out.name = out.name.trim();
    if (out.color !== undefined && !isProjectColor(out.color)) out.color = DEFAULT_PROJECT_COLOR;
    if ('emoji' in out) out.emoji = firstGrapheme(out.emoji ?? '');
    return out;
  };

  const setState = async (id: Id, state: ProjectState): Promise<Result<Project, ProjectError>> => {
    const project = await live(id);
    if (!project) return err('not-found');
    if (project.state === state) return ok(project);
    return write({ ...project, state });
  };

  const uc: ProjectUseCases = {
    watch: (q, cb) => projects.watch(q, cb),
    get: live,
    findActiveByName: async (name) => findByName(await projects.list({ state: 'active' }), name.trim()),

    async create(draft) {
      const fields = clean(draft) as ProjectDraft;
      if (!fields.name) return err('empty-name');
      // Deleted projects count too, so a restored project never shares an order key with a new one.
      const all = await projects.list({ includeDeleted: true });
      const now = clock.now();
      return write({
        id: newId(),
        createdAt: now,
        updatedAt: now,
        rev: 0,
        name: fields.name,
        color: fields.color,
        emoji: fields.emoji,
        state: 'active',
        order: orderBetween(all.at(-1)?.order ?? null, null),
      });
    },

    async update(id, changes) {
      const project = await live(id);
      if (!project) return err('not-found');
      const fields = clean(changes);
      if (fields.name === '') return err('empty-name');
      return write({ ...project, ...fields });
    },

    pause: (id) => setState(id, 'paused'),
    archive: (id) => setState(id, 'archived'),
    activate: (id) => setState(id, 'active'),

    async move(id, afterId) {
      const project = await live(id);
      if (!project) return err('not-found');
      const others = (await projects.list({ includeDeleted: true })).filter((p) => p.id !== id);
      const at = afterId === null ? 0 : others.findIndex((p) => p.id === afterId) + 1;
      if (at === 0 && afterId !== null) return err('not-found');
      const before = others[at - 1]?.order ?? null;
      const after = others[at]?.order ?? null;
      // Two records can share a key (fractional keys are not unique); then order by id breaks the tie.
      const order = before !== null && before === after ? before : orderBetween(before, after);
      const result = await write({ ...project, order });
      if (result.ok) {
        undo?.push({
          kind: 'project.moved',
          undo: async () => {
            const current = await live(id);
            if (current) await write({ ...current, order: project.order });
          },
        });
      }
      return result;
    },

    async remove(id) {
      const project = await live(id);
      if (!project) return;
      // One shared deletedAt marks the tasks that go with the project, so restore brings back exactly
      // those. Tasks first: if this stops halfway, no live task points at a deleted project.
      const deletedAt = clock.now();
      for (const task of await tasks.list({ projectId: id })) {
        await tasks.save({ ...task, deletedAt });
      }
      await projects.save({ ...project, deletedAt });
      undo?.push({ kind: 'project.deleted', undo: async () => void (await uc.restore(id)) });
    },

    async restore(id) {
      const project = await projects.get(id);
      if (!project) return err('not-found');
      if (project.deletedAt === undefined) return ok(project);
      const deleted = await tasks.list({ projectId: id, includeDeleted: true });
      for (const task of deleted.filter((t) => t.deletedAt === project.deletedAt)) {
        await tasks.save({ ...task, deletedAt: undefined });
      }
      return write({ ...project, deletedAt: undefined });
    },
  };
  return uc;
}
