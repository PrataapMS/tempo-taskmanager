import { useSignal } from '@preact/signals';
import { useEffect } from 'preact/hooks';
import type { PersistenceState, StoragePersistence } from '@/application/ports';
import { t } from '@/shared/i18n';
import { Button } from '@/ui/primitives/Button';
import { Section } from './Section';
import styles from './SettingsScreen.module.css';

const status: Record<PersistenceState, Parameters<typeof t>[0]> = {
  granted: 'settings.storage.granted',
  denied: 'settings.storage.denied',
  unsupported: 'settings.storage.unsupported',
};

export function DataSection({ storage }: { storage: StoragePersistence }) {
  const state = useSignal<PersistenceState | undefined>(undefined);
  useEffect(() => {
    void storage.state().then((s) => (state.value = s));
  }, [storage]);

  return (
    <Section title={t('settings.data')}>
      <div className={styles.field}>
        <span className={styles.label}>{t('settings.storage')}</span>
        <p className={styles.text} role="status">
          {state.value ? t(status[state.value]) : t('settings.storage.checking')}
        </p>
        {state.value === 'denied' && (
          <div className={styles.actions}>
            <Button variant="secondary" onClick={() => void storage.request().then((s) => (state.value = s))}>
              {t('settings.storage.retry')}
            </Button>
          </div>
        )}
      </div>
    </Section>
  );
}
