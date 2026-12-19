import { fileOpen, fileSave } from 'browser-fs-access';
import type { BackupStore } from '@/application/ports';
import { t } from '@/shared/i18n';

// The File System Access pickers where the browser has them; a download and a file input elsewhere.
const fileType = () => ({
  description: t('backup.fileType'),
  mimeTypes: ['application/json'],
  extensions: ['.json'],
});

const isCancel = (e: unknown) => e instanceof DOMException && e.name === 'AbortError';

export const browserBackupStore: BackupStore = {
  async save(fileName, contents) {
    try {
      await fileSave(new Blob([contents], { type: 'application/json' }), { ...fileType(), fileName });
      return 'saved';
    } catch (e) {
      if (isCancel(e)) return 'cancelled';
      throw e;
    }
  },
  async open() {
    try {
      return await (await fileOpen(fileType())).text();
    } catch (e) {
      if (isCancel(e)) return undefined;
      throw e;
    }
  },
};
