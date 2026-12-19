import type { Clock, ErrorLog, SettingsRepository, StoragePersistence } from '@/application/ports';
import type { BackupUseCases } from '@/application/usecases/backup';
import { t } from '@/shared/i18n';
import { Screen } from '@/ui/primitives/Screen';
import { AboutSection } from './AboutSection';
import { AppearanceSection } from './AppearanceSection';
import { DataSection } from './DataSection';
import { ErrorLogSection } from './ErrorLogSection';

export interface SettingsScreenProps {
  settings: SettingsRepository;
  storage: StoragePersistence;
  backup: BackupUseCases;
  errorLog: ErrorLog;
  clock: Clock;
  appVersion: string;
}

/** Spec §10. Iteration 1: appearance, backup and data, about and licences, plus the error log (§12). */
export function SettingsScreen({
  settings,
  storage,
  backup,
  errorLog,
  clock,
  appVersion,
}: SettingsScreenProps) {
  return (
    <Screen title={t('settings.title')}>
      <AppearanceSection settings={settings} />
      <DataSection storage={storage} backup={backup} />
      <ErrorLogSection errorLog={errorLog} clock={clock} appVersion={appVersion} />
      <AboutSection appVersion={appVersion} />
    </Screen>
  );
}
