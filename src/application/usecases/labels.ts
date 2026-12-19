import { isProjectColor, type Id, type Label } from '@/domain';
import { newId } from '@/shared/ids';
import { err, ok, type Result } from '@/shared/result';
import type { Clock, LabelQuery, LabelRepository, Unsubscribe } from '../ports';

/** The fields the label editor sets. `color` is one of PROJECT_COLORS; without it the label is neutral. */
export interface LabelDraft {
  name: string;
  color?: string;
}

export type LabelError = 'empty-name' | 'duplicate-name' | 'not-found';

export interface LabelUseCases {
  watch(q: LabelQuery, cb: (labels: Label[]) => void): Unsubscribe;
  /** Undefined for a missing or deleted label. */
  get(id: Id): Promise<Label | undefined>;
  create(draft: LabelDraft): Promise<Result<Label, LabelError>>;
  /** The label with this name (ignoring case), created when there is none. For quick add's `@name`. */
  findOrCreate(name: string): Promise<Result<Label, LabelError>>;
  update(id: Id, changes: Partial<LabelDraft>): Promise<Result<Label, LabelError>>;
  /** Soft delete. Tasks keep the id, so restore brings the label back on them. */
  remove(id: Id): Promise<void>;
  restore(id: Id): Promise<Result<Label, LabelError>>;
}

export interface LabelDeps {
  labels: LabelRepository;
  clock: Clock;
}

const sameName = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: 'base' }) === 0;

export function createLabelUseCases({ labels, clock }: LabelDeps): LabelUseCases {
  const live = async (id: Id) => {
    const label = await labels.get(id);
    return label && label.deletedAt === undefined ? label : undefined;
  };

  const byName = async (name: string, except?: Id) =>
    (await labels.list({})).find((l) => l.id !== except && sameName(l.name, name));

  const write = async (label: Label): Promise<Result<Label, LabelError>> => {
    await labels.save(label);
    const saved = await labels.get(label.id);
    return saved ? ok(saved) : err('not-found');
  };

  const clean = (changes: Partial<LabelDraft>) => {
    const out = { ...changes };
    if (out.name !== undefined) out.name = out.name.trim();
    if (out.color !== undefined && !isProjectColor(out.color)) out.color = undefined;
    return out;
  };

  const create = async (draft: LabelDraft): Promise<Result<Label, LabelError>> => {
    const fields = clean(draft) as LabelDraft;
    if (!fields.name) return err('empty-name');
    if (await byName(fields.name)) return err('duplicate-name');
    const now = clock.now();
    return write({
      id: newId(),
      createdAt: now,
      updatedAt: now,
      rev: 0,
      name: fields.name,
      color: fields.color,
    });
  };

  return {
    watch: (q, cb) => labels.watch(q, cb),
    get: live,
    create,

    async findOrCreate(name) {
      const trimmed = name.trim();
      if (!trimmed) return err('empty-name');
      const existing = await byName(trimmed);
      if (existing) return ok(existing);
      return create({ name: trimmed });
    },

    async update(id, changes) {
      const label = await live(id);
      if (!label) return err('not-found');
      const fields = clean(changes);
      if (fields.name === '') return err('empty-name');
      if (fields.name !== undefined && (await byName(fields.name, id))) return err('duplicate-name');
      return write({ ...label, ...fields });
    },

    remove: (id) => labels.softDelete(id),

    async restore(id) {
      const label = await labels.get(id);
      if (!label) return err('not-found');
      // A newer label may have taken the name while this one was deleted.
      if (label.deletedAt !== undefined && (await byName(label.name))) return err('duplicate-name');
      return write({ ...label, deletedAt: undefined });
    },
  };
}
