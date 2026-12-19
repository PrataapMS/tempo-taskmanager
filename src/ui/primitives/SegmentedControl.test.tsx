import { fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { SegmentedControl } from './SegmentedControl';

const options = [
  { value: 'list', label: 'List' },
  { value: 'day', label: 'Day' },
] as const;

describe('SegmentedControl', () => {
  it('is a named radio group with the current value checked', () => {
    render(<SegmentedControl label="View" options={options} value="list" onChange={() => {}} />);
    expect(screen.getByRole('radiogroup', { name: 'View' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'List' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Day' })).not.toBeChecked();
  });

  it('reports the chosen value', () => {
    const onChange = vi.fn();
    render(<SegmentedControl label="View" options={options} value="list" onChange={onChange} />);
    fireEvent.click(screen.getByRole('radio', { name: 'Day' }));
    expect(onChange).toHaveBeenCalledWith('day');
  });

  it('groups its radios by one name, so arrow keys move within the group', () => {
    render(<SegmentedControl label="View" options={options} value="list" onChange={() => {}} />);
    const [a, b] = screen.getAllByRole('radio');
    expect(a!.getAttribute('name')).toBeTruthy();
    expect(a!.getAttribute('name')).toBe(b!.getAttribute('name'));
  });
});
