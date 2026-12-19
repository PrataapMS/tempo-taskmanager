import { ProjectMark } from './ProjectMark';
import styles from './LabelTag.module.css';

export interface LabelTagProps {
  name: string;
  /** One of the project colour names; without it the dot is neutral. */
  color?: string;
}

/** A label: its colour as a dot, and its name, so colour is never the only signal. */
export function LabelTag({ name, color }: LabelTagProps) {
  return (
    <span className={styles.tag}>
      <ProjectMark color={color ?? 'none'} />
      <span className={styles.name}>{name}</span>
    </span>
  );
}
