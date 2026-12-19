import { fireEvent, render, screen } from '@testing-library/preact';
import { useState } from 'preact/hooks';
import { describe, expect, it, vi } from 'vitest';
import { BottomSheet } from './BottomSheet';
import { Dialog } from './Dialog';

function Harness({ onClose = () => {}, sheet = false }: { onClose?: () => void; sheet?: boolean }) {
  const [open, setOpen] = useState(false);
  const close = () => {
    onClose();
    setOpen(false);
  };
  const Modal = sheet ? BottomSheet : Dialog;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      <Modal open={open} onClose={close} title="Delete task?">
        <p>Body text</p>
        <button type="button" onClick={() => setOpen(false)}>
          Done
        </button>
      </Modal>
    </>
  );
}

const dialog = () => screen.getByRole('dialog', { name: 'Delete task?' }) as HTMLDialogElement;

function openIt() {
  const trigger = screen.getByRole('button', { name: 'Open' });
  trigger.focus();
  fireEvent.click(trigger);
  return trigger;
}

describe.each([
  ['Dialog', false],
  ['BottomSheet', true],
])('%s', (_, sheet) => {
  it('renders nothing inside until opened, then is a modal named by its title', () => {
    render(<Harness sheet={sheet} />);
    expect(screen.queryByText('Body text')).not.toBeInTheDocument();
    openIt();
    expect(dialog().open).toBe(true);
    expect(screen.getByText('Body text')).toBeInTheDocument();
  });

  it('calls onClose when the browser closes it (Escape or back) and returns focus', () => {
    const onClose = vi.fn();
    render(<Harness sheet={sheet} onClose={onClose} />);
    const trigger = openIt();
    screen.getByRole('button', { name: 'Done' }).focus();
    dialog().close();
    expect(onClose).toHaveBeenCalledOnce();
    expect(document.activeElement).toBe(trigger);
  });

  it('returns focus without calling onClose when the parent closes it', () => {
    const onClose = vi.fn();
    render(<Harness sheet={sheet} onClose={onClose} />);
    const trigger = openIt();
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(trigger);
  });

  it('closes on a tap on the backdrop but not inside', () => {
    const onClose = vi.fn();
    render(<Harness sheet={sheet} onClose={onClose} />);
    openIt();
    fireEvent.pointerDown(screen.getByText('Body text'));
    fireEvent.click(dialog());
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.pointerDown(dialog());
    fireEvent.click(dialog());
    expect(onClose).toHaveBeenCalledOnce();
  });
});

describe('BottomSheet', () => {
  it('has a visible close button', () => {
    const onClose = vi.fn();
    render(<Harness sheet onClose={onClose} />);
    openIt();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledOnce();
    expect(dialog).toThrow();
  });
});
