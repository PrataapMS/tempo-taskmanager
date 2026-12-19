import type { ButtonHTMLAttributes } from 'preact';
import type { Icon } from './icons';
import styles from './Button.module.css';

type NativeButton = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'icon'>;

export interface ButtonProps extends NativeButton {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  icon?: Icon;
}

export function Button({ variant = 'primary', icon: Icon, children, type = 'button', ...rest }: ButtonProps) {
  return (
    <button {...rest} type={type} className={`${styles.button} ${styles[variant]}`}>
      {Icon && <Icon size={20} />}
      {children}
    </button>
  );
}

export interface IconButtonProps extends Omit<NativeButton, 'children'> {
  /** Accessible name; the button shows only the icon. */
  label: string;
  icon: Icon;
  pressed?: boolean;
}

export function IconButton({ label, icon: Icon, pressed, type = 'button', ...rest }: IconButtonProps) {
  return (
    <button {...rest} type={type} className={styles.iconButton} aria-label={label} aria-pressed={pressed}>
      <Icon size={24} />
    </button>
  );
}

/** The round add button floating above the bottom bar (spec §9, §10). */
export function Fab({ label, icon: Icon, type = 'button', ...rest }: Omit<IconButtonProps, 'pressed'>) {
  return (
    <button {...rest} type={type} className={styles.fab} aria-label={label}>
      <Icon size={28} strokeWidth={2.5} />
    </button>
  );
}
