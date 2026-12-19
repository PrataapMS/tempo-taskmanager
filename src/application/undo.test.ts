import { describe, expect, it, vi } from 'vitest';
import { createUndoManager } from './undo';

describe('undo manager', () => {
  it('offers the latest command and runs it once', async () => {
    const undo = createUndoManager();
    const first = vi.fn(async () => {});
    const second = vi.fn(async () => {});
    undo.push({ kind: 'task.deleted', undo: first });
    undo.push({ kind: 'task.completed', undo: second });
    await undo.undo();
    await undo.undo();
    expect(second).toHaveBeenCalledOnce();
    expect(first).not.toHaveBeenCalled();
  });

  it('tells watchers about each change', async () => {
    const undo = createUndoManager();
    const seen: (string | undefined)[] = [];
    const stop = undo.watch((latest) => seen.push(latest?.kind));
    undo.push({ kind: 'project.moved', undo: async () => {} });
    undo.dismiss();
    undo.dismiss();
    stop();
    undo.push({ kind: 'task.deleted', undo: async () => {} });
    expect(seen).toEqual([undefined, 'project.moved', undefined]);
  });
});
