import { isPriority, type Priority } from './task';

export type QuickAddKind = 'project' | 'label' | 'priority';

/** One `#project`, `@label` or `!priority` found in the line. `end` is exclusive; `value` has no marker. */
export interface QuickAddToken {
  kind: QuickAddKind;
  /** The project or label name, or '1' to '4' for a priority. */
  value: string;
  start: number;
  end: number;
}

export interface QuickAddParse {
  /** The line without any token. */
  title: string;
  tokens: QuickAddToken[];
}

const MARKERS: Record<string, QuickAddKind> = { '#': 'project', '@': 'label', '!': 'priority' };
const MARKER_OF: Record<QuickAddKind, string> = { project: '#', label: '@', priority: '!' };

// A marker counts only at the start of the line or after whitespace, so `a@b.com` and `C#` stay
// text, and `\#` escapes it. A name is a quoted run or letters, digits, `_` and `-`. A priority is a
// single digit 1 to 4 that no letter or digit follows.
const TOKEN = /(?<=^|\s)([#@])(?:"([^"]+)"|([\p{L}\p{N}_-]+))|(?<=^|\s)(!)([1-4])(?![\p{L}\p{N}_])/gu;

export function parseQuickAdd(text: string): QuickAddParse {
  const tokens: QuickAddToken[] = [];
  for (const m of text.matchAll(TOKEN)) {
    const marker = m[1] ?? m[4]!;
    const value = (m[2] ?? m[3] ?? m[5])!.trim();
    if (!value) continue;
    tokens.push({ kind: MARKERS[marker]!, value, start: m.index, end: m.index + m[0].length });
  }
  return { title: titleWithout(text, tokens), tokens };
}

/** The line without the given tokens, spaces tidied and `\#`, `\@`, `\!` unescaped. */
export function titleWithout(text: string, tokens: readonly QuickAddToken[]): string {
  let out = '';
  let at = 0;
  for (const token of [...tokens].sort((a, b) => a.start - b.start)) {
    out += `${text.slice(at, token.start)} `;
    at = token.end;
  }
  out += text.slice(at);
  return out
    .replace(/(?<=^|\s)\\(?=[#@!])/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** The token as typed: `#Work`, or `#"Home chores"` when the name needs quotes. */
export function formatToken(kind: QuickAddKind, value: string): string {
  const plain = kind === 'priority' || /^[\p{L}\p{N}_-]+$/u.test(value);
  return plain ? MARKER_OF[kind] + value : `${MARKER_OF[kind]}"${value.replaceAll('"', '')}"`;
}

/** The line with the token's text replaced, so a chip correction edits what the user typed. */
export function replaceToken(text: string, token: QuickAddToken, value: string): string {
  return text.slice(0, token.start) + formatToken(token.kind, value) + text.slice(token.end);
}

export function removeToken(text: string, token: QuickAddToken): string {
  const before = text.slice(0, token.start).replace(/\s+$/, '');
  const after = text.slice(token.end).replace(/^\s+/, '');
  return before && after ? `${before} ${after}` : before + after;
}

export const tokenPriority = (token: QuickAddToken): Priority => {
  const n = Number(token.value);
  return isPriority(n) ? n : 4;
};

/** The item whose name matches, ignoring case and accents. */
export function findByName<T extends { name: string }>(items: readonly T[], name: string): T | undefined {
  return items.find((item) => item.name.localeCompare(name, undefined, { sensitivity: 'base' }) === 0);
}
