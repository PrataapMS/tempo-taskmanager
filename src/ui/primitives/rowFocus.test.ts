import { describe, expect, it } from 'vitest';
import { focusAfterRemoval } from './rowFocus';

describe('focusAfterRemoval', () => {
  it('picks the next row', () => {
    expect(focusAfterRemoval(['a', 'b', 'c'], ['a', 'c'], 'b')).toBe('c');
  });

  it('picks the previous row when the last one went', () => {
    expect(focusAfterRemoval(['a', 'b', 'c'], ['a', 'b'], 'c')).toBe('b');
  });

  it('skips rows that went at the same time', () => {
    expect(focusAfterRemoval(['a', 'b', 'c', 'd'], ['a', 'd'], 'b')).toBe('d');
  });

  it('is undefined for an empty list', () => {
    expect(focusAfterRemoval(['a'], [], 'a')).toBeUndefined();
  });
});
