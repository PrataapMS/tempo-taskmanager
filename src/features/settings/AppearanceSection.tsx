import { useSignal } from '@preact/signals';
import { useEffect, useId } from 'preact/hooks';
import type { SettingsRepository } from '@/application/ports';
import { t } from '@/shared/i18n';
import { useWatch } from '@/shared/watch-signal';
import {
  ACCENTS,
  DEFAULT_THEME,
  TEXT_SCALE_MAX,
  TEXT_SCALE_MIN,
  type Mode,
  type ThemePrefs,
} from '@/shared/theme-prefs';
import { CheckIcon } from '@/ui/primitives/icons';
import { SegmentedControl } from '@/ui/primitives/SegmentedControl';
import { Section } from './Section';
import styles from './SettingsScreen.module.css';

// System first: it suits most people. AMOLED last, as a variant of dark.
const modes: readonly Mode[] = ['system', 'light', 'dark', 'amoled'];
const modeOptions = modes.map((value) => ({ value, label: t(`settings.mode.${value}`) }));

const percent = (scale: number) => Math.round(scale * 100);

export function AppearanceSection({ settings }: { settings: SettingsRepository }) {
  const saved = useWatch<ThemePrefs | undefined>((cb) => settings.watch('theme', cb), [settings]);
  // The latest choice, ahead of the stored value: quick changes in a row must build on each other,
  // not on a value the database has not echoed back yet. Cleared once the store catches up, so a
  // later change from elsewhere (an import) shows.
  const pending = useSignal<ThemePrefs | undefined>(undefined);
  useEffect(() => {
    if (pending.value && JSON.stringify(pending.value) === JSON.stringify(saved.value)) {
      pending.value = undefined;
    }
  }, [saved.value]);
  const theme = pending.value ?? saved.value ?? DEFAULT_THEME;
  const update = (patch: Partial<ThemePrefs>) => {
    const next = { ...(pending.value ?? saved.value ?? DEFAULT_THEME), ...patch };
    pending.value = next;
    void settings.set('theme', next);
  };
  const accentName = useId();
  const textSizeId = useId();

  return (
    <Section title={t('settings.appearance')}>
      <div className={styles.field}>
        <span className={styles.label}>{t('settings.mode')}</span>
        <SegmentedControl
          label={t('settings.mode')}
          options={modeOptions}
          value={theme.mode}
          onChange={(mode) => update({ mode })}
        />
      </div>

      <fieldset className={styles.field}>
        <legend className={styles.label}>{t('settings.accent')}</legend>
        <div className={styles.swatches}>
          {ACCENTS.map((accent) => (
            // data-accent scopes --color-accent to this swatch, so it shows its own colour.
            <label key={accent} className={styles.swatch} data-accent={accent}>
              <input
                type="radio"
                className={styles.swatchInput}
                name={accentName}
                value={accent}
                checked={theme.accent === accent}
                onChange={() => update({ accent })}
              />
              <span className={styles.swatchDot} aria-hidden="true">
                {theme.accent === accent && <CheckIcon size={20} strokeWidth={3} />}
              </span>
              <span className="visually-hidden">{t(`settings.accent.${accent}`)}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className={styles.field}>
        <div className={styles.labelRow}>
          <label className={styles.label} htmlFor={textSizeId}>
            {t('settings.textSize')}
          </label>
          <span className={styles.value}>
            {t('settings.textSize.value', { percent: percent(theme.textScale) })}
          </span>
        </div>
        <input
          id={textSizeId}
          className={styles.range}
          type="range"
          min={percent(TEXT_SCALE_MIN)}
          max={percent(TEXT_SCALE_MAX)}
          step={10}
          value={percent(theme.textScale)}
          aria-valuetext={t('settings.textSize.value', { percent: percent(theme.textScale) })}
          onInput={(event) => update({ textScale: Number(event.currentTarget.value) / 100 })}
        />
      </div>
    </Section>
  );
}
