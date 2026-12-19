import { fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { TextField } from './TextField';

describe('TextField', () => {
  it('is labelled and reports input', () => {
    const onInput = vi.fn();
    render(<TextField label="Title" value="" onInput={onInput} />);
    const input = screen.getByRole('textbox', { name: 'Title' });
    fireEvent.input(input, { target: { value: 'Buy milk' } });
    expect(onInput).toHaveBeenCalledWith('Buy milk');
  });

  it('links hint and error as its description and marks it invalid', () => {
    render(<TextField label="Title" value="" onInput={() => {}} hint="Keep it short" error="Required" />);
    const input = screen.getByRole('textbox', { name: 'Title' });
    expect(input).toHaveAccessibleDescription('Keep it short Required');
    expect(input).toBeInvalid();
  });

  it('renders a textarea when multiline', () => {
    render(<TextField label="Notes" value="hi" onInput={() => {}} multiline />);
    expect(screen.getByRole('textbox', { name: 'Notes' }).tagName).toBe('TEXTAREA');
  });
});
