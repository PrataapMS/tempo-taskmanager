import type { AgendaSnapshot, AgendaUseCases } from '@/application/usecases/agenda';
import type { SubtaskProgress, TaskUseCases } from '@/application/usecases/tasks';
import { liveProject, shiftDate, upcomingAgenda, type Id, type Task } from '@/domain';
import { formatLocalDate, SHORT_DATE } from '@/shared/dates';
import { t } from '@/shared/i18n';
import { useTaskLabels } from '@/shared/labels';
import { NEW, useSheetRoute } from '@/shared/sheet-route';
import { useToday } from '@/shared/use-today';
import { useWatch } from '@/shared/watch-signal';
import { Fab } from '@/ui/primitives/Button';
import { burstConfetti } from '@/ui/primitives/confetti';
import { EmptyState } from '@/ui/primitives/EmptyState';
import { AddIcon } from '@/ui/primitives/icons';
import { ListGroup } from '@/ui/primitives/ListGroup';
import { Screen } from '@/ui/primitives/Screen';
import { TaskRowSkeleton } from '@/ui/primitives/Skeleton';
import { TaskRow } from '@/ui/primitives/TaskRow';
import { WeekStrip, type WeekStripDay } from '@/ui/primitives/WeekStrip';
import styles from './UpcomingScreen.module.css';

export interface UpcomingScreenProps {
  agenda: AgendaUseCases;
  tasks: TaskUseCases;
}

const dayId = (date: string) => `day-${date}`;

/**
 * The list view (spec §10): week strip, overdue group, then open tasks by day. The List, Day, Week
 * and Month switch arrives with the calendar in iteration 3.
 */
export function UpcomingScreen({ agenda, tasks }: UpcomingScreenProps) {
  const editor = useSheetRoute('task');
  const labelsOf = useTaskLabels();
  const today = useToday(agenda.today);
  const snapshot = useWatch<AgendaSnapshot>((cb) => agenda.watch(cb), [agenda]);
  const progress = useWatch<Record<Id, SubtaskProgress>>(tasks.watchProgress, [tasks]);
  const fab = <Fab label={t('task.add')} icon={AddIcon} onClick={() => editor.open(NEW)} />;

  if (snapshot.value === undefined) {
    return (
      <Screen title={t('nav.upcoming')}>
        <div aria-busy="true">
          <TaskRowSkeleton />
          <TaskRowSkeleton />
        </div>
        {fab}
      </Screen>
    );
  }

  const { projects } = snapshot.value;
  const { overdue, days } = upcomingAgenda(snapshot.value.tasks, projects, today);
  const counts = new Map(days.map((d) => [d.date, d.tasks.length]));

  const dayName = (date: string) =>
    date === today ? t('agenda.today') : date === shiftDate(today, 1) ? t('agenda.tomorrow') : undefined;
  const dayTitle = (date: string) => {
    const short = formatLocalDate(date, SHORT_DATE);
    const name = dayName(date);
    return name ? t('agenda.dayTitle', { day: name, date: short }) : short;
  };

  const strip: WeekStripDay[] = Array.from({ length: 7 }, (_, i) => {
    const date = shiftDate(today, i);
    const count = counts.get(date) ?? 0;
    const name = dayTitle(date);
    return {
      date,
      weekday: formatLocalDate(date, { weekday: 'short' }),
      day: formatLocalDate(date, { day: 'numeric' }),
      label:
        count === 0
          ? t('upcoming.day.none', { date: name })
          : count === 1
            ? t('upcoming.day.one', { date: name })
            : t('upcoming.day.many', { date: name, count }),
      marked: count > 0,
      today: i === 0,
    };
  });

  const row = (task: Task, late = false) => (
    <TaskRow
      key={task.id}
      title={task.title}
      done={false}
      priority={task.priority}
      labels={labelsOf(task)}
      project={liveProject(task, projects)?.name}
      meta={late ? formatLocalDate(task.due!.date, SHORT_DATE) : task.due!.time}
      overdue={late}
      onToggle={(checked) => {
        if (!checked) return;
        void tasks.complete(task.id);
        if (task.priority === 1) burstConfetti(); // spec §9
      }}
      onOpen={() => editor.open(task.id)}
      progress={progress.value?.[task.id]}
    />
  );

  return (
    <Screen title={t('nav.upcoming')}>
      <WeekStrip
        label={t('upcoming.week')}
        days={strip}
        onSelect={(date) => document.getElementById(dayId(date))?.scrollIntoView({ block: 'start' })}
      />
      <div className={styles.content}>
        {overdue.length > 0 && (
          <ListGroup title={t('agenda.overdue')} tone="danger">
            {overdue.map((task) => row(task, true))}
          </ListGroup>
        )}
        {days.map((day) => (
          <div key={day.date} id={dayId(day.date)} className={styles.day}>
            <ListGroup title={dayTitle(day.date)}>{day.tasks.map((task) => row(task))}</ListGroup>
          </div>
        ))}
        {overdue.length === 0 && days.length === 0 && (
          <EmptyState title={t('upcoming.empty.title')} body={t('upcoming.empty.body')} />
        )}
      </div>
      {fab}
    </Screen>
  );
}
