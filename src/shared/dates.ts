import { locale } from './i18n';

/** Formats a floating local date ('YYYY-MM-DD') in the user's locale, without any time zone shift. */
export function formatLocalDate(date: string, options: Intl.DateTimeFormatOptions): string {
  const [y = 1970, m = 1, d = 1] = date.split('-').map(Number);
  return new Intl.DateTimeFormat(locale, options).format(new Date(y, m - 1, d));
}

export const SHORT_DATE: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' };
export const LONG_DATE: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' };
