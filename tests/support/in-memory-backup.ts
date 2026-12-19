import type { BackupData, BackupRepository, BackupStore } from '@/application/ports';

export const emptyBackupData = (): BackupData => ({
  tasks: [],
  blocks: [],
  projects: [],
  labels: [],
  filters: [],
  settings: {},
});

export function createInMemoryBackupRepository(seed: Partial<BackupData> = {}): BackupRepository {
  let data: BackupData = structuredClone({ ...emptyBackupData(), ...seed });
  return {
    readAll: async () => structuredClone(data),
    replaceAll: async (build) => {
      data = structuredClone(build(structuredClone(data)));
    },
  };
}

/** Records saved files; `open` returns `nextOpen`, and `undefined` acts as a cancelled picker. */
export class FakeBackupStore implements BackupStore {
  saved: { fileName: string; contents: string }[] = [];
  saveResult: 'saved' | 'cancelled' = 'saved';
  nextOpen: string | undefined;

  async save(fileName: string, contents: string) {
    this.saved.push({ fileName, contents });
    return this.saveResult;
  }

  async open() {
    return this.nextOpen;
  }
}
