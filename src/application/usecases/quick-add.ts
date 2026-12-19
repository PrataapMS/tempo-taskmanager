import {
  parseQuickAdd,
  titleWithout,
  tokenPriority,
  DEFAULT_PRIORITY,
  type Id,
  type QuickAddToken,
  type Task,
} from '@/domain';
import { err, ok, type Result } from '@/shared/result';
import type { LabelUseCases } from './labels';
import type { ProjectUseCases } from './projects';
import type { TaskError, TaskUseCases } from './tasks';

export interface QuickAddUseCases {
  /**
   * Creates one task from a line such as `Call mum #Home @phone !1` (spec §10). `#name` picks the
   * active project of that name, ignoring case; with no such project the text stays in the title.
   * `@name` uses the label of that name or creates it. `!1` to `!4` set the priority. When a kind
   * appears twice, the last one wins; every parsed token still leaves the title.
   */
  add(text: string): Promise<Result<Task, TaskError>>;
}

export interface QuickAddDeps {
  tasks: TaskUseCases;
  projects: ProjectUseCases;
  labels: LabelUseCases;
}

export function createQuickAddUseCases({ tasks, projects, labels }: QuickAddDeps): QuickAddUseCases {
  return {
    async add(text) {
      const { tokens } = parseQuickAdd(text);

      let projectId: Id | null = null;
      const used: QuickAddToken[] = [];
      for (const token of tokens) {
        if (token.kind === 'project') {
          const project = await projects.findActiveByName(token.value);
          if (!project) continue;
          projectId = project.id;
        }
        used.push(token);
      }

      const title = titleWithout(text, used);
      if (!title) return err('empty-title');

      const labelIds: Id[] = [];
      for (const token of used.filter((t) => t.kind === 'label')) {
        const label = await labels.findOrCreate(token.value);
        if (label.ok) labelIds.push(label.value.id);
      }

      const priority =
        used
          .filter((t) => t.kind === 'priority')
          .map(tokenPriority)
          .at(-1) ?? DEFAULT_PRIORITY;
      const created = await tasks.create({ title, projectId, priority, labelIds });
      return created.ok ? ok(created.value) : created;
    },
  };
}
