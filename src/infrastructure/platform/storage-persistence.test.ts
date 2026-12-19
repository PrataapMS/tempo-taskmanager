import { describe, expect, it, vi } from 'vitest';
import { createStoragePersistence } from './storage-persistence';

const storage = (persisted: boolean, grants: boolean) => ({
  persisted: vi.fn().mockResolvedValue(persisted),
  persist: vi.fn().mockResolvedValue(grants),
});

describe('storage persistence', () => {
  it('reports unsupported without the Storage API', async () => {
    const persistence = createStoragePersistence(undefined);
    expect(await persistence.state()).toBe('unsupported');
    expect(await persistence.request()).toBe('unsupported');
  });

  it('reads the state without asking', async () => {
    const s = storage(false, true);
    expect(await createStoragePersistence(s).state()).toBe('denied');
    expect(s.persist).not.toHaveBeenCalled();
  });

  it('asks only when not already persisted', async () => {
    const already = storage(true, false);
    expect(await createStoragePersistence(already).request()).toBe('granted');
    expect(already.persist).not.toHaveBeenCalled();

    expect(await createStoragePersistence(storage(false, true)).request()).toBe('granted');
    expect(await createStoragePersistence(storage(false, false)).request()).toBe('denied');
  });
});
