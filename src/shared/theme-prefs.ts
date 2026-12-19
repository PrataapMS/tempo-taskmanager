// Theme preferences (spec §9). Here rather than in ui/theme because the settings port and the
// design system both need them, and only shared/ is visible to both.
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

export const TEXT_SCALE_MIN = 0.9;
export const TEXT_SCALE_MAX = 1.3;

export const clampTextScale = (scale: number): number =>
  Math.min(TEXT_SCALE_MAX, Math.max(TEXT_SCALE_MIN, scale));
