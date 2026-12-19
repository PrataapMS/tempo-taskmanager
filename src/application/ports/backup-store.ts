/** Web: download and file picker. Android (iteration 6): a user-picked folder (spec §8). */
export interface BackupStore {
  /** `cancelled` when the user closes the save dialog; a plain download always reports `saved`. */
  save(fileName: string, contents: string): Promise<'saved' | 'cancelled'>;
  /** The chosen file's text, or `undefined` when the user cancels. */
  open(): Promise<string | undefined>;
}
