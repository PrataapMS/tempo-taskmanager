import { t } from '@/shared/i18n';
import { EmptyState } from '@/ui/primitives/EmptyState';
import { Screen } from '@/ui/primitives/Screen';

export function UpcomingScreen() {
  return (
    <Screen title={t('nav.upcoming')}>
      <EmptyState title={t('upcoming.empty.title')} body={t('upcoming.empty.body')} />
    </Screen>
  );
}
