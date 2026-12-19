import { describe, expect, it } from 'vitest';
import { afterIdFor } from './reorder';

describe('afterIdFor', () => {
  const ids = ['a', 'b', 'c', 'd'];

  it('names the item above the new position', () => {
    expect(afterIdFor(ids, 3, 1)).toBe('a');
    expect(afterIdFor(ids, 0, 2)).toBe('c');
    expect(afterIdFor(ids, 1, 2)).toBe('c');
    expect(afterIdFor(ids, 2, 1)).toBe('a');
  });

  it('is null for the first place', () => {
    expect(afterIdFor(ids, 2, 0)).toBeNull();
  });
});
