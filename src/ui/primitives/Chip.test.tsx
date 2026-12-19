import { fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { Chip } from './Chip';

describe('Chip', () => {
  it('is static text without onClick', () => {
    render(<Chip label="#Work" />);
    expect(screen.getByText('#Work')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('is a toggle button with onClick and selected', () => {
    const onClick = vi.fn();
    render(<Chip label="@home" selected onClick={onClick} />);
    const chip = screen.getByRole('button', { name: '@home' });
    expect(chip).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(chip);
    expect(onClick).toHaveBeenCalledOnce();
  });
});
