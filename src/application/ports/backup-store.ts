/** Web: download or share. Android (iteration 6): writes to a user-picked folder (spec §8). */
export interface BackupStore {
  save(fileName: string, contents: string): Promise<void>;
}
