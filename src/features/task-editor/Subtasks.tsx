import { useEffect, useState } from 'preact/hooks';
import type { TaskUseCases } from '@/application/usecases/tasks';
import type { Id, Task } from '@/domain';
import { t } from '@/shared/i18n';
import { useWatch } from '@/shared/watch-signal';
import { IconButton } from '@/ui/primitives/Button';
import { Checkbox } from '@/ui/primitives/Checkbox';
import { AddIcon, DeleteIcon } from '@/ui/primitives/icons';
import styles from './Subtasks.module.css';

interface SubtasksProps {
  parentId: Id;
  tasks: TaskUseCases;
}

/** The subtask checklist of a saved task (spec §2). Changes are saved as they are made. */
export function Subtasks({ parentId, tasks }: SubtasksProps) {
  const list = useWatch<Task[]>((cb) => tasks.watch({ parentId }, cb), [tasks, parentId]);
  const [title, setTitle] = useState('');

  const add = async () => {
    const result = await tasks.addSubtask(parentId, title);
    if (result.ok) setTitle('');
  };

  return (
    <section className={styles.section} aria-labelledby={`subtasks-${parentId}`}>
      <h3 id={`subtasks-${parentId}`} className={styles.heading}>
        {t('subtask.heading')}
      </h3>
      <ul className={styles.list}>
        {(list.value ?? []).map((task) => (
          <SubtaskRow key={task.id} task={task} tasks={tasks} />
        ))}
      </ul>
      <div className={styles.row}>
        <input
          className={styles.input}
          aria-label={t('subtask.new')}
          placeholder={t('subtask.new')}
          value={title}
          onInput={(event) => setTitle(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return;
            event.preventDefault(); // Enter adds the subtask; it must not save the task form
            void add();
          }}
        />
        <IconButton label={t('subtask.add')} icon={AddIcon} onClick={() => void add()} />
      </div>
    </section>
  );
}

function SubtaskRow({ task, tasks }: { task: Task; tasks: TaskUseCases }) {
  const [title, setTitle] = useState(task.title);
  useEffect(() => setTitle(task.title), [task.title]);

  const rename = () => {
    const next = title.trim();
    if (!next) setTitle(task.title);
    else if (next !== task.title) void tasks.update(task.id, { title: next });
  };

  return (
    <li className={`${styles.row} ${task.status === 'done' ? styles.done : ''}`}>
      <Checkbox
        label={task.title}
        checked={task.status === 'done'}
        onChange={(done) => void (done ? tasks.complete(task.id) : tasks.uncomplete(task.id))}
      />
      <input
        className={styles.input}
        aria-label={t('subtask.title')}
        value={title}
        onInput={(event) => setTitle(event.currentTarget.value)}
        onBlur={rename}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return;
          event.preventDefault();
          event.currentTarget.blur();
        }}
      />
      <IconButton
        label={t('subtask.delete', { title: task.title })}
        icon={DeleteIcon}
        onClick={() => void tasks.remove(task.id)}
      />
    </li>
  );
}
