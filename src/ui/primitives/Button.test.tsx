import { fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { Button, Fab, IconButton } from './Button';
import { AddIcon, CloseIcon } from './icons';

describe('Button', () => {
  it('is a plain button by default, so it never submits a form', () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save</Button>);
    const button = screen.getByRole('button', { name: 'Save' });
    expect(button).toHaveAttribute('type', 'button');
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe('IconButton', () => {
  it('is named by its label, with the icon hidden from screen readers', () => {
    render(<IconButton label="Close" icon={CloseIcon} />);
    const button = screen.getByRole('button', { name: 'Close' });
    expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('exposes a toggle state', () => {
    render(<IconButton label="Pin" icon={CloseIcon} pressed />);
    expect(screen.getByRole('button', { name: 'Pin' })).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('Fab', () => {
  it('is named by its label', () => {
    render(<Fab label="Add task" icon={AddIcon} />);
    expect(screen.getByRole('button', { name: 'Add task' })).toBeInTheDocument();
  });
});
