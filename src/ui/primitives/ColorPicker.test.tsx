import { fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { ColorPicker } from './ColorPicker';
import { ProjectMark } from './ProjectMark';

const options = [
  { value: 'violet', label: 'Violet' },
  { value: 'mint', label: 'Mint' },
];

describe('ColorPicker', () => {
  it('is a named group of radios with the current colour checked', () => {
    render(<ColorPicker label="Colour" options={options} value="mint" onChange={() => {}} />);
    expect(screen.getByRole('group', { name: 'Colour' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Mint' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Violet' })).not.toBeChecked();
  });

  it('reports the chosen colour', () => {
    const onChange = vi.fn();
    render(<ColorPicker label="Colour" options={options} value="mint" onChange={onChange} />);
    fireEvent.click(screen.getByRole('radio', { name: 'Violet' }));
    expect(onChange).toHaveBeenCalledWith('violet');
  });
});

describe('ProjectMark', () => {
  it('is decorative and shows the emoji', () => {
    const { container } = render(<ProjectMark color="sky" emoji="🏠" />);
    const mark = container.firstElementChild!;
    expect(mark).toHaveAttribute('aria-hidden', 'true');
    expect(mark).toHaveAttribute('data-color', 'sky');
    expect(mark).toHaveTextContent('🏠');
  });
});
