import { describe, expect, it } from 'vitest';
import { buildErrorReport, redactSecrets, sanitizeEntry } from './error-report';

describe('redactSecrets', () => {
  it.each([
    ['Authorization: Bearer abc.def-123', 'abc.def-123'],
    ['GET https://api.example.com/v1?key=AIzaSyA1b2c3d4e5f6g7h8i9j0kLmNoPqRsTuVw', 'AIzaSy'],
    ['{"apiKey": "my-secret-value"}', 'my-secret-value'],
    ['failed with sk-proj-abcdefghijklmnopqrstuvwxyz', 'sk-proj'],
    ['token=xyz', 'xyz'],
  ])('removes the key from %s', (text, secret) => {
    const out = redactSecrets(text);
    expect(out).not.toContain(secret);
    expect(out).toContain('[redacted]');
  });

  it('keeps ordinary error text', () => {
    const text = "TypeError: Cannot read properties of undefined (reading 'title')";
    expect(redactSecrets(text)).toBe(text);
  });
});

describe('sanitizeEntry', () => {
  it('caps long messages and stacks', () => {
    const entry = sanitizeEntry({ at: 1, message: 'x '.repeat(1000), stack: 'at f\n'.repeat(1000) });
    expect(entry.message.length).toBeLessThanOrEqual(500);
    expect(entry.stack!.length).toBeLessThanOrEqual(2000);
  });
});

describe('buildErrorReport', () => {
  it('lists the entries under a header, without secrets', () => {
    const report = buildErrorReport({
      entries: [
        { at: Date.UTC(2026, 11, 19, 9), message: 'Boom', stack: 'at save (app.js:1:2)' },
        { at: Date.UTC(2026, 11, 19, 10), message: 'Rejected: Bearer s3cr3t' },
      ],
      appVersion: '1.2.3',
      userAgent: 'TestBrowser/1',
      now: Date.UTC(2026, 11, 19, 11),
    });
    expect(report).toBe(
      [
        'Tempo error report',
        'Version: 1.2.3',
        'Created: 2026-12-19T11:00:00.000Z',
        'Browser: TestBrowser/1',
        'Entries: 2',
        '',
        '[2026-12-19T09:00:00.000Z] Boom',
        'at save (app.js:1:2)',
        '',
        '[2026-12-19T10:00:00.000Z] Rejected: Bearer [redacted]',
      ].join('\n'),
    );
  });
});
