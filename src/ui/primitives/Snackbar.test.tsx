import { act, fireEvent, render, screen } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Snackbar, SNACKBAR_DURATION_MS } from './Snackbar';

describe('Snackbar', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('keeps an empty live region mounted so messages are announced', () => {
    render(<Snackbar message={null} onDismiss={() => {}} />);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('dismisses itself after 6 seconds', () => {
    const onDismiss = vi.fn();
    render(<Snackbar message="Task completed" onDismiss={onDismiss} />);
    expect(screen.getByRole('status')).toHaveTextContent('Task completed');
    act(() => {
      vi.advanceTimersByTime(SNACKBAR_DURATION_MS - 1);
    });
    expect(onDismiss).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it('runs Undo, then dismisses', () => {
    const onAction = vi.fn();
    const onDismiss = vi.fn();
    render(<Snackbar message="Task deleted" onAction={onAction} onDismiss={onDismiss} />);
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(onAction).toHaveBeenCalledOnce();
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it('waits while focus is on it', () => {
    const onDismiss = vi.fn();
    render(<Snackbar message="Task deleted" onAction={() => {}} onDismiss={onDismiss} />);
    const undo = screen.getByRole('button', { name: 'Undo' });
    fireEvent.focusIn(undo);
    act(() => {
      vi.advanceTimersByTime(SNACKBAR_DURATION_MS * 2);
    });
    expect(onDismiss).not.toHaveBeenCalled();
    fireEvent.focusOut(undo);
    act(() => {
      vi.advanceTimersByTime(SNACKBAR_DURATION_MS);
    });
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it('restarts the timer when the reset key changes', () => {
    const onDismiss = vi.fn();
    const { rerender } = render(<Snackbar message="Task deleted" resetKey={1} onDismiss={onDismiss} />);
    act(() => {
      vi.advanceTimersByTime(SNACKBAR_DURATION_MS - 1000);
    });
    rerender(<Snackbar message="Task deleted" resetKey={2} onDismiss={onDismiss} />);
    act(() => {
      vi.advanceTimersByTime(SNACKBAR_DURATION_MS - 1);
    });
    expect(onDismiss).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onDismiss).toHaveBeenCalledOnce();
  });
});
