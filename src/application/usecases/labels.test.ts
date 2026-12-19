import { describe, expect, it } from 'vitest';
import type { Label } from '@/domain';
import { aLabel } from '../../../tests/support/builders';
import { FakeClock } from '../../../tests/support/fake-clock';
import { createInMemoryLabelRepository } from '../../../tests/support/in-memory-repositories';
import { createLabelUseCases } from './labels';

function setup(seed: Label[] = []) {
  const clock = new FakeClock(1000);
  const labels = createInMemoryLabelRepository(clock, seed);
  return { labels, uc: createLabelUseCases({ labels, clock }) };
}

const unwrap = <T>(r: { ok: true; value: T } | { ok: false; error: unknown }): T => {
  if (!r.ok) throw new Error(`expected ok, got ${String(r.error)}`);
  return r.value;
};

describe('label use-cases', () => {
  it('creates a label with a trimmed name and a known colour', async () => {
    const { uc } = setup();
    const label = unwrap(await uc.create({ name: '  errand ', color: 'mint' }));
    expect(label).toMatchObject({ name: 'errand', color: 'mint', rev: 1 });
  });

  it('leaves an unknown or missing colour unset', async () => {
    const { uc } = setup();
    expect(unwrap(await uc.create({ name: 'a', color: 'chartreuse' })).color).toBeUndefined();
    expect(unwrap(await uc.create({ name: 'b' })).color).toBeUndefined();
  });

  it('rejects an empty or duplicate name, ignoring case', async () => {
    const existing = aLabel({ name: 'Errand' });
    const { uc } = setup([existing]);
    expect(await uc.create({ name: ' ' })).toEqual({ ok: false, error: 'empty-name' });
    expect(await uc.create({ name: 'errand' })).toEqual({ ok: false, error: 'duplicate-name' });
    const other = unwrap(await uc.create({ name: 'Work' }));
    expect(await uc.update(other.id, { name: 'ERRAND' })).toEqual({ ok: false, error: 'duplicate-name' });
    expect(await uc.update(other.id, { name: '' })).toEqual({ ok: false, error: 'empty-name' });
  });

  it('edits the name and colour, and clears the colour', async () => {
    const existing = aLabel({ name: 'Home', color: 'sky' });
    const { uc } = setup([existing]);
    const renamed = unwrap(await uc.update(existing.id, { name: 'home', color: undefined }));
    expect(renamed).toMatchObject({ name: 'home', rev: 1 });
    expect(renamed.color).toBeUndefined();
  });

  it('finds a label by name or creates it', async () => {
    const existing = aLabel({ name: 'Errand' });
    const { uc } = setup([existing]);
    expect(unwrap(await uc.findOrCreate(' errand ')).id).toBe(existing.id);
    const created = unwrap(await uc.findOrCreate('phone'));
    expect(created.name).toBe('phone');
    expect(unwrap(await uc.findOrCreate('PHONE')).id).toBe(created.id);
    expect(await uc.findOrCreate('  ')).toEqual({ ok: false, error: 'empty-name' });
  });

  it('deletes and restores, unless the name was taken meanwhile', async () => {
    const existing = aLabel({ name: 'Errand' });
    const { uc } = setup([existing]);
    await uc.remove(existing.id);
    expect(await uc.get(existing.id)).toBeUndefined();
    expect(await uc.update(existing.id, { name: 'x' })).toEqual({ ok: false, error: 'not-found' });

    unwrap(await uc.create({ name: 'errand' }));
    expect(await uc.restore(existing.id)).toEqual({ ok: false, error: 'duplicate-name' });
  });

  it('restores a deleted label', async () => {
    const existing = aLabel({ name: 'Errand' });
    const { uc } = setup([existing]);
    await uc.remove(existing.id);
    expect(unwrap(await uc.restore(existing.id)).deletedAt).toBeUndefined();
    expect(await uc.get(existing.id)).toMatchObject({ name: 'Errand' });
    expect(await uc.restore('nope')).toEqual({ ok: false, error: 'not-found' });
  });
});
