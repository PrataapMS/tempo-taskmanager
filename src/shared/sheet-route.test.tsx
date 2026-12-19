import { act, fireEvent, render, screen, waitFor } from '@testing-library/preact';
import { afterEach, describe, expect, it } from 'vitest';
import { useSheetRoute } from './sheet-route';

function Harness() {
  const sheet = useSheetRoute('task');
  return (
    <div>
      <output>{sheet.value ?? 'closed'}</output>
      <button type="button" onClick={() => sheet.open('42')}>
        open
      </button>
      <button type="button" onClick={sheet.close}>
        close
      </button>
    </div>
  );
}

afterEach(() => history.replaceState(null, '', '/'));

describe('useSheetRoute', () => {
  it('opens with a pushed search param and closes by going back', async () => {
    history.replaceState(null, '', '/inbox');
    const before = history.length;
    render(<Harness />);
    fireEvent.click(screen.getByText('open'));
    expect(location.search).toBe('?task=42');
    expect(history.length).toBe(before + 1);
    expect(screen.getByRole('status')).toHaveTextContent('42');

    act(() => screen.getByText('close').click());
    await waitFor(() => expect(location.search).toBe(''));
    expect(location.pathname).toBe('/inbox');
    expect(screen.getByRole('status')).toHaveTextContent('closed');
  });

  it('closes a deep-linked sheet by replacing the entry', () => {
    history.replaceState(null, '', '/inbox?task=7');
    const before = history.length;
    render(<Harness />);
    expect(screen.getByRole('status')).toHaveTextContent('7');
    fireEvent.click(screen.getByText('close'));
    expect(location.pathname + location.search).toBe('/inbox');
    expect(history.length).toBe(before);
    expect(screen.getByRole('status')).toHaveTextContent('closed');
  });
});
