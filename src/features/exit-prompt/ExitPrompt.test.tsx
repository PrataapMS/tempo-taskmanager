import { act, fireEvent, render, screen } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Router } from 'wouter-preact';
import type { AppLifecycle } from '@/application/ports';
import { ExitPrompt } from './ExitPrompt';

function fakeLifecycle() {
  let handler = () => {};
  const lifecycle = {
    onBack: vi.fn((h: () => void) => {
      handler = h;
      return () => {};
    }),
    stay: vi.fn(),
    exit: vi.fn(),
  } satisfies AppLifecycle;
  // What the adapter does when Back lands below the app's entries.
  const back = (urlBelow: string) =>
    act(() => {
      history.replaceState(null, '', urlBelow);
      handler();
    });
  return { lifecycle, back };
}

afterEach(() => history.replaceState(null, '', '/'));

describe('ExitPrompt', () => {
  it('asks before leaving and keeps the current screen', async () => {
    history.replaceState(null, '', '/inbox');
    const { lifecycle, back } = fakeLifecycle();
    render(
      <Router>
        <ExitPrompt lifecycle={lifecycle} />
      </Router>,
    );

    await back('/today');
    expect(location.pathname).toBe('/inbox');
    expect(screen.getByRole('dialog', { name: 'Exit Tempo?' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Stay' }));
    expect(lifecycle.stay).toHaveBeenCalledOnce();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await back('/today');
    fireEvent.click(screen.getByRole('button', { name: 'Exit' }));
    expect(lifecycle.exit).toHaveBeenCalledOnce();
  });

  it('only closes a deep-linked sheet', async () => {
    history.replaceState(null, '', '/inbox?task=t1');
    const { lifecycle, back } = fakeLifecycle();
    render(
      <Router>
        <ExitPrompt lifecycle={lifecycle} />
      </Router>,
    );

    await back('/inbox?task=t1');
    expect(location.pathname + location.search).toBe('/inbox');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(lifecycle.stay).toHaveBeenCalledOnce();
  });
});
