import { en, type MessageKey } from './messages.en';

export const locale: string = (typeof navigator !== 'undefined' && navigator.language) || 'en-IN';

const catalogue: Record<MessageKey, string> = en;

export function t(key: MessageKey): string {
  return catalogue[key];
}

export type { MessageKey };
