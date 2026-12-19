import { render, screen } from '@testing-library/preact';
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
});
