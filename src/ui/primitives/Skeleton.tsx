import styles from './Skeleton.module.css';

/** Placeholder while content loads. Hidden from screen readers; mark the container aria-busy. */
export function Skeleton({ variant = 'line' }: { variant?: 'line' | 'short' | 'circle' }) {
  const extra = variant === 'line' ? '' : styles[variant];
  return <span className={`${styles.skeleton} ${extra}`} aria-hidden="true" />;
}

/** The shape of a TaskRow while tasks load. */
export function TaskRowSkeleton() {
  return (
    <div className={styles.row} aria-hidden="true">
      <Skeleton variant="circle" />
      <div className={styles.lines}>
        <Skeleton />
        <Skeleton variant="short" />
      </div>
    </div>
  );
}
