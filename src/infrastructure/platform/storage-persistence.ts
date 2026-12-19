export type PersistenceState = 'granted' | 'denied' | 'unsupported';

/** Asks the browser not to evict our data (spec §4). Settings shows the result. */
export async function requestPersistentStorage(): Promise<PersistenceState> {
  if (typeof navigator === 'undefined' || !navigator.storage?.persist) return 'unsupported';
  if (await navigator.storage.persisted()) return 'granted';
  return (await navigator.storage.persist()) ? 'granted' : 'denied';
}
