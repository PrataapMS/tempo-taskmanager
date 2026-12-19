import { act, render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { useWatch, watchSignal, type Subscribe } from './watch-signal';

/** A hand-driven source, like a repository watch. */
function source<T>() {
  const listeners = new Set<(value: T) => void>();
  const subscribe: Subscribe<T> = (cb) => {
    listeners.add(cb);
    return () => listeners.delete(cb);
  };
  return { subscribe, emit: (value: T) => listeners.forEach((cb) => cb(value)), listeners };
}

describe('watchSignal', () => {
  it('is undefined until the first result, then follows the source until stopped', () => {
    const src = source<string[]>();
    const { value, stop } = watchSignal(src.subscribe);
    expect(value.value).toBeUndefined();
    src.emit(['a']);
    expect(value.value).toEqual(['a']);
    stop();
    expect(src.listeners.size).toBe(0);
  });
});

describe('useWatch', () => {
  function Count({ subscribe }: { subscribe: Subscribe<string[]> }) {
    const items = useWatch(subscribe, [subscribe]);
    return <p>{items.value === undefined ? 'loading' : `${items.value.length} items`}</p>;
  }

  it('re-renders on every emission and unsubscribes on unmount', async () => {
    const src = source<string[]>();
    const { unmount } = render(<Count subscribe={src.subscribe} />);
    expect(screen.getByText('loading')).toBeInTheDocument();
    act(() => src.emit(['a', 'b']));
    expect(screen.getByText('2 items')).toBeInTheDocument();
    unmount();
    await vi.waitFor(() => expect(src.listeners.size).toBe(0)); // Preact runs effect cleanup async
  });
});
