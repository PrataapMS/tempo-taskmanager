import { signal, useSignal, type ReadonlySignal } from '@preact/signals';
import { useEffect, type Inputs } from 'preact/hooks';

/** The shape of a repository `watch(query, cb)` call with the query bound. */
export type Subscribe<T> = (cb: (value: T) => void) => () => void;

/**
 * Feeds a repository watch into a signal (spec §3, Observer). The value is `undefined` until the
 * first result arrives, so screens can tell "loading" from "empty".
 */
export function watchSignal<T>(subscribe: Subscribe<T>): {
  value: ReadonlySignal<T | undefined>;
  stop: () => void;
} {
  const value = signal<T | undefined>(undefined);
  const stop = subscribe((v) => (value.value = v));
  return { value, stop };
}

/** Component form of watchSignal: subscribes on mount and again when `deps` change. */
export function useWatch<T>(subscribe: Subscribe<T>, deps: Inputs): ReadonlySignal<T | undefined> {
  const value = useSignal<T | undefined>(undefined);
  useEffect(() => subscribe((v) => (value.value = v)), deps);
  return value;
}
