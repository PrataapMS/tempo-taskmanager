import { useEffect } from 'preact/hooks';

// Spec §10: the app restores the last tab and its scroll position after being killed. localStorage
// rather than IndexedDB, because the start route is chosen synchronously before the first render.
const KEY = 'tempo.place';
const RESTORE_FRAMES = 60;

interface Place {
  tab?: string;
  scroll: Record<string, number>;
}

function read(): Place {
  try {
    const place = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Place>;
    return { tab: typeof place.tab === 'string' ? place.tab : undefined, scroll: place.scroll ?? {} };
  } catch {
    return { scroll: {} };
  }
}

function write(change: (place: Place) => void) {
  const place = read();
  change(place);
  try {
    localStorage.setItem(KEY, JSON.stringify(place));
  } catch {
    // Storage full or blocked: the app still works, it just opens on the default tab.
  }
}

/** The tab the app was last on, if it is one of `tabs`. */
export const lastTab = (tabs: readonly string[], fallback: string): string => {
  const { tab } = read();
  return tab && tabs.includes(tab) ? tab : fallback;
};

/**
 * Remembers `path` as the last tab and keeps its scroll position. When a tab opens, its saved position
 * is restored as soon as the content is tall enough, unless the user scrolls first.
 */
export function useTabMemory(path: string, tabs: readonly string[]) {
  useEffect(() => {
    if (!tabs.includes(path)) return;
    write((place) => (place.tab = path));

    const target = read().scroll[path] ?? 0;
    let restoring = true;
    let frames = 0;
    let frame = 0;
    const restore = () => {
      window.scrollTo(0, target);
      if (Math.abs(window.scrollY - target) > 1 && frames++ < RESTORE_FRAMES) {
        frame = requestAnimationFrame(restore);
      } else {
        restoring = false;
      }
    };
    restore();

    let pending = 0;
    const onScroll = () => {
      if (restoring || pending) return;
      pending = requestAnimationFrame(() => {
        pending = 0;
        write((place) => (place.scroll[path] = Math.round(window.scrollY)));
      });
    };
    const stopRestoring = () => {
      restoring = false;
      cancelAnimationFrame(frame);
    };
    const userInput = ['wheel', 'touchstart', 'keydown'] as const;
    window.addEventListener('scroll', onScroll, { passive: true });
    userInput.forEach((type) => window.addEventListener(type, stopRestoring, { passive: true }));
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(pending);
      window.removeEventListener('scroll', onScroll);
      userInput.forEach((type) => window.removeEventListener(type, stopRestoring));
    };
  }, [path, tabs]);
}
