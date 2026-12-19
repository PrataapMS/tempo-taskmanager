import { t } from '@/shared/i18n';
import { EmptyState } from '@/ui/primitives/EmptyState';
import { Screen } from '@/ui/primitives/Screen';

export function InboxScreen() {
  return (
    <Screen title={t('nav.inbox')}>
      <EmptyState title={t('inbox.empty.title')} body={t('inbox.empty.body')} />
    </Screen>
  );
}
