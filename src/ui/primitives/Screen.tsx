import type { ComponentChildren } from 'preact';
import styles from './Screen.module.css';

export interface ScreenProps {
  title: string;
  /** Decoration before the title, such as a project's mark. */
  leading?: ComponentChildren;
  /** A control at the end of the title row, such as a menu button. */
  action?: ComponentChildren;
  children?: ComponentChildren;
}

export function Screen({ title, leading, action, children }: ScreenProps) {
  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        {leading}
        <h1 className={styles.title} tabIndex={-1}>
          {title}
        </h1>
        {action}
      </header>
      {children}
    </main>
  );
}
