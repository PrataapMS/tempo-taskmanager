import styles from './WeekStrip.module.css';

export interface WeekStripDay {
  /** 'YYYY-MM-DD' */
  date: string;
  /** Short weekday, such as "Mon". */
  weekday: string;
  /** Day of the month. */
  day: string;
  /** Accessible name, such as "Monday 21 December, 2 tasks". */
  label: string;
  /** The day has tasks; days without any cannot be picked. */
  marked: boolean;
  today?: boolean;
}

export interface WeekStripProps {
  days: WeekStripDay[];
  label: string;
  onSelect: (date: string) => void;
}

/** A row of days (spec §9, §10). Picking a day jumps to it. */
export function WeekStrip({ days, label, onSelect }: WeekStripProps) {
  return (
    <nav aria-label={label}>
      <ul className={styles.strip} role="list">
        {days.map((d) => (
          <li key={d.date} className={styles.item}>
            <button
              type="button"
              className={`${styles.day} ${d.today ? styles.today : ''}`}
              aria-label={d.label}
              aria-current={d.today ? 'date' : undefined}
              disabled={!d.marked}
              onClick={() => onSelect(d.date)}
            >
              <span className={styles.weekday}>{d.weekday}</span>
              <span className={styles.number}>{d.day}</span>
              <span className={`${styles.dot} ${d.marked ? styles.marked : ''}`} />
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
