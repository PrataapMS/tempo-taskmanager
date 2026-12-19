import { describe, expect, it } from 'vitest';
import { aProject, aTask } from '../../../tests/support/builders';
import type { Project } from '../project/project';
import {
  isInInbox,
  shiftDate,
  streak,
  toLocalDate,
  todayAgenda,
  upcomingAgenda,
  type ProjectLookup,
} from './agenda';
import type { Task } from './task';

const TODAY = '2026-12-19'; // a Saturday
const at = (date: string, hour = 10) => {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y!, m! - 1, d, hour).getTime();
};
const lookup = (...projects: Project[]): ProjectLookup => new Map(projects.map((p) => [p.id, p]));
const titles = (tasks: Task[]) => tasks.map((t) => t.title);
const done = (date: string, over: Partial<Task> = {}) =>
  aTask({ status: 'done', completedAt: at(date), ...over });

describe('local dates', () => {
  it('formats an instant in local time and shifts across months', () => {
    expect(toLocalDate(at('2026-12-19', 23))).toBe('2026-12-19');
    expect(shiftDate('2026-12-31', 1)).toBe('2027-01-01');
    expect(shiftDate('2026-03-01', -1)).toBe('2026-02-28');
  });
});

describe('todayAgenda', () => {
  it('splits open dated tasks into overdue and due today, sorted by date, time and priority', () => {
    const tasks = [
      aTask({ title: 'later', due: { date: '2026-12-20' } }),
      aTask({ title: 'today p4', due: { date: TODAY } }),
      aTask({ title: 'today p1', priority: 1, due: { date: TODAY } }),
      aTask({ title: 'today 09:00', due: { date: TODAY, time: '09:00' } }),
      aTask({ title: 'old', due: { date: '2026-12-01' } }),
      aTask({ title: 'yesterday', due: { date: '2026-12-18' } }),
      aTask({ title: 'undated' }),
      aTask({ title: 'subtask', parentId: 'p', due: { date: TODAY } }),
    ];
    const agenda = todayAgenda(tasks, lookup(), TODAY);
    expect(titles(agenda.overdue)).toEqual(['old', 'yesterday']);
    expect(titles(agenda.due)).toEqual(['today 09:00', 'today p1', 'today p4']);
  });

  it('counts every task completed today, newest first', () => {
    const tasks = [
      done(TODAY, { title: 'morning', completedAt: at(TODAY, 8) }),
      done(TODAY, { title: 'evening', completedAt: at(TODAY, 20) }),
      done('2026-12-18', { title: 'yesterday' }),
    ];
    expect(titles(todayAgenda(tasks, lookup(), TODAY).done)).toEqual(['evening', 'morning']);
  });

  it('leaves out paused and archived projects, and treats a deleted project as none', () => {
    const paused = aProject({ state: 'paused' });
    const archived = aProject({ state: 'archived' });
    const deleted = aProject({ deletedAt: 1 });
    const active = aProject();
    const due = { date: TODAY };
    const tasks = [
      aTask({ title: 'paused', projectId: paused.id, due }),
      aTask({ title: 'archived', projectId: archived.id, due }),
      aTask({ title: 'orphan', projectId: deleted.id, due }),
      aTask({ title: 'missing', projectId: 'gone', due }),
      aTask({ title: 'active', projectId: active.id, due }),
    ];
    const projects = lookup(paused, archived, deleted, active);
    expect(titles(todayAgenda(tasks, projects, TODAY).due).sort()).toEqual(['active', 'missing', 'orphan']);
    expect(titles(tasks.filter((t) => isInInbox(t, projects)))).toEqual(['orphan', 'missing']);
  });
});

describe('upcomingAgenda', () => {
  it('groups open tasks from today on by day, with an overdue group', () => {
    const tasks = [
      aTask({ title: 'next week', due: { date: '2026-12-26' } }),
      aTask({ title: 'today', due: { date: TODAY } }),
      aTask({ title: 'tomorrow b', priority: 2, due: { date: '2026-12-20' } }),
      aTask({ title: 'tomorrow a', priority: 1, due: { date: '2026-12-20' } }),
      aTask({ title: 'overdue', due: { date: '2026-12-10' } }),
      aTask({ title: 'done', status: 'done', due: { date: '2026-12-20' } }),
    ];
    const agenda = upcomingAgenda(tasks, lookup(), TODAY);
    expect(titles(agenda.overdue)).toEqual(['overdue']);
    expect(agenda.days.map((d) => [d.date, titles(d.tasks)])).toEqual([
      [TODAY, ['today']],
      ['2026-12-20', ['tomorrow a', 'tomorrow b']],
      ['2026-12-26', ['next week']],
    ]);
  });
});

describe('streak', () => {
  it('is zero with no completed tasks', () => {
    expect(streak([aTask()], TODAY)).toBe(0);
  });

  it('counts days in a row up to today', () => {
    const tasks = [done(TODAY), done('2026-12-18'), done('2026-12-18'), done('2026-12-17')];
    expect(streak(tasks, TODAY)).toBe(3);
  });

  it('does not break before today is over', () => {
    expect(streak([done('2026-12-18'), done('2026-12-17')], TODAY)).toBe(2);
  });

  it('forgives one missed day per week', () => {
    // Thu 17 is forgiven. Mon 14 is a second miss in the same week, so Sun 13 no longer counts.
    const tasks = [done(TODAY), done('2026-12-18'), done('2026-12-16'), done('2026-12-15')];
    expect(streak(tasks, TODAY)).toBe(4);
    expect(streak([...tasks, done('2026-12-13')], TODAY)).toBe(4);
  });

  it('ends at a second missed day in the same week', () => {
    const tasks = [done(TODAY), done('2026-12-17'), done('2026-12-15')];
    expect(streak(tasks, TODAY)).toBe(2);
  });

  it('allows a skip in each week', () => {
    // Sun 13 (week of 7 to 13) and Thu 17 (week of 14 to 20) are both forgiven.
    const tasks = [done(TODAY), done('2026-12-18'), done('2026-12-16'), done('2026-12-15')];
    const withLastWeek = [...tasks, done('2026-12-14'), done('2026-12-12')];
    expect(streak(withLastWeek, TODAY)).toBe(6);
  });
});
