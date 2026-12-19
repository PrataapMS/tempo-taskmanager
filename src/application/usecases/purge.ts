import type { Clock, LabelRepository, ProjectRepository, TaskRepository } from '../ports';

/** Spec §4: soft deleted records are kept this long, so Undo and restore have time to work. */
export const TOMBSTONE_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export interface PurgeDeps {
  tasks: TaskRepository;
  projects: ProjectRepository;
  labels: LabelRepository;
  clock: Clock;
}

/** Hard deletes records soft deleted more than 30 days ago. Returns how many were removed. */
export function createPurgeDeletedRecords({
  tasks,
  projects,
  labels,
  clock,
}: PurgeDeps): () => Promise<number> {
  return async () => {
    const cutoff = clock.now() - TOMBSTONE_TTL_MS;
    const counts = await Promise.all([
      tasks.purgeDeletedBefore(cutoff),
      projects.purgeDeletedBefore(cutoff),
      labels.purgeDeletedBefore(cutoff),
    ]);
    return counts.reduce((sum, n) => sum + n, 0);
  };
}
