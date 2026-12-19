import type { ErrorEntry } from '@/application/ports';

/** Spec §12: the log keeps the last 200 entries. */
export const ERROR_LOG_LIMIT = 200;

const MAX_MESSAGE = 500;
const MAX_STACK = 2000;

// Spec §12: keys are never logged or included in error reports. Applied when an entry is recorded
// and again when the report is built.
const SECRET_PATTERNS: [RegExp, string][] = [
  [/\bBearer\s+[\w.~+/=-]+/gi, 'Bearer [redacted]'],
  [
    /\b(api[_-]?key|key|token|secret|password|authorization)(["']?\s*[:=]\s*["']?)[^\s"'&,;]+/gi,
    '$1$2[redacted]',
  ],
  [/\bsk-[\w-]{16,}/g, '[redacted]'],
  [/\bAIza[\w-]{30,}/g, '[redacted]'],
  // Any long unbroken token is more likely a key than anything useful in a report.
  [/[A-Za-z0-9_-]{32,}/g, '[redacted]'],
];

export function redactSecrets(text: string): string {
  return SECRET_PATTERNS.reduce((out, [pattern, replacement]) => out.replace(pattern, replacement), text);
}

export function sanitizeEntry(entry: ErrorEntry): ErrorEntry {
  const message = redactSecrets(entry.message).slice(0, MAX_MESSAGE);
  return entry.stack
    ? { at: entry.at, message, stack: redactSecrets(entry.stack).slice(0, MAX_STACK) }
    : { at: entry.at, message };
}

/** Plain text for the user to paste into a bug report. */
export function buildErrorReport(input: {
  entries: ErrorEntry[];
  appVersion: string;
  userAgent: string;
  now: number;
}): string {
  const lines = [
    'Tempo error report',
    `Version: ${input.appVersion}`,
    `Created: ${new Date(input.now).toISOString()}`,
    `Browser: ${input.userAgent}`,
    `Entries: ${input.entries.length}`,
  ];
  for (const entry of input.entries.map(sanitizeEntry)) {
    lines.push('', `[${new Date(entry.at).toISOString()}] ${entry.message}`);
    if (entry.stack) lines.push(entry.stack);
  }
  return lines.join('\n');
}
