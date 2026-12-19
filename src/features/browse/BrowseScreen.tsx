import { Link } from 'wouter-preact';
import { t } from '@/shared/i18n';
import { EmptyState } from '@/ui/primitives/EmptyState';
import { ChevronRightIcon, SettingsIcon } from '@/ui/primitives/icons';
import { Screen } from '@/ui/primitives/Screen';
import styles from './BrowseScreen.module.css';

export function BrowseScreen() {
  return (
    <Screen title={t('nav.browse')}>
      <EmptyState title={t('browse.empty.title')} body={t('browse.empty.body')} />
      <ul className={styles.list} role="list">
        <li>
          <Link href="/settings" className={styles.row}>
            <SettingsIcon size={24} aria-hidden="true" />
            <span className={styles.label}>{t('browse.settings')}</span>
            <ChevronRightIcon size={20} aria-hidden="true" />
          </Link>
        </li>
      </ul>
    </Screen>
  );
}
