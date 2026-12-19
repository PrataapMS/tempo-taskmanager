/**
 * The row to focus after `removed` leaves a list: the next one that is still there, else the previous
 * one. Undefined when the list is now empty.
 */
export function focusAfterRemoval(before: string[], after: string[], removed: string): string | undefined {
  const at = before.indexOf(removed);
  const still = new Set(after);
  return (
    before.slice(at + 1).find((id) => still.has(id)) ??
    before
      .slice(0, at)
      .reverse()
      .find((id) => still.has(id))
  );
}
