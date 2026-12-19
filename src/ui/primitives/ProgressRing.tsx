import { t } from '@/shared/i18n';
import styles from './ProgressRing.module.css';

const RADIUS = 24;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export interface ProgressRingProps {
  done: number;
  total: number;
  /** Accessible name, such as "Today's progress". */
  label: string;
}

/** Shows "4 of 7 done" (spec §9). */
export function ProgressRing({ done, total, label }: ProgressRingProps) {
  const fraction = total > 0 ? Math.min(done / total, 1) : 0;
  return (
    <div
      className={styles.ring}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={done}
      aria-valuetext={t('progress.value', { done, total })}
    >
      <svg className={styles.svg} viewBox="0 0 56 56" aria-hidden="true">
        <circle className={styles.track} cx="28" cy="28" r={RADIUS} />
        <circle
          className={styles.bar}
          cx="28"
          cy="28"
          r={RADIUS}
          stroke-dasharray={CIRCUMFERENCE}
          stroke-dashoffset={CIRCUMFERENCE * (1 - fraction)}
        />
      </svg>
      <span className={styles.count} aria-hidden="true">
        {done}/{total}
      </span>
    </div>
  );
}
