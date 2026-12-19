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

describe('TaskRow swipe', () => {
  const swipe = (target: Element, dx: number, dy = 0) => {
    fireEvent.pointerDown(target, { pointerType: 'touch', pointerId: 1, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(target, { pointerType: 'touch', pointerId: 1, clientX: 10 + dx, clientY: 10 + dy });
    fireEvent.pointerUp(target, { pointerType: 'touch', pointerId: 1, clientX: 10 + dx, clientY: 10 + dy });
    fireEvent.click(target);
  };

  it('toggles on a long swipe right without opening the task', () => {
    const onToggle = vi.fn();
    const onOpen = vi.fn();
    render(
      <ul>
        <TaskRow title="Call bank" done={false} onToggle={onToggle} onOpen={onOpen} />
      </ul>,
    );
    swipe(screen.getByRole('button', { name: 'Call bank' }), 120);
    expect(onToggle).toHaveBeenCalledWith(true);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('ignores short, leftward and vertical moves', () => {
    const onToggle = vi.fn();
    render(
      <ul>
        <TaskRow title="Call bank" done onToggle={onToggle} />
      </ul>,
    );
    const body = screen.getByText('Call bank');
    swipe(body, 40);
    swipe(body, -120);
    swipe(body, 30, 120);
    expect(onToggle).not.toHaveBeenCalled();
  });

  it('shows each label by name, and announces every priority including P4', () => {
    render(
      <ul>
        <TaskRow
          title="Buy stamps"
          done={false}
          onToggle={() => {}}
          priority={4}
          labels={[{ name: 'errand', color: 'mint' }, { name: 'post' }]}
        />
      </ul>,
    );
    expect(screen.getByText('errand')).toBeInTheDocument();
    expect(screen.getByText('post')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Buy stamps' })).toHaveAccessibleDescription('Priority 4');
  });

  it('shows subtask progress', () => {
    render(
      <ul>
        <TaskRow title="Plan trip" done={false} onToggle={() => {}} progress={{ done: 1, total: 3 }} />
      </ul>,
    );
    expect(screen.getByText('1/3')).toBeInTheDocument();
    expect(screen.getByText('1 of 3 subtasks done')).toBeInTheDocument();
  });
});
