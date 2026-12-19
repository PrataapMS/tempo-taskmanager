import type { ComponentChildren } from 'preact';
import styles from './Screen.module.css';

export function Screen({ title, children }: { title: string; children?: ComponentChildren }) {
  return (
    <main className={styles.screen}>
      <h1 className={styles.title}>{title}</h1>
      {children}
    </main>
  );
}
