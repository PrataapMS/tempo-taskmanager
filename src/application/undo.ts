import type { Unsubscribe } from './ports';

/** What was done; the UI turns it into the snackbar message. */
export type UndoKind = 'task.completed' | 'task.deleted' | 'task.moved' | 'project.deleted' | 'project.moved';

/** Spec §3, Command: one reversible action. `undo` must do nothing harmful if the data has changed since. */
export interface UndoCommand {
  kind: UndoKind;
  undo(): Promise<void>;
}

/**
 * Holds the latest reversible action for the Undo snackbar (spec §9: 6 seconds). A newer action replaces
 * the older one, which is no longer offered.
 */
export interface UndoManager {
  push(command: UndoCommand): void;
  /** Runs the latest command and clears it. */
  undo(): Promise<void>;
  /** Forgets the latest command, when the snackbar times out. */
  dismiss(): void;
  watch(cb: (latest: UndoCommand | undefined) => void): Unsubscribe;
}

export function createUndoManager(): UndoManager {
  let latest: UndoCommand | undefined;
  const listeners = new Set<(latest: UndoCommand | undefined) => void>();
  const set = (next: UndoCommand | undefined) => {
    latest = next;
    for (const cb of [...listeners]) cb(latest);
  };

  return {
    push: set,
    async undo() {
      const command = latest;
      if (!command) return;
      set(undefined);
      await command.undo();
    },
    dismiss: () => {
      if (latest) set(undefined);
    },
    watch(cb) {
      listeners.add(cb);
      cb(latest);
      return () => void listeners.delete(cb);
    },
  };
}
