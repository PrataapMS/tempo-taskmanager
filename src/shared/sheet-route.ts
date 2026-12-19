import { useSearchParams } from 'wouter-preact';

/** Search keys of the sheets and dialogs that are routes. Add one per sheet. */
export type SheetKey = 'task' | 'restore' | 'project' | 'label';

/** The value that opens an editor sheet on a new record. */
export const NEW = 'new';

const PUSHED = 'tempoSheet';

const sheetKeys: Record<SheetKey, true> = { task: true, restore: true, project: true, label: true };

/** Whether a URL search string has a sheet open. */
export function isSheetOpen(search: string) {
  const params = new URLSearchParams(search);
  return Object.keys(sheetKeys).some((key) => params.has(key));
}

/**
 * Sheets and dialogs are routes (spec §10). `open(value)` pushes `?<key>=<value>` onto the current
 * screen's URL, so Back closes the sheet before anything else. `close()` goes back when the app
 * pushed that entry, or replaces it when the sheet came from a deep link, so closing never leaves
 * the app. Render the sheet with `open={value !== null}` and `onClose={close}`.
 */
export function useSheetRoute(key: SheetKey) {
  const [params, setParams] = useSearchParams();
  const value = params.get(key);

  const open = (next: string) =>
    setParams(
      (prev) => {
        const params = new URLSearchParams(prev);
        params.set(key, next);
        return params;
      },
      { state: { [PUSHED]: true } },
    );

  const close = () => {
    if ((history.state as Record<string, unknown> | null)?.[PUSHED]) {
      history.back();
      return;
    }
    setParams(
      (prev) => {
        const params = new URLSearchParams(prev);
        params.delete(key);
        return params;
      },
      { replace: true },
    );
  };

  return { value, open, close };
}
