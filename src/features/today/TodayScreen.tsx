import { t } from '@/shared/i18n';
import { EmptyState } from '@/ui/primitives/EmptyState';
import { Screen } from '@/ui/primitives/Screen';

export function TodayScreen() {
  return (
    <Screen title={t('nav.today')}>
      <EmptyState title={t('today.empty.title')} body={t('today.empty.body')} />
    </Screen>
  );
}
