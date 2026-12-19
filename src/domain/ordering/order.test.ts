import { describe, expect, it } from 'vitest';
import { compareOrder, orderAfter, orderBetween, ordersBetween } from './order';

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

  it('places a key after a given item, first for null, or reports an unknown item', () => {
    const items = [
      { id: 'a', order: 'a0' },
      { id: 'b', order: 'a1' },
    ];
    expect(orderAfter(items, null)! < 'a0').toBe(true);
    const middle = orderAfter(items, 'a')!;
    expect(middle > 'a0' && middle < 'a1').toBe(true);
    expect(orderAfter(items, 'b')! > 'a1').toBe(true);
    expect(orderAfter(items, 'x')).toBeUndefined();
  });

  it('reuses the shared key when the neighbours tie', () => {
    const items = [
      { id: 'a', order: 'a0' },
      { id: 'b', order: 'a0' },
    ];
    expect(orderAfter(items, 'a')).toBe('a0');
  });
});
