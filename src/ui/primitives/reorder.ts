/** What a row can do to reorder itself, handed to it by its TaskList. Undefined means not possible. */
export interface RowReorder {
  /** Whether the grip is shown: only where the list can drag. */
  draggable: boolean;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
}

/** Called with the task to move and the task it goes right after, or null for first place. */
export type ReorderHandler = (id: string, afterId: string | null) => void;

/** The id the item at `from` goes right after once it sits at index `to`, or null at the top. */
export function afterIdFor(ids: string[], from: number, to: number): string | null {
  const rest = ids.filter((_, i) => i !== from);
  return rest[to - 1] ?? null;
}
