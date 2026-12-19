import { describe, expect, it } from 'vitest';
import { compareOrder, orderBetween, ordersBetween } from './order';

describe('fractional order', () => {
  it('creates keys before, between and after existing keys', () => {
    const first = orderBetween(null, null);
    const last = orderBetween(first, null);
    const middle = orderBetween(first, last);
    const head = orderBetween(null, first);
    expect([last, head, middle, first].sort()).toEqual([head, first, middle, last]);
  });

  it('creates several keys in order', () => {
    const keys = ordersBetween(null, null, 5);
    expect(keys).toHaveLength(5);
    expect([...keys].sort()).toEqual(keys);
  });

  it('sorts by key with byte order, then by id', () => {
    const items = [
      { id: '2', order: 'a1' },
      { id: '1', order: 'a1' },
      { id: '3', order: 'Zz' },
      { id: '4', order: 'a0' },
    ];
    expect(items.sort(compareOrder).map((i) => i.id)).toEqual(['3', '4', '1', '2']);
  });
});
