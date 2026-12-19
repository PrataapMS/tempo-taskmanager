import { expect, it } from 'vitest';
import { newId } from '@/shared/ids';
import { TempoDb } from '@/infrastructure/db/tempo-db';
import { aTask } from '../../tests/support/builders';
import { FakeClock } from '../../tests/support/fake-clock';
import { createServices } from './composition-root';

it('wires the Dexie repositories to the given database and clock', async () => {
  const db = new TempoDb(`test-${newId()}`);
  const { tasks } = createServices({
    db,
    clock: new FakeClock(42),
    persistence: Promise.resolve('unsupported'),
  });
  const t = aTask();
  await tasks.save(t);
  expect(await db.tasks.get(t.id)).toMatchObject({ updatedAt: 42, rev: 1 });
  await db.delete();
});
