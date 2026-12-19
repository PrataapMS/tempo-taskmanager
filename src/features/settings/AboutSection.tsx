import { t } from '@/shared/i18n';
import { ChevronRightIcon, ExternalLinkIcon } from '@/ui/primitives/icons';
import { Section } from './Section';
import styles from './SettingsScreen.module.css';

const SOURCE_URL = 'https://github.com/PrataapMS/tempo-taskmanager';
// Written at build time from the production dependencies (npm run licenses:notice).
const LICENCES_URL = `${import.meta.env.BASE_URL}third-party-licenses.txt`;

export function AboutSection({ appVersion }: { appVersion: string }) {
  return (
    <Section title={t('settings.about')}>
      <div className={styles.field}>
        <span className={styles.label}>{t('settings.about.version', { version: appVersion })}</span>
        <p className={styles.text}>{t('settings.about.licence')}</p>
      </div>
      <ul className={styles.links} role="list">
        <li>
          <a className={styles.link} href={SOURCE_URL} target="_blank" rel="noopener noreferrer">
            <span>{t('settings.about.source')}</span>
            <ExternalLinkIcon size={20} aria-hidden="true" />
          </a>
        </li>
        <li>
          <a className={styles.link} href={LICENCES_URL} target="_blank" rel="noopener">
            <span>{t('settings.about.licences')}</span>
            <ChevronRightIcon size={20} aria-hidden="true" />
          </a>
        </li>
      </ul>
    </Section>
  );
}
