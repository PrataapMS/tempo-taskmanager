import { fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { Checkbox } from './Checkbox';

describe('Checkbox', () => {
  it('is a native checkbox named by its label', () => {
    const onChange = vi.fn();
    render(<Checkbox label="Buy milk" checked={false} onChange={onChange} />);
    const box = screen.getByRole('checkbox', { name: 'Buy milk' });
    expect(box).not.toBeChecked();
    fireEvent.click(box);
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('describes the priority for screen readers, not by colour alone', () => {
    render(<Checkbox label="Pay rent" checked onChange={() => {}} priority={1} />);
    const box = screen.getByRole('checkbox', { name: 'Pay rent' });
    expect(box).toBeChecked();
    expect(box).toHaveAccessibleDescription('Priority 1');
  });

  it('has no description without a priority', () => {
    render(<Checkbox label="Stretch" checked={false} onChange={() => {}} />);
    expect(screen.getByRole('checkbox')).not.toHaveAttribute('aria-describedby');
  });
});
