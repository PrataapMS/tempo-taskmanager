export const MODES = ['dark', 'light', 'system', 'amoled'] as const;
export const ACCENTS = ['violet', 'coral', 'mint', 'sky', 'pink', 'lime', 'amber', 'red'] as const;

export type Mode = (typeof MODES)[number];
export type Accent = (typeof ACCENTS)[number];

export interface ThemePrefs {
  mode: Mode;
  accent: Accent;
  /** 0.9 to 1.3 */
  textScale: number;
}

export const DEFAULT_THEME: ThemePrefs = { mode: 'dark', accent: 'violet', textScale: 1 };

/** Must match public/boot.js. */
export const THEME_MIRROR_KEY = 'tempo.theme';

const THEME_COLOR: Record<Exclude<Mode, 'system'>, string> = {
  dark: '#0E0F14',
  light: '#F6F7FB',
  amoled: '#000000',
};

/** Also mirrors the theme to localStorage so public/boot.js can apply it before first paint. */
export function applyTheme(prefs: ThemePrefs, root: HTMLElement = document.documentElement): void {
  const textScale = Math.min(1.3, Math.max(0.9, prefs.textScale));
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
