import { useEffect, useRef } from 'preact/hooks';
import { useLocation } from 'wouter-preact';
import type { ProjectUseCases } from '@/application/usecases/projects';
import type { SubtaskProgress, TaskUseCases } from '@/application/usecases/tasks';
import type { Id, Priority, Project, Task } from '@/domain';
import { t } from '@/shared/i18n';
import { useTaskLabels } from '@/shared/labels';
import { NEW, useSheetRoute } from '@/shared/sheet-route';
import { goToRoot } from '@/shared/sub-screen';
import { useWatch } from '@/shared/watch-signal';
import { Fab, IconButton } from '@/ui/primitives/Button';
import { Chip } from '@/ui/primitives/Chip';
import { burstConfetti } from '@/ui/primitives/confetti';
import { EmptyState } from '@/ui/primitives/EmptyState';
import { AddIcon, MoreIcon } from '@/ui/primitives/icons';
import { ListGroup } from '@/ui/primitives/ListGroup';
import { ProjectMark } from '@/ui/primitives/ProjectMark';
import { Screen } from '@/ui/primitives/Screen';
import { TaskRowSkeleton } from '@/ui/primitives/Skeleton';
import { TaskRow } from '@/ui/primitives/TaskRow';
import styles from './ProjectScreen.module.css';

export interface ProjectScreenProps {
  id: Id;
  projects: ProjectUseCases;
  tasks: TaskUseCases;
}

const PRIORITIES: Priority[] = [1, 2, 3, 4];

/**
 * A project's tasks grouped by priority (spec §10). Grouping by date arrives with due dates in
 * iteration 2, behind the `dueDates` flag.
 */
export function ProjectScreen({ id, projects, tasks }: ProjectScreenProps) {
  const menu = useSheetRoute('project');
  const taskEditor = useSheetRoute('task');
  const labelsOf = useTaskLabels();
  const [, navigate] = useLocation();
  const all = useWatch<Project[]>((cb) => projects.watch({}, cb), [projects]);
  const list = useWatch<Task[]>((cb) => tasks.watch({ projectId: id, topLevel: true }, cb), [tasks, id]);
  const progress = useWatch<Record<Id, SubtaskProgress>>(tasks.watchProgress, [tasks]);
  const project = all.value?.find((p) => p.id === id);

  // Once the project is deleted (from its menu), leave for Browse after the sheet has closed.
  const seen = useRef(false);
  if (project) seen.current = true;
  const gone = all.value !== undefined && !project;
  const sheetOpen = menu.value !== null || taskEditor.value !== null;
  useEffect(() => {
    if (gone && seen.current && !sheetOpen) goToRoot('/browse', navigate);
  }, [gone, sheetOpen, navigate]);

  // IndexedDB answers within a frame, so there is no skeleton for the project itself.
  if (all.value === undefined) return null;
  if (!project) {
    return (
      <Screen title={t('nav.browse')}>
        <EmptyState title={t('project.gone.title')} body={t('project.gone.body')} />
      </Screen>
    );
  }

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
      onOpen={() => taskEditor.open(task.id)}
      progress={progress.value?.[task.id]}
    />
  );

  const topLevel = list.value ?? [];
  const open = topLevel.filter((task) => task.status === 'open');
  const done = topLevel.filter((task) => task.status === 'done');

  return (
    <Screen
      title={project.name}
      leading={<ProjectMark color={project.color} emoji={project.emoji} />}
      action={<IconButton label={t('project.options')} icon={MoreIcon} onClick={() => menu.open(id)} />}
    >
      {project.state !== 'active' && (
        <p className={styles.state}>
          <Chip label={t(`project.state.${project.state}`)} />
        </p>
      )}
      <div className={styles.content} aria-busy={list.value === undefined}>
        {list.value === undefined ? (
          <TaskRowSkeleton />
        ) : open.length === 0 ? (
          <EmptyState title={t('project.empty.title')} body={t('project.empty.body')} />
        ) : (
          PRIORITIES.map((priority) => {
            const group = open.filter((task) => task.priority === priority);
            return (
              group.length > 0 && (
                <ListGroup
                  key={priority}
                  title={t(`priority.${priority}`)}
                  onReorder={(taskId, afterId) => void tasks.move(taskId, afterId)}
                >
                  {group.map(row)}
                </ListGroup>
              )
            );
          })
        )}
        {done.length > 0 && <ListGroup title={t('project.completed')}>{done.map(row)}</ListGroup>}
      </div>
      <Fab label={t('task.add')} icon={AddIcon} onClick={() => taskEditor.open(NEW)} />
    </Screen>
  );
}
