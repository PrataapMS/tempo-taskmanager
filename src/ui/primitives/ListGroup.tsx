import type { ComponentChildren } from 'preact';
import { useId } from 'preact/hooks';
import styles from './ListGroup.module.css';
import type { ReorderHandler } from './reorder';
import { TaskList } from './TaskList';

export interface ListGroupProps {
  title: string;
  /** A control in the header, such as a Reschedule button. */
  action?: ComponentChildren;
  tone?: 'default' | 'danger';
  /** TaskRow items, each with the task id as its `key`. */
  children: ComponentChildren;
  /** Makes the rows reorderable; see TaskList. */
  onReorder?: ReorderHandler;
}

export function ListGroup({ title, action, tone = 'default', children, onReorder }: ListGroupProps) {
  const titleId = useId();
  return (
    <section
      className={`${styles.group} ${tone === 'danger' ? styles.danger : ''}`}
      aria-labelledby={titleId}
    >
      <header className={styles.header}>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        {action}
      </header>
      <TaskList onReorder={onReorder}>{children}</TaskList>
    </section>
  );
}
