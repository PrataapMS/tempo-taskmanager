import { useSignal } from '@preact/signals';
import { useEffect, useState } from 'preact/hooks';
import type { PersistenceState, StoragePersistence } from '@/application/ports';
import type { BackupPreview, BackupStatus, BackupUseCases, ImportMode } from '@/application/usecases/backup';
import { locale, t, type MessageKey } from '@/shared/i18n';
import { useSheetRoute } from '@/shared/sheet-route';
import { useWatch } from '@/shared/watch-signal';
import { Button } from '@/ui/primitives/Button';
import { Dialog } from '@/ui/primitives/Dialog';
import { Snackbar } from '@/ui/primitives/Snackbar';
import { Section } from './Section';
import styles from './SettingsScreen.module.css';

const persistenceMessage: Record<PersistenceState, MessageKey> = {
  granted: 'settings.storage.granted',
  denied: 'settings.storage.denied',
  unsupported: 'settings.storage.unsupported',
};

const formatDate = (instant: number) => new Date(instant).toLocaleDateString(locale, { dateStyle: 'medium' });

interface Props {
  storage: StoragePersistence;
  backup: BackupUseCases;
}

export function DataSection({ storage, backup }: Props) {
  const persistence = useSignal<PersistenceState | undefined>(undefined);
  useEffect(() => {
    void storage.state().then((s) => (persistence.value = s));
  }, [storage]);

  const status = useWatch<BackupStatus>((cb) => backup.watchStatus(cb), [backup]);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<BackupPreview | null>(null);
  const restore = useSheetRoute('restore');

  // A restore URL without a picked file (a reload, a shared link) has nothing to show.
  useEffect(() => {
    if (restore.value !== null && preview === null) restore.close();
  }, [restore.value, preview]);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch (e) {
      reportError(e); // lands in the error log
      setMessage(t('backup.failed'));
    } finally {
      setBusy(false);
    }
  };

  const exportNow = () =>
    run(async () => {
      const result = await backup.exportNow();
      if (result.status === 'saved') setMessage(t('backup.saved', { fileName: result.fileName }));
    });

  const importNow = () =>
    run(async () => {
      const opened = await backup.open();
      if (!opened) return;
      if (!opened.ok) {
        setMessage(t(`backup.error.${opened.error.kind}`));
        return;
      }
      setPreview(opened.value);
      restore.open('preview');
    });

  const restoreWith = (mode: ImportMode) =>
    run(async () => {
      if (!preview) return;
      await backup.restore(preview.file, mode);
      restore.close();
      setMessage(t('backup.restored'));
    });

  return (
    <Section title={t('settings.data')}>
      <div className={styles.field}>
        <span className={styles.label}>{t('settings.storage')}</span>
        <p className={styles.text} role="status">
          {persistence.value ? t(persistenceMessage[persistence.value]) : t('settings.storage.checking')}
        </p>
        {persistence.value === 'denied' && (
          <div className={styles.actions}>
            <Button
              variant="secondary"
              onClick={() => void storage.request().then((s) => (persistence.value = s))}
            >
              {t('settings.storage.retry')}
            </Button>
          </div>
        )}
      </div>

      <div className={styles.field}>
        <span className={styles.label}>{t('settings.backup')}</span>
        {status.value?.reminderDue && <p className={styles.reminder}>{t('backup.reminder')}</p>}
        <p className={styles.text}>
          {status.value?.lastExportAt === undefined
            ? t('backup.never')
            : t('backup.lastExport', { date: formatDate(status.value.lastExportAt) })}
        </p>
        <div className={styles.actions}>
          <Button disabled={busy} onClick={() => void exportNow()}>
            {t('backup.export')}
          </Button>
          <Button variant="secondary" disabled={busy} onClick={() => void importNow()}>
            {t('backup.import')}
          </Button>
        </div>
      </div>

      <Dialog
        open={restore.value !== null && preview !== null}
        onClose={restore.close}
        title={t('backup.restore.title')}
        actions={
          <>
            <Button variant="ghost" disabled={busy} onClick={restore.close}>
              {t('backup.restore.cancel')}
            </Button>
            <Button variant="danger" disabled={busy} onClick={() => void restoreWith('replace')}>
              {t('backup.restore.replace')}
            </Button>
            <Button disabled={busy} onClick={() => void restoreWith('merge')}>
              {t('backup.restore.merge')}
            </Button>
          </>
        }
      >
        {preview && (
          <>
            <p className={styles.text}>
              {t('backup.restore.summary', {
                date: formatDate(preview.exportedAt),
                ...preview.counts,
              })}
            </p>
            <p className={styles.text}>{t('backup.restore.help')}</p>
          </>
        )}
      </Dialog>
      <Snackbar message={message} onDismiss={() => setMessage(null)} />
    </Section>
  );
}
