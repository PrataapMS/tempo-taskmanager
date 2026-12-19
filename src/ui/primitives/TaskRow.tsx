import { Checkbox, type PriorityLevel } from './Checkbox';
import { t } from '@/shared/i18n';
import { CheckIcon, SubtasksIcon } from './icons';
import { LabelTag, type LabelTagProps } from './LabelTag';
import { useSwipeRight } from './useSwipeRight';
import styles from './TaskRow.module.css';

export interface TaskRowProps {
  title: string;
  done: boolean;
  /** From the checkbox, or a swipe right (spec §10), which toggles the same way. */
  onToggle: (done: boolean) => void;
  /** Opens the task; without it the row body is plain text. */
  onOpen?: () => void;
  priority?: PriorityLevel;
  /** Caption under the title, such as the due date. */
  meta?: string;
  overdue?: boolean;
  /** Project name, shown on the right. */
  project?: string;
  /** Shown under the title. */
  labels?: LabelTagProps[];
  /** Subtasks done out of all, shown as "1/3" under the title. */
  progress?: { done: number; total: number };
}

/** One task in a ListGroup. Renders an `<li>`. */
export function TaskRow({
  title,
  done,
  onToggle,
  onOpen,
  priority,
  meta,
  overdue,
  project,
  labels,
  progress,
}: TaskRowProps) {
  const swipe = useSwipeRight(() => onToggle(!done));
  const body = (
    <>
      <span className={styles.title}>{title}</span>
      {meta && <span className={`${styles.meta} ${overdue ? styles.overdue : ''}`}>{meta}</span>}
      {labels && labels.length > 0 && (
        <span className={styles.labels}>
          {labels.map((label) => (
            <LabelTag key={label.name} {...label} />
          ))}
        </span>
      )}
      {progress && (
        <span className={styles.meta}>
          <span className={styles.progress} aria-hidden="true">
            <SubtasksIcon size={14} />
            {progress.done}/{progress.total}
          </span>
          <span className="visually-hidden">{t('subtask.progress', progress)}</span>
        </span>
      )}
    </>
  );
  return (
    <li className={`${styles.item} ${done ? styles.done : ''}`} data-swiping={swipe.offset > 0 || undefined}>
      <CheckIcon
        className={`${styles.swipeIcon} ${swipe.armed ? styles.armed : ''}`}
        size={24}
        aria-hidden="true"
      />
      <div
        className={styles.row}
        style={swipe.offset ? { transform: `translateX(${swipe.offset}px)` } : undefined}
        {...swipe.handlers}
      >
        <Checkbox label={title} checked={done} onChange={onToggle} priority={priority} />
        {onOpen ? (
          <button type="button" className={styles.main} onClick={onOpen}>
            {body}
          </button>
        ) : (
          <div className={styles.main}>{body}</div>
        )}
        {project && <span className={styles.project}>{project}</span>}
      </div>
    </li>
  );
}
