import { afterEach, describe, expect, it } from 'vitest';
import { FakeClock } from '../../../tests/support/fake-clock';
import { captureGlobalErrors, createLocalErrorLog, ERROR_LOG_KEY } from './error-log';

afterEach(() => localStorage.clear());

describe('local error log', () => {
  it('keeps the last 200 entries, oldest first', () => {
    const log = createLocalErrorLog(localStorage);
    for (let i = 0; i < 205; i++) log.record({ at: i, message: `error ${i}` });
    const entries = log.list();
    expect(entries).toHaveLength(200);
    expect(entries[0]).toEqual({ at: 5, message: 'error 5' });
    expect(entries.at(-1)).toEqual({ at: 204, message: 'error 204' });
  });

  it('redacts keys before storing them', () => {
    createLocalErrorLog(localStorage).record({ at: 1, message: 'call failed: key=abc123' });
    expect(localStorage.getItem(ERROR_LOG_KEY)).not.toContain('abc123');
  });

  it('clears, and survives a corrupt or missing store', () => {
    localStorage.setItem(ERROR_LOG_KEY, '{oops');
    const log = createLocalErrorLog(localStorage);
    expect(log.list()).toEqual([]);
    log.record({ at: 1, message: 'x' });
    log.clear();
    expect(log.list()).toEqual([]);
    expect(createLocalErrorLog(undefined).list()).toEqual([]);
  });
});

describe('captureGlobalErrors', () => {
  it('records uncaught errors and unhandled rejections', () => {
    const log = createLocalErrorLog(localStorage);
    const stop = captureGlobalErrors(log, new FakeClock(7));
    window.dispatchEvent(new ErrorEvent('error', { error: new TypeError('bad'), message: 'bad' }));
    const rejection = new Event('unhandledrejection') as PromiseRejectionEvent;
    Object.assign(rejection, { reason: 'nope' });
    window.dispatchEvent(rejection);
    stop();
    window.dispatchEvent(new ErrorEvent('error', { message: 'after stop' }));

    expect(log.list().map((e) => [e.at, e.message])).toEqual([
      [7, 'TypeError: bad'],
      [7, 'nope'],
    ]);
  });
});
