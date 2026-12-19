import styles from './ProjectMark.module.css';

export interface ProjectMarkProps {
  /** One of the project colour names, or 'none' for neutral; other names show violet. */
  color: string;
  emoji?: string;
}

/** A project's colour, with its emoji inside when it has one. Decorative: the name sits next to it. */
export function ProjectMark({ color, emoji }: ProjectMarkProps) {
  return (
    <span className={`${styles.mark} ${emoji ? styles.emoji : ''}`} data-color={color} aria-hidden="true">
      {emoji}
    </span>
  );
}
