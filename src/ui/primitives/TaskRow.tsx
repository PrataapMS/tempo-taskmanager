import { Checkbox, type PriorityLevel } from './Checkbox';
import { t } from '@/shared/i18n';
import { CheckIcon, DragHandleIcon, MoveDownIcon, MoveUpIcon, SubtasksIcon } from './icons';
import { LabelTag, type LabelTagProps } from './LabelTag';
import type { RowReorder } from './reorder';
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
  /** Set by the TaskList of a reorderable list; adds the grip and the Move up and Move down buttons. */
  reorder?: RowReorder;
}

/** Marks the grip, so a drag that starts there is not also a swipe. */
export const REORDER_HANDLE = 'data-reorder-handle';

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
  reorder,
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
        onPointerDown={(event) => {
          if (!(event.target as Element).closest(`[${REORDER_HANDLE}]`)) swipe.handlers.onPointerDown(event);
        }}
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
        {reorder && (
          <div className={styles.reorder}>
            <span className={styles.moves}>
              <button
                type="button"
                className={styles.move}
                data-move="up"
                aria-label={t('task.moveUp', { title })}
                disabled={!reorder.onMoveUp}
                onClick={reorder.onMoveUp}
              >
                <MoveUpIcon size={20} />
              </button>
              <button
                type="button"
                className={styles.move}
                data-move="down"
                aria-label={t('task.moveDown', { title })}
                disabled={!reorder.onMoveDown}
                onClick={reorder.onMoveDown}
              >
                <MoveDownIcon size={20} />
              </button>
            </span>
            {reorder.draggable && (
              <span className={styles.grip} {...{ [REORDER_HANDLE]: '' }} aria-hidden="true">
                <DragHandleIcon size={20} />
              </span>
            )}
          </div>
        )}
      </div>
    </li>
  );
}
