import { useEffect, useState } from 'preact/hooks';
import { useRoute } from 'wouter-preact';
import type { TaskDraft, TaskUseCases } from '@/application/usecases/tasks';
import type { Id, Label, Priority, Project } from '@/domain';
import { t } from '@/shared/i18n';
import { NEW, useSheetRoute } from '@/shared/sheet-route';
import { useWatch, type Subscribe } from '@/shared/watch-signal';
import { BottomSheet } from '@/ui/primitives/BottomSheet';
import { Button } from '@/ui/primitives/Button';
import { Chip } from '@/ui/primitives/Chip';
import { SegmentedControl } from '@/ui/primitives/SegmentedControl';
import { SelectField } from '@/ui/primitives/SelectField';
import { TextField } from '@/ui/primitives/TextField';
import { Subtasks } from './Subtasks';
import styles from './TaskEditor.module.css';

export interface TaskEditorProps {
  tasks: TaskUseCases;
  projects: Subscribe<Project[]>;
  labels: Subscribe<Label[]>;
}

const PRIORITIES = ([1, 2, 3, 4] as const).map((p) => ({
  value: String(p),
  label: t(`priority.short.${p}`),
}));

/** The task editor sheet, open while the URL has `?task=<id>` or `?task=new`. */
export function TaskEditor({ tasks, projects, labels }: TaskEditorProps) {
  const sheet = useSheetRoute('task');
  const id = sheet.value;
  return (
    <BottomSheet open={id !== null} onClose={sheet.close} title={t(id === NEW ? 'task.new' : 'task.edit')}>
      {id !== null && (
        <TaskForm key={id} id={id} tasks={tasks} projects={projects} labels={labels} onDone={sheet.close} />
      )}
    </BottomSheet>
  );
}

const emptyDraft: TaskDraft = { title: '', notes: '', projectId: null, priority: 4, labelIds: [] };

interface TaskFormProps extends TaskEditorProps {
  id: Id;
  onDone: () => void;
}

function TaskForm({ id, tasks, projects, labels, onDone }: TaskFormProps) {
  const isNew = id === NEW;
  // A task added on a project screen starts in that project.
  const [, onProject] = useRoute<{ id: string }>('/project/:id');
  const [draft, setDraft] = useState<TaskDraft | 'loading' | 'missing'>(
    isNew ? { ...emptyDraft, projectId: onProject?.id ?? null } : 'loading',
  );
  const [isSubtask, setIsSubtask] = useState(false);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const allProjects = useWatch(projects, [projects]);
  const allLabels = useWatch(labels, [labels]);

  useEffect(() => {
    if (isNew) return;
    let current = true;
    void tasks.get(id).then((task) => {
      if (!current) return;
      setIsSubtask(task?.parentId !== undefined);
      setDraft(
        task
          ? {
              title: task.title,
              notes: task.notes ?? '',
              projectId: task.projectId,
              priority: task.priority,
              labelIds: task.labelIds,
            }
          : 'missing',
      );
    });
    return () => (current = false);
  }, [id, isNew, tasks]);

  if (draft === 'loading') return null;
  if (draft === 'missing') return <p className={styles.missing}>{t('task.missing')}</p>;

  const set = (change: Partial<TaskDraft>) => setDraft({ ...draft, ...change });
  // Paused and archived projects are hidden, except the one the task is already in.
  const projectOptions = (allProjects.value ?? []).filter(
    (p) => p.state === 'active' || p.id === draft.projectId,
  );

  const selectedLabels = draft.labelIds ?? [];
  const toggleLabel = (labelId: Id) =>
    set({
      labelIds: selectedLabels.includes(labelId)
        ? selectedLabels.filter((l) => l !== labelId)
        : [...selectedLabels, labelId],
    });
  const labelOptions = allLabels.value ?? [];

  const run = async (action: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try {
      await action();
    } finally {
      setBusy(false);
    }
  };

  const save = () =>
    run(async () => {
      const result = isNew ? await tasks.create(draft) : await tasks.update(id, draft);
      if (result.ok) onDone();
      else if (result.error === 'empty-title') setError(t('task.error.emptyTitle'));
      else setDraft('missing');
    });

  const remove = () =>
    run(async () => {
      await tasks.remove(id);
      onDone();
    });

  return (
    <form
      className={styles.form}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <TextField
        label={t('task.field.title')}
        value={draft.title}
        onInput={(title) => {
          set({ title });
          setError(undefined);
        }}
        error={error}
        required
        autoFocus={isNew}
      />
      <TextField
        label={t('task.field.notes')}
        value={draft.notes ?? ''}
        onInput={(notes) => set({ notes })}
        multiline
      />
      {/* Until a project exists every task is in the Inbox, so the field would offer one choice. */}
      {projectOptions.length > 0 && (
        <SelectField
          label={t('task.field.project')}
          value={draft.projectId ?? ''}
          options={[
            { value: '', label: t('nav.inbox') },
            ...projectOptions.map((p) => ({ value: p.id, label: p.emoji ? `${p.emoji} ${p.name}` : p.name })),
          ]}
          onChange={(value) => set({ projectId: value || null })}
        />
      )}
      <SegmentedControl
        label={t('task.field.priority')}
        options={PRIORITIES}
        value={String(draft.priority)}
        onChange={(value) => set({ priority: Number(value) as Priority })}
      />
      {/* Labels are made in Browse, Labels; until one exists the field would be empty. */}
      {labelOptions.length > 0 && (
        <fieldset className={styles.labels}>
          <legend className={styles.legend}>{t('task.field.labels')}</legend>
          <div className={styles.chips}>
            {labelOptions.map((label) => (
              <Chip
                key={label.id}
                label={label.name}
                selected={selectedLabels.includes(label.id)}
                onClick={() => toggleLabel(label.id)}
              />
            ))}
          </div>
        </fieldset>
      )}
      {!isNew && !isSubtask && <Subtasks parentId={id} tasks={tasks} />}
      <div className={styles.actions}>
        {!isNew && (
          <Button variant="danger" onClick={() => void remove()} disabled={busy}>
            {t('action.delete')}
          </Button>
        )}
        <Button type="submit" disabled={busy}>
          {t('action.save')}
        </Button>
      </div>
    </form>
  );
}
