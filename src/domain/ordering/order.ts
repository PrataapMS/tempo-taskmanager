import { generateKeyBetween, generateNKeysBetween } from 'fractional-indexing';

/**
 * Fractional order keys (spec §4): moving an item writes only that item.
 * `null` means the start or the end of the list.
 */
export const orderBetween = (before: string | null, after: string | null): string =>
  generateKeyBetween(before, after);

export const ordersBetween = (before: string | null, after: string | null, n: number): string[] =>
  generateNKeysBetween(before, after, n);

/**
 * The key that places an item right after `afterId` (first when null) among `others`, which are the
 * other items of the list in order. Undefined when `afterId` is not among them. Two items can share a
 * key (keys are not unique); then the id breaks the tie, so the new key repeats theirs.
 */
export const orderAfter = (
  others: { id: string; order: string }[],
  afterId: string | null,
): string | undefined => {
  const at = afterId === null ? 0 : others.findIndex((o) => o.id === afterId) + 1;
  if (at === 0 && afterId !== null) return undefined;
  const before = others[at - 1]?.order ?? null;
  const after = others[at]?.order ?? null;
  return before !== null && before === after ? before : orderBetween(before, after);
};

// Keys compare by code unit, not by locale, so never use localeCompare here.
export const compareOrder = <T extends { order: string; id: string }>(a: T, b: T): number =>
  a.order < b.order ? -1 : a.order > b.order ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
