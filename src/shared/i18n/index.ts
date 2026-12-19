import { en, type MessageKey } from './messages.en';

export const locale: string = (typeof navigator !== 'undefined' && navigator.language) || 'en-IN';

const catalogue: Record<MessageKey, string> = en;

/** Replaces `{name}` placeholders with `vars.name`. */
export function t(key: MessageKey, vars?: Record<string, string | number>): string {
  const message = catalogue[key];
  if (!vars) return message;
  return message.replace(/\{(\w+)\}/g, (match, name: string) => (name in vars ? String(vars[name]) : match));
}

export type { MessageKey };
