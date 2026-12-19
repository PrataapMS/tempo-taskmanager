import type { Label, Project, Task } from '@/domain';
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
