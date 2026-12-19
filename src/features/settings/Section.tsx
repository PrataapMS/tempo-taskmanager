import type { ComponentChildren } from 'preact';
import { useId } from 'preact/hooks';
import styles from './SettingsScreen.module.css';

export function Section({ title, children }: { title: string; children: ComponentChildren }) {
  const id = useId();
  return (
    <section className={styles.section} aria-labelledby={id}>
      <h2 id={id} className={styles.heading}>
        {title}
      </h2>
      <div className={styles.card}>{children}</div>
    </section>
  );
}
