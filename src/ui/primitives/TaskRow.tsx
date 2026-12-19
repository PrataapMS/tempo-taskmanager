import { Checkbox, type PriorityLevel } from './Checkbox';
import styles from './TaskRow.module.css';

export interface TaskRowProps {
  title: string;
  done: boolean;
  onToggle: (done: boolean) => void;
  /** Opens the task; without it the row body is plain text. */
  onOpen?: () => void;
  priority?: PriorityLevel;
  /** Caption under the title, such as the due date. */
  meta?: string;
  overdue?: boolean;
  /** Project name, shown on the right. */
  project?: string;
}

/** One task in a ListGroup. Renders an `<li>`. */
export function TaskRow({ title, done, onToggle, onOpen, priority, meta, overdue, project }: TaskRowProps) {
  const body = (
    <>
      <span className={styles.title}>{title}</span>
      {meta && <span className={`${styles.meta} ${overdue ? styles.overdue : ''}`}>{meta}</span>}
    </>
  );
  return (
    <li className={`${styles.row} ${done ? styles.done : ''}`}>
      <Checkbox label={title} checked={done} onChange={onToggle} priority={priority} />
      {onOpen ? (
        <button type="button" className={styles.main} onClick={onOpen}>
          {body}
        </button>
      ) : (
        <div className={styles.main}>{body}</div>
      )}
      {project && <span className={styles.project}>{project}</span>}
    </li>
  );
}
