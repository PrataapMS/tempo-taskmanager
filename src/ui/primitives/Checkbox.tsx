import { useId } from 'preact/hooks';
import { t } from '@/shared/i18n';
import { CheckIcon } from './icons';
import styles from './Checkbox.module.css';

export type PriorityLevel = 1 | 2 | 3 | 4;

export interface CheckboxProps {
  /** Accessible name, usually the task title. */
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  priority?: PriorityLevel;
  disabled?: boolean;
}

export function Checkbox({ label, checked, onChange, priority, disabled }: CheckboxProps) {
  const priorityId = useId();
  return (
    <span className={styles.checkbox} data-priority={priority}>
      <input
        type="checkbox"
        className={styles.input}
        checked={checked}
        disabled={disabled}
        aria-label={label}
        aria-describedby={priority ? priorityId : undefined}
        onChange={(event) => onChange(event.currentTarget.checked)}
      />
      <span className={styles.ring}>
        <CheckIcon className={styles.check} size={16} strokeWidth={3} />
      </span>
      {priority && (
        <span id={priorityId} className="visually-hidden">
          {t(`priority.${priority}`)}
        </span>
      )}
    </span>
  );
}
