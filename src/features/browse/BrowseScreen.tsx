import { t } from '@/shared/i18n';
import { EmptyState } from '@/ui/primitives/EmptyState';
import { Screen } from '@/ui/primitives/Screen';

export function BrowseScreen() {
  return (
    <Screen title={t('nav.browse')}>
      <EmptyState title={t('browse.empty.title')} body={t('browse.empty.body')} />
    </Screen>
  );
}
