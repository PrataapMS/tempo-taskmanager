import { addDays, format, isSameISOWeek, parseISO } from 'date-fns';
import type { Id } from '../entity';
import { compareOrder } from '../ordering/order';
import type { Project } from '../project/project';
import type { Task } from './task';

/** A floating local date, 'YYYY-MM-DD' (spec §4). */
export type LocalDate = string;

export const toLocalDate = (instant: number): LocalDate => format(instant, 'yyyy-MM-dd');

export const shiftDate = (date: LocalDate, days: number): LocalDate =>
  format(addDays(parseISO(date), days), 'yyyy-MM-dd');

/**
 * The project a task shows under. Tasks in paused or archived projects stay out of Today and Upcoming
 * (spec §10). A task whose project is missing or deleted (restored after its project went) counts as
 * having no project, so it shows in the Inbox.
 */
export type ProjectLookup = ReadonlyMap<Id, Project>;

export const liveProject = (task: Task, projects: ProjectLookup): Project | undefined => {
  const project = task.projectId === null ? undefined : projects.get(task.projectId);
  return project && project.deletedAt === undefined ? project : undefined;
};

export const isInInbox = (task: Task, projects: ProjectLookup): boolean => !liveProject(task, projects);

const inAgenda = (task: Task, projects: ProjectLookup) =>
  task.parentId === undefined && (liveProject(task, projects)?.state ?? 'active') === 'active';

const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** By date, timed tasks first by time, then by priority, then in manual order. */
const byDueThenPriority = (a: Task, b: Task) =>
  compare(a.due?.date ?? '', b.due?.date ?? '') ||
  compare(a.due?.time ?? '~', b.due?.time ?? '~') ||
  a.priority - b.priority ||
  compareOrder(a, b);

const openDue = (tasks: Task[], projects: ProjectLookup) =>
  tasks
    .filter((t) => t.status === 'open' && t.due !== undefined && inAgenda(t, projects))
    .sort(byDueThenPriority);

export interface TodayAgenda {
  overdue: Task[];
  due: Task[];
  /** Everything completed today, so the progress ring counts every win. */
  done: Task[];
}

export function todayAgenda(tasks: Task[], projects: ProjectLookup, today: LocalDate): TodayAgenda {
  const open = openDue(tasks, projects);
  return {
    overdue: open.filter((t) => t.due!.date < today),
    due: open.filter((t) => t.due!.date === today),
    done: tasks
      .filter(
        (t) =>
          t.status === 'done' &&
          t.completedAt !== undefined &&
          toLocalDate(t.completedAt) === today &&
          inAgenda(t, projects),
      )
      .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0)),
  };
}

export interface UpcomingAgenda {
  overdue: Task[];
  /** Days from today on that have open tasks, in date order. */
  days: { date: LocalDate; tasks: Task[] }[];
}

export function upcomingAgenda(tasks: Task[], projects: ProjectLookup, today: LocalDate): UpcomingAgenda {
  const open = openDue(tasks, projects);
  const days = new Map<LocalDate, Task[]>();
  for (const task of open) {
    if (task.due!.date < today) continue;
    const day = days.get(task.due!.date);
    if (day) day.push(task);
    else days.set(task.due!.date, [task]);
  }
  return {
    overdue: open.filter((t) => t.due!.date < today),
    days: [...days].map(([date, list]) => ({ date, tasks: list })),
  };
}

/**
 * Days in a row with at least one completed task, up to today (spec §9). Today only adds to the
 * streak; it cannot break it before the day is over. One missed day per ISO week (Monday to Sunday)
 * is forgiven, so a single skip never resets it.
 */
export function streak(tasks: Task[], today: LocalDate): number {
  const days = new Set<LocalDate>();
  for (const t of tasks) {
    if (t.status === 'done' && t.completedAt !== undefined) days.add(toLocalDate(t.completedAt));
  }
  if (days.size === 0) return 0;
  const first = [...days].sort()[0]!;

  let count = 0;
  let skipped: LocalDate | undefined;
  let day = days.has(today) ? today : shiftDate(today, -1);
  while (day >= first) {
    if (days.has(day)) {
      count++;
    } else if (!skipped || !isSameISOWeek(parseISO(skipped), parseISO(day))) {
      skipped = day;
    } else {
      break;
    }
    day = shiftDate(day, -1);
  }
  return count;
}
