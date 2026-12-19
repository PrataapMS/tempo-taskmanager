import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createWebAppLifecycle } from './web-app-lifecycle';

const nextPopState = () =>
  new Promise<void>((resolve) => addEventListener('popstate', () => resolve(), { once: true }));

async function back() {
  const popped = nextPopState();
  history.back();
  await popped;
}

const input = () => window.dispatchEvent(new Event('pointerup'));

let lifecycle: ReturnType<typeof createWebAppLifecycle>;
let onBack: ReturnType<typeof vi.fn<() => void>>;

beforeEach(() => {
  history.pushState(null, '', '/before');
  history.pushState(null, '', '/today');
  lifecycle = createWebAppLifecycle();
  onBack = vi.fn<() => void>();
  lifecycle.onBack(onBack);
});

afterEach(() => {
  lifecycle.dispose();
  vi.restoreAllMocks();
});

describe('web app lifecycle', () => {
  it('pushes the guard entry only after user input', () => {
    const length = history.length;
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(history.length).toBe(length);
    input();
    input();
    expect(history.length).toBe(length + 1);
  });

  it('calls the handler when Back reaches the base, and the guard returns on Stay', async () => {
    input();
    history.replaceState(null, '', '/inbox');
    await back();
    expect(onBack).toHaveBeenCalledOnce();

    // While the app asks, input does not push the guard again.
    const length = history.length;
    input();
    expect(history.length).toBe(length);

    lifecycle.stay();
    await back();
    expect(onBack).toHaveBeenCalledTimes(2);
  });

  it('does not call the handler when Back closes a pushed sheet', async () => {
    input();
    history.pushState(null, '', '/today?task=new');
    await back();
    expect(onBack).not.toHaveBeenCalled();
    expect(location.pathname).toBe('/today');
  });

  it('exits by going back past the base', async () => {
    const close = vi.spyOn(window, 'close').mockImplementation(() => {});
    input();
    await back();
    const left = nextPopState();
    lifecycle.exit();
    await left;
    expect(location.pathname).toBe('/before');
    await new Promise((resolve) => setTimeout(resolve, 350));
    expect(onBack).toHaveBeenCalledOnce();
    expect(close).not.toHaveBeenCalled();
  });
});
