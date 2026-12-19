import type { BackupData } from '@/application/ports';
import type { Block, Label, Project, SavedFilter, Task } from '@/domain';
import { newId } from '@/shared/ids';

export const aTask = (over: Partial<Task> = {}): Task => ({
  id: newId(),
  createdAt: 0,
  updatedAt: 0,
  rev: 0,
  title: 'Task',
  projectId: null,
  labelIds: [],
  priority: 4,
  status: 'open',
  order: 'a0',
  reminders: [],
  ...over,
});

export const aProject = (over: Partial<Project> = {}): Project => ({
  id: newId(),
  createdAt: 0,
  updatedAt: 0,
  rev: 0,
  name: 'Project',
  color: 'blue',
  state: 'active',
  order: 'a0',
  ...over,
});

export const aLabel = (over: Partial<Label> = {}): Label => ({
  id: newId(),
  createdAt: 0,
  updatedAt: 0,
  rev: 0,
  name: 'Label',
  ...over,
});

export const aBlock = (over: Partial<Block> = {}): Block => ({
  id: newId(),
  createdAt: 0,
  updatedAt: 0,
  rev: 0,
  taskId: newId(),
  start: 0,
  end: 1_800_000,
  state: 'proposed',
  source: 'user',
  ...over,
});

export const aFilter = (over: Partial<SavedFilter> = {}): SavedFilter => ({
  id: newId(),
  createdAt: 0,
  updatedAt: 0,
  rev: 0,
  name: 'Filter',
  query: 'today',
  ...over,
});

/** One of every record type, with every optional task field set and a tombstone. */
export const aBackupData = (): BackupData => {
  const project = aProject({ name: 'Home', emoji: '🏠', updatedAt: 5, rev: 2 });
  const label = aLabel({ name: 'errand', color: 'teal' });
  return {
    tasks: [
      aTask({
        title: 'Every field',
        notes: 'Notes',
        projectId: project.id,
        parentId: 'parent',
        labelIds: [label.id],
        priority: 1,
        status: 'done',
        completedAt: 9,
        due: { date: '2026-12-24', time: '09:30' },
        recurrence: { rrule: 'FREQ=WEEKLY', mode: 'fixed' },
        estimateMin: 30,
        actualMin: 45,
        complexity: 'M',
        order: 'a1',
        reminders: [{ id: 'r1', kind: 'before', offsetMin: 15 }],
        localOnly: true,
      }),
      aTask({ title: 'Deleted', deletedAt: 7 }),
    ],
    blocks: [aBlock()],
    projects: [project],
    labels: [label],
    filters: [aFilter({ icon: 'star' })],
    settings: { theme: 'dark', planner: { dayStart: '09:00' } },
  };
};
