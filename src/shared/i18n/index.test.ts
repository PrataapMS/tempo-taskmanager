import { describe, expect, it } from 'vitest';
import { t } from '.';

describe('t', () => {
  it('returns the message for a key', () => {
    expect(t('nav.today')).toBe('Today');
  });

  it('fills placeholders and leaves unknown ones', () => {
    expect(t('progress.value', { done: 4, total: 7 })).toBe('4 of 7 done');
    expect(t('progress.value', { done: 4 })).toBe('4 of {total} done');
  });
});
