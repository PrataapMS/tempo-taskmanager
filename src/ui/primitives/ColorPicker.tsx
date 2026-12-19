import { useId } from 'preact/hooks';
import styles from './ColorPicker.module.css';

export interface ColorOption {
  /** A project colour name, such as 'mint', or 'none' for a neutral swatch. */
  value: string;
  label: string;
}

export interface ColorPickerProps {
  label: string;
  options: readonly ColorOption[];
  value: string;
  onChange: (value: string) => void;
}

/** Colour swatches as native radio buttons, so arrow keys move the selection. */
export function ColorPicker({ label, options, value, onChange }: ColorPickerProps) {
  const name = useId();
  return (
    <fieldset className={styles.picker}>
      <legend className={styles.legend}>{label}</legend>
      <div className={styles.swatches}>
        {options.map((option) => (
          <label key={option.value} className={styles.option} data-color={option.value}>
            <input
              type="radio"
              className={styles.input}
              name={name}
              value={option.value}
              aria-label={option.label}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            <span className={styles.swatch} />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
