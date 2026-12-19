import { fireEvent, render, screen } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ListGroup } from './ListGroup';
import { TaskRow } from './TaskRow';
import { VIRTUALISE_ABOVE } from './TaskList';

const rows = (count: number) =>
  Array.from({ length: count }, (_, i) => (
    <TaskRow key={i} title={`Task ${i + 1}`} done={false} onToggle={() => {}} />
  ));

describe('TaskList', () => {
  // jsdom has no layout; give each row the height of a real one so the window size is realistic.
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(56);
  });
  afterEach(() => vi.restoreAllMocks());

  it('renders every row at the threshold', () => {
    render(<ListGroup title="Open">{rows(VIRTUALISE_ABOVE)}</ListGroup>);
    expect(screen.getAllByRole('listitem')).toHaveLength(VIRTUALISE_ABOVE);
  });

  it('renders only a window of rows above the threshold, from the top', () => {
    render(<ListGroup title="Open">{rows(VIRTUALISE_ABOVE + 1)}</ListGroup>);
    const items = screen.getAllByRole('listitem');
    expect(items.length).toBeGreaterThan(0);
    expect(items.length).toBeLessThan(60);
    expect(screen.getByRole('checkbox', { name: 'Task 1' })).toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: `Task ${VIRTUALISE_ABOVE + 1}` })).not.toBeInTheDocument();
  });

  describe('reorder', () => {
    const named = (count: number) =>
      Array.from({ length: count }, (_, i) => (
        <TaskRow key={`t${i + 1}`} title={`Task ${i + 1}`} done={false} onToggle={() => {}} />
      ));

    it('asks to move a row after the one above the new place', () => {
      const onReorder = vi.fn();
      render(
        <ListGroup title="Open" onReorder={onReorder}>
          {named(4)}
        </ListGroup>,
      );
      fireEvent.click(screen.getByRole('button', { name: 'Move Task 3 up' }));
      expect(onReorder).toHaveBeenLastCalledWith('t3', 't1');
      fireEvent.click(screen.getByRole('button', { name: 'Move Task 2 up' }));
      expect(onReorder).toHaveBeenLastCalledWith('t2', null);
      fireEvent.click(screen.getByRole('button', { name: 'Move Task 2 down' }));
      expect(onReorder).toHaveBeenLastCalledWith('t2', 't3');
    });

    it('disables the buttons that cannot move, and shows the grip on a plain list', () => {
      render(
        <ListGroup title="Open" onReorder={() => {}}>
          {named(3)}
        </ListGroup>,
      );
      expect(screen.getByRole('button', { name: 'Move Task 1 up' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Move Task 3 down' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Move Task 2 up' })).toBeEnabled();
      expect(document.querySelectorAll('[data-reorder-handle]')).toHaveLength(3);
    });

    it('shows no controls without a handler or for a single row', () => {
      const { rerender } = render(<ListGroup title="Open">{named(3)}</ListGroup>);
      expect(screen.queryByRole('button', { name: /Move/ })).not.toBeInTheDocument();
      rerender(
        <ListGroup title="Open" onReorder={() => {}}>
          {named(1)}
        </ListGroup>,
      );
      expect(screen.queryByRole('button', { name: /Move/ })).not.toBeInTheDocument();
    });

    it('keeps the Move buttons but not the grip above the virtualisation threshold', () => {
      const onReorder = vi.fn();
      render(
        <ListGroup title="Open" onReorder={onReorder}>
          {named(VIRTUALISE_ABOVE + 1)}
        </ListGroup>,
      );
      expect(document.querySelector('[data-reorder-handle]')).toBeNull();
      fireEvent.click(screen.getByRole('button', { name: 'Move Task 2 up' }));
      expect(onReorder).toHaveBeenCalledWith('t2', null);
    });
  });
});
