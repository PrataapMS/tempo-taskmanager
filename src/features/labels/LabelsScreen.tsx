import type { LabelUseCases } from '@/application/usecases/labels';
import type { Label } from '@/domain';
import { t } from '@/shared/i18n';
import { NEW, useSheetRoute } from '@/shared/sheet-route';
import { useWatch } from '@/shared/watch-signal';
import { IconButton } from '@/ui/primitives/Button';
import { EmptyState } from '@/ui/primitives/EmptyState';
import { AddIcon } from '@/ui/primitives/icons';
import { ListGroup } from '@/ui/primitives/ListGroup';
import { ProjectMark } from '@/ui/primitives/ProjectMark';
import { Screen } from '@/ui/primitives/Screen';
import { Skeleton } from '@/ui/primitives/Skeleton';
import styles from './LabelsScreen.module.css';

/** Browse, Labels (spec §10): every label, sorted by name. A row opens the label editor sheet. */
export function LabelsScreen({ labels }: { labels: LabelUseCases }) {
  const editor = useSheetRoute('label');
  const list = useWatch<Label[]>((cb) => labels.watch({}, cb), [labels]);

  return (
    <Screen title={t('labels.title')}>
      <ListGroup
        title={t('labels.mine')}
        action={<IconButton label={t('labels.add')} icon={AddIcon} onClick={() => editor.open(NEW)} />}
      >
        {list.value === undefined ? (
          <li className={styles.row}>
            <Skeleton variant="short" />
          </li>
        ) : (
          list.value.map((label) => (
            <li key={label.id}>
              <button type="button" className={styles.row} onClick={() => editor.open(label.id)}>
                <ProjectMark color={label.color ?? 'none'} />
                <span className={styles.name}>{label.name}</span>
              </button>
            </li>
          ))
        )}
      </ListGroup>
      {list.value?.length === 0 && (
        <EmptyState title={t('labels.empty.title')} body={t('labels.empty.body')} />
      )}
    </Screen>
  );
}
