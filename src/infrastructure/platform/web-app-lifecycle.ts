import type { AppLifecycle } from '@/application/ports';

const BASE = 'tempoBase';
// Time for history.back() to leave the page before falling back to window.close().
const EXIT_TIMEOUT_MS = 300;

type HistoryState = Record<string, unknown> | null;

/**
 * Back at the root of the web app (spec §10). On the first user input it marks the current history
 * entry as the base and pushes a guard entry on top of it; tabs replace that entry and sheets push
 * above it. Back from the guard lands on the base, which calls the handler instead of leaving.
 * Browsers skip history entries pushed without a user gesture, so the guard is pushed only from an
 * input event or a Stay click.
 */
export function createWebAppLifecycle(win: Window = window): AppLifecycle & { dispose(): void } {
  const handlers = new Set<() => void>();
  let armed = false;
  let asking = false;
  let exiting = false;
  let moved = false;
  let left = false;

  const state = () => win.history.state as HistoryState;
  const atBase = () => state()?.[BASE] === true;

  function arm() {
    if (armed || asking || exiting) return;
    armed = true;
    const { href } = win.location;
    win.history.replaceState({ ...state(), [BASE]: true }, '', href);
    win.history.pushState(null, '', href);
  }

  function onInput(event: Event) {
    // Escape does not count as a user gesture.
    if (event instanceof KeyboardEvent && event.key === 'Escape') return;
    arm();
  }

  function onPopState() {
    moved = true;
    if (!atBase()) return;
    if (exiting) {
      // An older base, left by a reload: keep going back.
      win.history.back();
      return;
    }
    armed = false;
    asking = true;
    handlers.forEach((handler) => handler());
  }

  function onPageHide() {
    left = true;
  }

  function onPageShow() {
    left = false;
    exiting = false;
  }

  win.addEventListener('pointerup', onInput, true);
  win.addEventListener('keydown', onInput, true);
  win.addEventListener('popstate', onPopState);
  win.addEventListener('pagehide', onPageHide);
  win.addEventListener('pageshow', onPageShow);

  return {
    onBack(handler) {
      handlers.add(handler);
      return () => handlers.delete(handler);
    },
    stay() {
      asking = false;
      // Without a gesture the guard would be skipped, so wait for the next input instead.
      if (win.navigator.userActivation?.isActive ?? true) arm();
    },
    exit() {
      asking = false;
      exiting = true;
      moved = false;
      win.history.back();
      win.setTimeout(() => {
        exiting = false;
        // Back went nowhere, so the app is the first entry (an installed app or a new tab). Closing
        // may be refused; then the next system Back leaves, and the next input arms the guard again.
        if (!left && !moved) win.close();
      }, EXIT_TIMEOUT_MS);
    },
    dispose() {
      win.removeEventListener('pointerup', onInput, true);
      win.removeEventListener('keydown', onInput, true);
      win.removeEventListener('popstate', onPopState);
      win.removeEventListener('pagehide', onPageHide);
      win.removeEventListener('pageshow', onPageShow);
    },
  };
}
