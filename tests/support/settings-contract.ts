import { describe, expect, it, vi } from 'vitest';
import type { Settings, SettingsRepository } from '@/application/ports';

const light: Settings['theme'] = { mode: 'light', accent: 'mint', textScale: 1.2 };

/** The behaviour both settings repositories share: Dexie and the in-memory fake. */
export function settingsContract(
  name: string,
  create: (seed?: Record<string, unknown>) => Promise<SettingsRepository>,
) {
  describe(`${name} settings repository`, () => {
    it('returns undefined for a key never set', async () => {
      const settings = await create();
      expect(await settings.get('theme')).toBeUndefined();
    });

    it('stores and returns a copy of the value', async () => {
      const settings = await create();
      const value = { ...light };
      await settings.set('theme', value);
      value.textScale = 1.3;
      expect(await settings.get('theme')).toEqual(light);
    });

    it.each([
      ['an unknown accent', { ...light, accent: 'teal' }],
      ['a text size out of range', { ...light, textScale: 2 }],
      ['the wrong type', 'dark'],
    ])('treats %s as unset', async (_, raw) => {
      const settings = await create({ theme: raw });
      expect(await settings.get('theme')).toBeUndefined();
    });

    it('watch emits the current value, then every change, until unsubscribed', async () => {
      const settings = await create();
      const cb = vi.fn();
      const stop = settings.watch('theme', cb);
      await vi.waitFor(() => expect(cb).toHaveBeenCalledWith(undefined));

      await settings.set('theme', light);
      await vi.waitFor(() => expect(cb).toHaveBeenLastCalledWith(light));

      stop();
      const calls = cb.mock.calls.length;
      await settings.set('theme', { ...light, mode: 'dark' });
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(cb).toHaveBeenCalledTimes(calls);
    });
  });
}
