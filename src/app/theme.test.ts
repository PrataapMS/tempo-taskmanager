import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { THEME_MIRROR_KEY } from '@/ui/theme/theme';
import { createInMemorySettingsRepository } from '../../tests/support/in-memory-repositories';
import { startTheme } from './theme';

const root = document.documentElement;

beforeEach(() => {
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });
});

afterEach(() => localStorage.clear());

it('applies the default theme when none is saved', async () => {
  const stop = startTheme(createInMemorySettingsRepository());
  await vi.waitFor(() => expect(localStorage.getItem(THEME_MIRROR_KEY)).not.toBeNull());
  expect(root.dataset.mode).toBe('dark');
  expect(root.dataset.accent).toBe('violet');
  stop();
});

it('applies the saved theme and every change, and mirrors it for boot.js', async () => {
  const settings = createInMemorySettingsRepository({
    theme: { mode: 'light', accent: 'coral', textScale: 1.1 },
  });
  const stop = startTheme(settings);
  await vi.waitFor(() => expect(root.dataset.mode).toBe('light'));
  expect(root.style.getPropertyValue('--text-scale')).toBe('1.1');

  await settings.set('theme', { mode: 'amoled', accent: 'lime', textScale: 1.3 });
  await vi.waitFor(() => expect(root.dataset.accent).toBe('lime'));
  expect(JSON.parse(localStorage.getItem(THEME_MIRROR_KEY)!)).toEqual({
    mode: 'amoled',
    accent: 'lime',
    textScale: 1.3,
  });
  stop();
});
