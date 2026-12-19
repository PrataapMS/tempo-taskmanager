import type { AgendaSnapshot, AgendaUseCases } from '@/application/usecases/agenda';
import type { SubtaskProgress, TaskUseCases } from '@/application/usecases/tasks';
import { liveProject, streak, todayAgenda, type Id, type Task } from '@/domain';
import { formatLocalDate, LONG_DATE, SHORT_DATE } from '@/shared/dates';
import { t } from '@/shared/i18n';
import { useTaskLabels } from '@/shared/labels';
import { NEW, useSheetRoute } from '@/shared/sheet-route';
import { useToday } from '@/shared/use-today';
import { useWatch } from '@/shared/watch-signal';
import { Fab } from '@/ui/primitives/Button';
import { burstConfetti } from '@/ui/primitives/confetti';
import { EmptyState } from '@/ui/primitives/EmptyState';
import { AddIcon, StreakIcon } from '@/ui/primitives/icons';
import { ListGroup } from '@/ui/primitives/ListGroup';
import { ProgressRing } from '@/ui/primitives/ProgressRing';
import { Screen } from '@/ui/primitives/Screen';
import { TaskRowSkeleton } from '@/ui/primitives/Skeleton';
import { TaskRow } from '@/ui/primitives/TaskRow';
import styles from './TodayScreen.module.css';

export interface TodayScreenProps {
  agenda: AgendaUseCases;
  tasks: TaskUseCases;
}

/**
 * Overdue and due-today tasks, what was done today, the streak and the progress ring (spec §9, §10).
 * Tasks in paused or archived projects stay out. Reschedule on the overdue group comes with the date
 * picker in iteration 2.
 */
export function TodayScreen({ agenda, tasks }: TodayScreenProps) {
  const editor = useSheetRoute('task');
  const labelsOf = useTaskLabels();
  const today = useToday(agenda.today);
  const snapshot = useWatch<AgendaSnapshot>((cb) => agenda.watch(cb), [agenda]);
  const progress = useWatch<Record<Id, SubtaskProgress>>(tasks.watchProgress, [tasks]);

  const fab = <Fab label={t('task.add')} icon={AddIcon} onClick={() => editor.open(NEW)} />;
  if (snapshot.value === undefined) {
    return (
      <Screen title={t('nav.today')}>
        <div aria-busy="true">
          <TaskRowSkeleton />
          <TaskRowSkeleton />
        </div>
        {fab}
      </Screen>
    );
  }

  const { tasks: all, projects } = snapshot.value;
  const { overdue, due, done } = todayAgenda(all, projects, today);
  const days = streak(all, today);
  const open = overdue.length + due.length;
  const total = open + done.length;

  const toggle = (task: Task, checked: boolean) => {
    if (!checked) return void tasks.uncomplete(task.id);
    void tasks.complete(task.id);
    // Spec §9: confetti for finishing a P1 task or clearing Today.
    if (task.priority === 1 || (task.status === 'open' && open === 1)) burstConfetti();
  };

  const row = (task: Task, meta?: string, late = false) => (
    <TaskRow
      key={task.id}
      title={task.title}
      done={task.status === 'done'}
      priority={task.priority}
      labels={labelsOf(task)}
      project={liveProject(task, projects)?.name}
      meta={meta}
      overdue={late}
      onToggle={(checked) => toggle(task, checked)}
      onOpen={() => editor.open(task.id)}
      progress={progress.value?.[task.id]}
    />
  );
  const dueMeta = (task: Task) =>
    [formatLocalDate(task.due!.date, SHORT_DATE), task.due!.time].filter(Boolean).join(' ');

  return (
    <Screen
      title={t('nav.today')}
      action={total > 0 && <ProgressRing done={done.length} total={total} label={t('today.progress')} />}
    >
      <p className={styles.summary}>
        <span>{formatLocalDate(today, LONG_DATE)}</span>
        {days > 0 && (
          <span className={styles.streak}>
            <StreakIcon size={16} aria-hidden="true" />
            {t('today.streak', { count: days })}
          </span>
        )}
      </p>
      <div className={styles.content}>
        {overdue.length > 0 && (
          <ListGroup title={t('agenda.overdue')} tone="danger">
            {overdue.map((task) => row(task, dueMeta(task), true))}
          </ListGroup>
        )}
        {due.length > 0 && (
          <ListGroup title={t('today.due')}>{due.map((task) => row(task, task.due!.time))}</ListGroup>
        )}
        {open === 0 &&
          (done.length > 0 ? (
            <EmptyState title={t('today.clear.title')} body={t('today.clear.body', { count: done.length })} />
          ) : (
            <EmptyState title={t('today.empty.title')} body={t('today.empty.body')} />
          ))}
        {done.length > 0 && <ListGroup title={t('today.done')}>{done.map((task) => row(task))}</ListGroup>}
      </div>
      {fab}
    </Screen>
  );
}
