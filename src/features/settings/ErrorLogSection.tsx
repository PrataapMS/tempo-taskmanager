import { useState } from 'preact/hooks';
import type { Clock, ErrorLog } from '@/application/ports';
import { buildErrorReport } from '@/application/usecases/error-report';
import { t } from '@/shared/i18n';
import { Button } from '@/ui/primitives/Button';
import { Snackbar } from '@/ui/primitives/Snackbar';
import { Section } from './Section';
import styles from './SettingsScreen.module.css';

interface Props {
  errorLog: ErrorLog;
  clock: Clock;
  appVersion: string;
}

export function ErrorLogSection({ errorLog, clock, appVersion }: Props) {
  const [entries, setEntries] = useState(() => errorLog.list());
  const [message, setMessage] = useState<string | null>(null);

  const copy = async () => {
    const report = buildErrorReport({
      entries,
      appVersion,
      userAgent: navigator.userAgent,
      now: clock.now(),
    });
    try {
      await navigator.clipboard.writeText(report);
      setMessage(t('settings.errors.copied'));
    } catch {
      setMessage(t('settings.errors.copyFailed'));
    }
  };

  const summary =
    entries.length === 0
      ? t('settings.errors.none')
      : entries.length === 1
        ? t('settings.errors.one')
        : t('settings.errors.many', { count: entries.length });

  return (
    <Section title={t('settings.errors')}>
      <p className={styles.text}>{summary}</p>
      {entries.length > 0 && (
        <>
          <details className={styles.details}>
            <summary className={styles.summary}>{t('settings.errors.recent')}</summary>
            <ol className={styles.errors} reversed>
              {[...entries].reverse().map((entry, i) => (
                <li key={`${entry.at}-${i}`}>
                  <time className={styles.time} dateTime={new Date(entry.at).toISOString()}>
                    {new Date(entry.at).toLocaleString()}
                  </time>
                  <span>{entry.message}</span>
                </li>
              ))}
            </ol>
          </details>
          <div className={styles.actions}>
            <Button variant="secondary" onClick={() => void copy()}>
              {t('settings.errors.copy')}
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                errorLog.clear();
                setEntries([]);
              }}
            >
              {t('settings.errors.clear')}
            </Button>
          </div>
        </>
      )}
      <Snackbar message={message} onDismiss={() => setMessage(null)} />
    </Section>
  );
}
