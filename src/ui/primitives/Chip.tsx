import type { Icon } from './icons';
import styles from './Chip.module.css';

export interface ChipProps {
  label: string;
  icon?: Icon;
  /** Set for a toggle chip; leave out for a plain action chip. */
  selected?: boolean;
  /** Without onClick the chip is static text. */
  onClick?: () => void;
}

export function Chip({ label, icon: Icon, selected, onClick }: ChipProps) {
  const content = (
    <>
      {Icon && <Icon size={16} />}
      {label}
    </>
  );
  if (!onClick) return <span className={styles.chip}>{content}</span>;
  return (
    <button type="button" className={styles.chip} aria-pressed={selected} onClick={onClick}>
      {content}
    </button>
  );
}
