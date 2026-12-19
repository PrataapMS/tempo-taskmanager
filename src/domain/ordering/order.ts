import { generateKeyBetween, generateNKeysBetween } from 'fractional-indexing';

/**
 * Fractional order keys (spec §4): moving an item writes only that item.
 * `null` means the start or the end of the list.
 */
export const orderBetween = (before: string | null, after: string | null): string =>
  generateKeyBetween(before, after);

export const ordersBetween = (before: string | null, after: string | null, n: number): string[] =>
  generateNKeysBetween(before, after, n);

// Keys compare by code unit, not by locale, so never use localeCompare here.
export const compareOrder = <T extends { order: string; id: string }>(a: T, b: T): number =>
  a.order < b.order ? -1 : a.order > b.order ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
