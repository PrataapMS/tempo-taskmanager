import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import type { AgendaSnapshot, AgendaUseCases } from '@/application/usecases/agenda';
import type { SubtaskProgress, TaskUseCases } from '@/application/usecases/tasks';
import { isInInbox, type Id, type Task } from '@/domain';
import { t } from '@/shared/i18n';
import { useTaskLabels } from '@/shared/labels';
import { NEW, useSheetRoute } from '@/shared/sheet-route';
import { useWatch } from '@/shared/watch-signal';
import { Button, Fab } from '@/ui/primitives/Button';
import { burstConfetti } from '@/ui/primitives/confetti';
import { EmptyState } from '@/ui/primitives/EmptyState';
import { AddIcon } from '@/ui/primitives/icons';
import { ListGroup } from '@/ui/primitives/ListGroup';
import { Screen } from '@/ui/primitives/Screen';
import { TaskRowSkeleton } from '@/ui/primitives/Skeleton';
import { TaskRow } from '@/ui/primitives/TaskRow';
import styles from './InboxScreen.module.css';

/** The Completed group shows the most recent few until the user asks for all of them. */
const RECENT_DONE = 10;

export interface InboxScreenProps {
  agenda: AgendaUseCases;
  tasks: TaskUseCases;
  /** Shown under the list; App passes the quick add bar, since features do not import each other. */
  footer?: ComponentChildren;
}

/** Tasks with no project (spec §10), including any whose project has been deleted. */
export function InboxScreen({ agenda, tasks, footer }: InboxScreenProps) {
  const editor = useSheetRoute('task');
  const labelsOf = useTaskLabels();
  const [allDone, setAllDone] = useState(false);
  const snapshot = useWatch<AgendaSnapshot>((cb) => agenda.watch(cb), [agenda]);
  const progress = useWatch<Record<Id, SubtaskProgress>>(tasks.watchProgress, [tasks]);

  const row = (task: Task) => (
    <TaskRow
      key={task.id}
      title={task.title}
      done={task.status === 'done'}
      priority={task.priority}
      labels={labelsOf(task)}
      onToggle={(done) => {
        if (!done) return void tasks.uncomplete(task.id);
        void tasks.complete(task.id);
        if (task.priority === 1) burstConfetti(); // spec §9
      }}
      onOpen={() => editor.open(task.id)}
      progress={progress.value?.[task.id]}
    />
  );

  const list = snapshot.value
    ? snapshot.value.tasks.filter(
        (task) => task.parentId === undefined && isInInbox(task, snapshot.value!.projects),
      )
    : [];
  const open = list.filter((task) => task.status === 'open');
  const done = list
    .filter((task) => task.status === 'done')
    .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));
  const shownDone = allDone ? done : done.slice(0, RECENT_DONE);

  return (
    <Screen title={t('nav.inbox')}>
      <div className={styles.content} aria-busy={snapshot.value === undefined}>
        {snapshot.value === undefined ? (
          <>
            <TaskRowSkeleton />
            <TaskRowSkeleton />
            <TaskRowSkeleton />
          </>
        ) : open.length === 0 ? (
          <EmptyState title={t('inbox.empty.title')} body={t('inbox.empty.body')} />
        ) : (
          <ListGroup title={t('inbox.open')} onReorder={(id, afterId) => void tasks.move(id, afterId)}>
            {open.map(row)}
          </ListGroup>
        )}
        {done.length > 0 && (
          <ListGroup
            title={t('inbox.completed')}
            action={
              done.length > RECENT_DONE && (
                <Button variant="ghost" onClick={() => setAllDone(!allDone)}>
                  {allDone ? t('inbox.completed.fewer') : t('inbox.completed.all', { count: done.length })}
                </Button>
              )
            }
          >
            {shownDone.map(row)}
          </ListGroup>
        )}
      </div>
      {footer}
      <Fab label={t('task.add')} icon={AddIcon} onClick={() => editor.open(NEW)} />
    </Screen>
  );
}
