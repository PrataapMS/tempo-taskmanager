import { fireEvent, render, screen, within } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { ListGroup } from './ListGroup';
import { TaskRow } from './TaskRow';

describe('TaskRow in a ListGroup', () => {
  it('renders a named list of rows with a header action', () => {
    render(
      <ListGroup title="Overdue" tone="danger" action={<button type="button">Reschedule</button>}>
        <TaskRow title="Call bank" done={false} onToggle={() => {}} meta="Yesterday" overdue project="Home" />
        <TaskRow title="Pay rent" done onToggle={() => {}} />
      </ListGroup>,
    );
    const group = screen.getByRole('region', { name: 'Overdue' });
    expect(within(group).getByRole('button', { name: 'Reschedule' })).toBeInTheDocument();
    const items = within(group).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(within(items[0]!).getByText('Home')).toBeInTheDocument();
    expect(within(items[1]!).getByRole('checkbox', { name: 'Pay rent' })).toBeChecked();
  });

  it('completes from the checkbox and opens from the body', () => {
    const onToggle = vi.fn();
    const onOpen = vi.fn();
    render(
      <ul>
        <TaskRow title="Call bank" done={false} onToggle={onToggle} onOpen={onOpen} priority={2} />
      </ul>,
    );
    fireEvent.click(screen.getByRole('checkbox', { name: 'Call bank' }));
    expect(onToggle).toHaveBeenCalledWith(true);
    fireEvent.click(screen.getByRole('button', { name: 'Call bank' }));
    expect(onOpen).toHaveBeenCalledOnce();
  });

  it('has no open button without onOpen', () => {
    render(
      <ul>
        <TaskRow title="Call bank" done={false} onToggle={() => {}} />
      </ul>,
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
