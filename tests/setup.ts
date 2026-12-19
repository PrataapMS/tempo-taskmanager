import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';
import { act, cleanup } from '@testing-library/preact';
import { afterEach } from 'vitest';

// Preact 11 defers passive-effect cleanups of unmounted components to a timer. If it fires after jsdom
// is torn down, wouter's unsubscribe throws "removeEventListener is not defined". Unmounting inside
// act() makes Preact run those cleanups before the test ends.
afterEach(() => act(cleanup));

// jsdom has no modal <dialog>. Minimal stand-in: real browsers also trap focus and make the page inert.
if (typeof HTMLDialogElement !== 'undefined' && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    if (!this.open) return;
    this.open = false;
    this.dispatchEvent(new Event('close'));
  };
}

// jsdom has no canvas and logs an error for getContext. Returning null makes the confetti a no-op.
if (typeof HTMLCanvasElement !== 'undefined') {
  HTMLCanvasElement.prototype.getContext = () => null;
}

// jsdom has no layout, so scrolling does nothing; its own scrollTo only logs "not implemented".
if (typeof window !== 'undefined') window.scrollTo = () => {};
