import { useEffect, useRef } from 'preact/hooks';

/**
 * Drives a native modal <dialog> from an `open` prop. showModal() gives focus trapping, an inert
 * page behind and Escape (or the Android back gesture) to close, with no library (spec §12).
 */
export function useModal(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDialogElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const pressedOnBackdrop = useRef(false);
  const latest = useRef({ open, onClose });
  latest.current = { open, onClose };

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => () => restoreFocus(), []);

  function restoreFocus() {
    const target = returnFocus.current;
    returnFocus.current = null;
    // The browser fires `close` a frame late; by then focus may have moved on and must stay there.
    const active = document.activeElement;
    const stranded = !active || active === document.body || ref.current?.contains(active);
    if (target?.isConnected && stranded) target.focus();
  }

  return {
    ref,
    // Fires for our own close() and when the browser closes it (Escape, back gesture).
    onClose: () => {
      restoreFocus();
      if (latest.current.open) latest.current.onClose();
    },
    // A click on the backdrop targets the <dialog> itself, since its content fills it.
    // Both press and release must land there, so a text selection dragged out does not close it.
    onPointerDown: (event: PointerEvent) => {
      pressedOnBackdrop.current = event.target === event.currentTarget;
    },
    onClick: (event: MouseEvent) => {
      if (pressedOnBackdrop.current && event.target === event.currentTarget) latest.current.onClose();
      pressedOnBackdrop.current = false;
    },
  };
}
