import type { SettingsRepository, Unsubscribe } from '@/application/ports';
import { applyTheme, DEFAULT_THEME, type ThemePrefs } from '@/ui/theme/theme';

/**
 * Applies the saved theme now and whenever it changes (Settings, an import), so the settings table
 * stays the source of truth and public/boot.js only replays its mirror before first paint.
 */
export function startTheme(settings: SettingsRepository): Unsubscribe {
  let current: ThemePrefs = DEFAULT_THEME;
  // In system mode the OS can switch between light and dark at any time; theme-color must follow.
  const media = window.matchMedia('(prefers-color-scheme: light)');
  const onSystemChange = () => {
    if (current.mode === 'system') applyTheme(current);
  };
  media.addEventListener('change', onSystemChange);
  const stop = settings.watch('theme', (prefs) => {
    current = prefs ?? DEFAULT_THEME;
    applyTheme(current);
  });
  return () => {
    stop();
    media.removeEventListener('change', onSystemChange);
  };
}
