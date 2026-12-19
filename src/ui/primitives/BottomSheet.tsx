import type { ComponentChildren } from 'preact';
import { useId } from 'preact/hooks';
import { t } from '@/shared/i18n';
import { IconButton } from './Button';
import { CloseIcon } from './icons';
import { useModal } from './useModal';
import styles from './BottomSheet.module.css';

export interface BottomSheetProps {
  open: boolean;
  /** Called when the user dismisses it: the close button, Escape, back, or a tap outside. */
  onClose: () => void;
  title: string;
  children?: ComponentChildren;
}

export function BottomSheet({ open, onClose, title, children }: BottomSheetProps) {
  const titleId = useId();
  const modal = useModal(open, onClose);
  return (
    <dialog {...modal} className={styles.sheet} aria-labelledby={titleId}>
      {open && (
        <div className={styles.content}>
          <div className={styles.handle} />
          <header className={styles.header}>
            <h2 id={titleId} className={styles.title}>
              {title}
            </h2>
            {/* No gesture-only actions (spec §10): the sheet always has a visible close. */}
            <IconButton label={t('action.close')} icon={CloseIcon} onClick={onClose} />
          </header>
          {children}
        </div>
      )}
    </dialog>
  );
}
