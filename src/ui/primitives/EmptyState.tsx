import styles from './EmptyState.module.css';

function Art() {
  return (
    <svg className={styles.art} viewBox="0 0 120 120" fill="none" stroke="currentColor" aria-hidden="true">
      <circle cx="60" cy="60" r="44" stroke-width="3" stroke-dasharray="4 10" stroke-linecap="round" />
      <circle cx="60" cy="60" r="28" stroke-width="3" />
      <path d="M48 60l8 8 16-16" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  );
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <section className={styles.empty} aria-label={title}>
      <Art />
      <h2 className={styles.title}>{title}</h2>
      <p className={styles.body}>{body}</p>
    </section>
  );
}
