import { clampTextScale, type Mode, type ThemePrefs } from '@/shared/theme-prefs';

export { ACCENTS, DEFAULT_THEME, MODES } from '@/shared/theme-prefs';
export type { Accent, Mode, ThemePrefs } from '@/shared/theme-prefs';

/** Must match public/boot.js. */
export const THEME_MIRROR_KEY = 'tempo.theme';

const THEME_COLOR: Record<Exclude<Mode, 'system'>, string> = {
  dark: '#0E0F14',
  light: '#F6F7FB',
  amoled: '#000000',
};

/** Also mirrors the theme to localStorage so public/boot.js can apply it before first paint. */
export function applyTheme(prefs: ThemePrefs, root: HTMLElement = document.documentElement): void {
  const textScale = clampTextScale(prefs.textScale);
  root.dataset.mode = prefs.mode;
  root.dataset.accent = prefs.accent;
  root.style.setProperty('--text-scale', String(textScale));

  const resolved =
    prefs.mode === 'system'
      ? window.matchMedia('(prefers-color-scheme: light)').matches
        ? 'light'
        : 'dark'
      : prefs.mode;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[resolved]);

  try {
    localStorage.setItem(THEME_MIRROR_KEY, JSON.stringify({ ...prefs, textScale }));
  } catch {
    // Storage can be unavailable (private mode); the theme still applies this session.
  }
}
