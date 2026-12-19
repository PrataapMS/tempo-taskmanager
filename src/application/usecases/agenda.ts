import { toLocalDate, type LocalDate, type Project, type ProjectLookup, type Task } from '@/domain';
import type { Clock, ProjectRepository, TaskRepository, Unsubscribe } from '../ports';

/** Every live task with the live projects, for views that span projects (Inbox, Today, Upcoming). */
export interface AgendaSnapshot {
  tasks: Task[];
  projects: ProjectLookup;
}

export interface AgendaUseCases {
  /** Today's local date from the clock. */
  today(): LocalDate;
  watch(cb: (snapshot: AgendaSnapshot) => void): Unsubscribe;
}

export interface AgendaDeps {
  tasks: TaskRepository;
  projects: ProjectRepository;
  clock: Clock;
}

export function createAgendaUseCases({ tasks, projects, clock }: AgendaDeps): AgendaUseCases {
  return {
    today: () => toLocalDate(clock.now()),

    watch(cb) {
      let taskRows: Task[] | undefined;
      let projectRows: ProjectLookup | undefined;
      const emit = () => {
        if (taskRows && projectRows) cb({ tasks: taskRows, projects: projectRows });
      };
      const stopTasks = tasks.watch({}, (rows) => {
        taskRows = rows;
        emit();
      });
      const stopProjects = projects.watch({}, (rows: Project[]) => {
        projectRows = new Map(rows.map((p) => [p.id, p]));
        emit();
      });
      return () => {
        stopTasks();
        stopProjects();
      };
    },
  };
}
