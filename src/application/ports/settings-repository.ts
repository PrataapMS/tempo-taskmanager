import { z } from 'zod';
import { ACCENTS, MODES, TEXT_SCALE_MAX, TEXT_SCALE_MIN } from '@/shared/theme-prefs';
import type { Unsubscribe } from './task-repository';

/**
 * Every key the settings table holds, with the shape of its value. Values are checked on read, so
 * a bad or outdated row (an old backup, a manual edit) falls back to the default instead of
 * breaking the app.
 */
export const settingSchemas = {
  theme: z.object({
    mode: z.enum(MODES),
    accent: z.enum(ACCENTS),
    textScale: z.number().min(TEXT_SCALE_MIN).max(TEXT_SCALE_MAX),
  }),
  /** When the last manual export was saved (epoch ms), for the 14-day reminder (spec §8). */
  lastExportAt: z.number().int().nonnegative(),
};

export type Settings = { [K in keyof typeof settingSchemas]: z.infer<(typeof settingSchemas)[K]> };
export type SettingKey = keyof Settings;

/** `undefined` when the key is missing or its stored value is not valid. */
export function parseSetting<K extends SettingKey>(key: K, raw: unknown): Settings[K] | undefined {
  const result = settingSchemas[key].safeParse(raw);
  return result.success ? (result.data as Settings[K]) : undefined;
}

/** Key-value preferences in the `settings` table (spec §4). Only this port writes them. */
export interface SettingsRepository {
  get<K extends SettingKey>(key: K): Promise<Settings[K] | undefined>;
  set<K extends SettingKey>(key: K, value: Settings[K]): Promise<void>;
  /** Calls back with the current value, then on every change. */
  watch<K extends SettingKey>(key: K, cb: (value: Settings[K] | undefined) => void): Unsubscribe;
}
