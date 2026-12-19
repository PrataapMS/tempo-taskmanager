import { describe, expect, it } from 'vitest';
import { DEFAULT_PRIORITY, isPriority, PRIORITIES } from './task';

describe('priority', () => {
  it('is P1 to P4, and P4 is the default', () => {
    expect(PRIORITIES).toEqual([1, 2, 3, 4]);
    expect(DEFAULT_PRIORITY).toBe(4);
  });

  it('accepts only 1 to 4', () => {
    expect([1, 2, 3, 4].every(isPriority)).toBe(true);
    expect([0, 5, '1', null, undefined, 2.5].some(isPriority)).toBe(false);
  });
});
