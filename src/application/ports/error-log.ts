export interface ErrorEntry {
  at: number; // epoch ms
  message: string;
  stack?: string;
}

/** The local error log in Settings (spec §12). Never sent anywhere; the user copies a report. */
export interface ErrorLog {
  record(entry: ErrorEntry): void;
  /** Oldest first. */
  list(): ErrorEntry[];
  clear(): void;
}
