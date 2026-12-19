import type { ComponentChildren } from 'preact';
import { useId } from 'preact/hooks';
import styles from './ListGroup.module.css';

export interface ListGroupProps {
  title: string;
  /** A control in the header, such as a Reschedule button. */
  action?: ComponentChildren;
  tone?: 'default' | 'danger';
  /** TaskRow items. */
  children: ComponentChildren;
}

export function ListGroup({ title, action, tone = 'default', children }: ListGroupProps) {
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
      {/* role="list" keeps list semantics in Safari, which drops them with list-style: none. */}
      <ul className={styles.list} role="list">
        {children}
      </ul>
    </section>
  );
}
