import { useEffect, useRef, useState } from 'preact/hooks';
import { t } from '@/shared/i18n';
import styles from './Snackbar.module.css';

/** Spec §10: the Undo snackbar stays for 6 seconds. */
export const SNACKBAR_DURATION_MS = 6000;

export interface SnackbarProps {
  /** The message to show; null hides the snackbar. */
  message: string | null;
  /** Shows an action button (Undo unless actionLabel says otherwise). */
  onAction?: () => void;
  actionLabel?: string;
  /** Called when it times out or after the action. */
  onDismiss: () => void;
  duration?: number;
  /** A new value restarts the timer for an identical message, such as two deletes in a row. */
  resetKey?: unknown;
}

export function Snackbar({
  message,
  onAction,
  actionLabel,
  onDismiss,
  duration = SNACKBAR_DURATION_MS,
  resetKey,
}: SnackbarProps) {
  // The timer pauses while the pointer or focus is on it, so there is time to reach Undo.
  const [paused, setPaused] = useState(false);
  const dismiss = useRef(onDismiss);
  dismiss.current = onDismiss;

  useEffect(() => setPaused(false), [message, resetKey]);

  useEffect(() => {
    if (!message || paused) return;
    const timer = setTimeout(() => dismiss.current(), duration);
    return () => clearTimeout(timer);
  }, [message, paused, duration, resetKey]);

  return (
    // The live region stays mounted so screen readers announce each new message.
    <div className={styles.region} role="status">
      {message && (
        <div
          key={message}
          className={styles.snackbar}
          onPointerEnter={() => setPaused(true)}
          onPointerLeave={() => setPaused(false)}
          onFocusIn={() => setPaused(true)}
          onFocusOut={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused(false);
          }}
        >
          <span className={styles.message}>{message}</span>
          {onAction && (
            <button
              type="button"
              className={styles.action}
              onClick={() => {
                setPaused(false);
                onAction();
                onDismiss();
              }}
            >
              {actionLabel ?? t('action.undo')}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
