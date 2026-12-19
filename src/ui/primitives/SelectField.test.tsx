import { fireEvent, render, screen } from '@testing-library/preact';
import { expect, it, vi } from 'vitest';
import { SelectField } from './SelectField';

it('is a labelled native select', () => {
  const onChange = vi.fn();
  render(
    <SelectField
      label="Project"
      value="a"
      options={[
        { value: 'a', label: 'Inbox' },
        { value: 'b', label: 'Home' },
      ]}
      onChange={onChange}
    />,
  );
  const select = screen.getByRole('combobox', { name: 'Project' });
  expect(select).toHaveValue('a');
  fireEvent.change(select, { target: { value: 'b' } });
  expect(onChange).toHaveBeenCalledWith('b');
});
