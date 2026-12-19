import { expect, it, vi } from 'vitest';
import type { BackupDeps } from '@/application/usecases/backup';
import { TOMBSTONE_TTL_MS } from '@/application/usecases/purge';
import { newId } from '@/shared/ids';
import { TempoDb } from '@/infrastructure/db/tempo-db';
import { aTask } from '../../tests/support/builders';
import { FakeClock } from '../../tests/support/fake-clock';
import { createMemoryErrorLog, fakeStoragePersistence } from '../../tests/support/fake-platform';
import { createServices, startServices } from './composition-root';

it('wires the Dexie repositories to the given database and clock', async () => {
  const db = new TempoDb(`test-${newId()}`);
  const { tasks } = createServices({ db, clock: new FakeClock(42) });
  const t = aTask();
  await tasks.save(t);
  expect(await db.tasks.get(t.id)).toMatchObject({ updatedAt: 42, rev: 1 });
  await db.delete();
});

it('wires the backup repository to the same database, and satisfies the backup use-cases', async () => {
  const db = new TempoDb(`test-${newId()}`);
  const services = createServices({ db });
  const deps: BackupDeps = services;
  await services.tasks.save(aTask());
  expect((await deps.backups.readAll()).tasks).toHaveLength(1);
  await db.delete();
});

it('purges records deleted more than 30 days ago at startup', async () => {
  const db = new TempoDb(`test-${newId()}`);
  const clock = new FakeClock(1_000);
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });
  const services = createServices({
    db,
    clock,
    storage: fakeStoragePersistence('granted'),
    errorLog: createMemoryErrorLog(),
  });
  const gone = aTask();
  const kept = aTask();
  await services.tasks.save(gone);
  await services.tasks.save(kept);
  await services.tasks.softDelete(gone.id);
  clock.advance(TOMBSTONE_TTL_MS + 1);

  startServices(services);
  await vi.waitFor(async () => expect(await db.tasks.get(gone.id)).toBeUndefined());
  expect(await db.tasks.get(kept.id)).toBeDefined();
  await db.delete();
});
