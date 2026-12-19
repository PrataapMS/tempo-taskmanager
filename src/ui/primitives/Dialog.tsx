import type { ComponentChildren } from 'preact';
import { useId } from 'preact/hooks';
import { useModal } from './useModal';
import styles from './Dialog.module.css';

export interface DialogProps {
  open: boolean;
  /** Called when the user dismisses it: Escape, back, or a tap outside. */
  onClose: () => void;
  title: string;
  children?: ComponentChildren;
  /** Buttons at the bottom; the first focusable element gets focus on open. */
  actions?: ComponentChildren;
}

export function Dialog({ open, onClose, title, children, actions }: DialogProps) {
  const titleId = useId();
  const modal = useModal(open, onClose);
  return (
    <dialog {...modal} className={styles.dialog} aria-labelledby={titleId}>
      {open && (
        <div className={styles.content}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          {children}
          {actions && <div className={styles.actions}>{actions}</div>}
        </div>
      )}
    </dialog>
  );
}
