import type { SubtaskProgress, TaskUseCases } from '@/application/usecases/tasks';
import type { Id, Task } from '@/domain';
import { t } from '@/shared/i18n';
import { useTaskLabels } from '@/shared/labels';
import { NEW, useSheetRoute } from '@/shared/sheet-route';
import { useWatch } from '@/shared/watch-signal';
import { Fab } from '@/ui/primitives/Button';
import { EmptyState } from '@/ui/primitives/EmptyState';
import { AddIcon } from '@/ui/primitives/icons';
import { ListGroup } from '@/ui/primitives/ListGroup';
import { Screen } from '@/ui/primitives/Screen';
import { TaskRowSkeleton } from '@/ui/primitives/Skeleton';
import { TaskRow } from '@/ui/primitives/TaskRow';
import styles from './InboxScreen.module.css';

export function InboxScreen({ tasks }: { tasks: TaskUseCases }) {
  const editor = useSheetRoute('task');
  const labelsOf = useTaskLabels();
  const inbox = useWatch<Task[]>((cb) => tasks.watch({ projectId: null, topLevel: true }, cb), [tasks]);

  const progress = useWatch<Record<Id, SubtaskProgress>>(tasks.watchProgress, [tasks]);

  const row = (task: Task) => (
    <TaskRow
      key={task.id}
      title={task.title}
      done={task.status === 'done'}
      priority={task.priority}
      labels={labelsOf(task)}
      onToggle={(done) => void (done ? tasks.complete(task.id) : tasks.uncomplete(task.id))}
      onOpen={() => editor.open(task.id)}
      progress={progress.value?.[task.id]}
    />
  );

  const list = inbox.value ?? [];
  const open = list.filter((task) => task.status === 'open');
  const done = list.filter((task) => task.status === 'done');

  return (
    <Screen title={t('nav.inbox')}>
      <div className={styles.content} aria-busy={inbox.value === undefined}>
        {inbox.value === undefined ? (
          <>
            <TaskRowSkeleton />
            <TaskRowSkeleton />
            <TaskRowSkeleton />
          </>
        ) : open.length === 0 ? (
          <EmptyState title={t('inbox.empty.title')} body={t('inbox.empty.body')} />
        ) : (
          <ListGroup title={t('inbox.open')}>{open.map(row)}</ListGroup>
        )}
        {done.length > 0 && <ListGroup title={t('inbox.completed')}>{done.map(row)}</ListGroup>}
      </div>
      <Fab label={t('task.add')} icon={AddIcon} onClick={() => editor.open(NEW)} />
    </Screen>
  );
}
