import type { Unsubscribe } from './task-repository';

/**
 * Back at the root of the app and leaving it (spec §10). The web adapter keeps a guard entry in the
 * browser history; on Android the Capacitor App plugin (`backButton`, `exitApp`) will replace it.
 */
export interface AppLifecycle {
  /** Calls `handler` when the user presses Back with no sheet or dialog left to close. */
  onBack(handler: () => void): Unsubscribe;
  /** The user chose to stay: the next Back calls the handler again. */
  stay(): void;
  /** Leaves the app. */
  exit(): void;
}
