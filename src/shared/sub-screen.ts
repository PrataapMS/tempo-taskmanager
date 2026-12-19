const DEPTH = 'tempoDepth';

type Navigate = (to: string, options?: { replace?: boolean }) => void;

const depth = () => Number((history.state as Record<string, unknown> | null)?.[DEPTH] ?? 0);

/**
 * History state for a Link to a sub-screen, a screen opened from a tab such as a project or
 * Settings. It pushes, so Back returns to the tab, and it records how deep it is.
 */
export const subScreenState = () => ({ [DEPTH]: depth() + 1 });

/**
 * Goes to a tab root. Sub-screen entries are dropped first, so the tab replaces the entry the
 * sub-screens were opened from and Back never walks back through tabs (spec §10).
 */
export function goToRoot(to: string, navigate: Navigate) {
  const steps = depth();
  if (steps === 0) {
    navigate(to, { replace: true });
    return;
  }
  addEventListener('popstate', () => navigate(to, { replace: true }), { once: true });
  history.go(-steps);
}
