export type PersistenceState = 'granted' | 'denied' | 'unsupported';

/** Whether the browser may evict our data under storage pressure (spec §4). */
export interface StoragePersistence {
  state(): Promise<PersistenceState>;
  /** Asks for persistent storage; the browser decides without a prompt in most cases. */
  request(): Promise<PersistenceState>;
}
