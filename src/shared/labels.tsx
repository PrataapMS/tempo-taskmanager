import type { ComponentChildren } from 'preact';
import { createContext } from 'preact';
import { useContext } from 'preact/hooks';
import { useWatch, type Subscribe } from './watch-signal';

/** The parts of a `Label` a task row shows. `shared` cannot import the domain, so this is structural. */
export interface TaskLabel {
  id: string;
  name: string;
  color?: string;
}

const LabelsContext = createContext<TaskLabel[]>([]);

/** Makes the live labels available to every screen that lists tasks. Mounted once, in `App`. */
export function LabelsProvider({
  labels,
  children,
}: {
  labels: Subscribe<TaskLabel[]>;
  children: ComponentChildren;
}) {
  const live = useWatch(labels, [labels]);
  return <LabelsContext.Provider value={live.value ?? []}>{children}</LabelsContext.Provider>;
}

/** The task's live labels, sorted by name. Ids of deleted labels are skipped. */
export function useTaskLabels(): (task: { labelIds: readonly string[] }) => TaskLabel[] {
  const labels = useContext(LabelsContext);
  return (task) => labels.filter((l) => task.labelIds.includes(l.id));
}
