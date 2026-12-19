import { useRef, useState } from 'preact/hooks';
import type { QuickAddUseCases } from '@/application/usecases/quick-add';
import {
  findByName,
  parseQuickAdd,
  removeToken,
  replaceToken,
  PRIORITIES,
  type Label,
  type Project,
  type QuickAddToken,
} from '@/domain';
import { t } from '@/shared/i18n';
import { useWatch, type Subscribe } from '@/shared/watch-signal';
import { Button } from '@/ui/primitives/Button';
import { Chip } from '@/ui/primitives/Chip';
import { AddIcon } from '@/ui/primitives/icons';
import styles from './QuickAdd.module.css';

export interface QuickAddProps {
  quickAdd: QuickAddUseCases;
  projects: Subscribe<Project[]>;
  labels: Subscribe<Label[]>;
}

/** The chip being corrected, found again by position after every edit of the line. */
interface Picked {
  kind: QuickAddToken['kind'];
  start: number;
}

/** One-line entry that parses `#project`, `@label` and `!priority` as you type (spec §10). */
export function QuickAdd({ quickAdd, projects, labels }: QuickAddProps) {
  const [text, setText] = useState('');
  const latestText = useRef(text);
  latestText.current = text;
  const [picked, setPicked] = useState<Picked | null>(null);
  const [message, setMessage] = useState<{ text: string; error: boolean }>();
  const [busy, setBusy] = useState(false);
  const allProjects = useWatch(projects, [projects]);
  const allLabels = useWatch(labels, [labels]);
  const activeProjects = (allProjects.value ?? []).filter((p) => p.state === 'active');
  const knownLabels = allLabels.value ?? [];

  const { tokens } = parseQuickAdd(text);
  const current = tokens.find((tok) => tok.kind === picked?.kind && tok.start === picked.start);

  const edit = (next: string) => {
    setText(next);
    setPicked(null);
    setMessage(undefined);
  };

  const chipLabel = (token: QuickAddToken) => {
    if (token.kind === 'priority') return t(`priority.short.${token.value as '1'}`);
    if (token.kind === 'project') {
      const project = findByName(activeProjects, token.value);
      return project ? `#${project.name}` : t('quickAdd.chip.noProject', { name: token.value });
    }
    const label = findByName(knownLabels, token.value);
    return label ? `@${label.name}` : t('quickAdd.chip.newLabel', { name: token.value });
  };

  const choices = (token: QuickAddToken) => {
    if (token.kind === 'priority') {
      return PRIORITIES.map((p) => ({ value: String(p), label: t(`priority.short.${p}`) }));
    }
    const items = token.kind === 'project' ? activeProjects : knownLabels;
    return items.map((item) => ({ value: item.name, label: item.name }));
  };

  const submit = async (event: Event) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    const submitted = text;
    const result = await quickAdd.add(submitted);
    setBusy(false);
    if (!result.ok) return setMessage({ text: t('task.error.emptyTitle'), error: true });
    // Read the signal again: the list may have loaded while the task was being saved.
    const project = allProjects.value?.find((p) => p.id === result.value.projectId);
    setMessage({
      text: project ? t('quickAdd.added.project', { project: project.name }) : t('quickAdd.added'),
      error: false,
    });
    // Keep a next line typed while this one was saving.
    if (latestText.current !== submitted) return;
    setText('');
    setPicked(null);
  };

  return (
    <form className={styles.form} onSubmit={submit} aria-label={t('quickAdd.label')}>
      {tokens.length > 0 && (
        <div className={styles.chips}>
          {tokens.map((token) => (
            <Chip
              key={`${token.kind}-${token.start}`}
              label={chipLabel(token)}
              selected={token === current}
              onClick={() => setPicked(token === current ? null : { kind: token.kind, start: token.start })}
            />
          ))}
        </div>
      )}
      {current && (
        <div className={styles.chips} role="group" aria-label={t(`quickAdd.fix.${current.kind}`)}>
          {choices(current).map((choice) => (
            <Chip
              key={choice.value}
              label={choice.label}
              selected={findByName([{ name: current.value }], choice.value) !== undefined}
              onClick={() => edit(replaceToken(text, current, choice.value))}
            />
          ))}
          <Button variant="ghost" onClick={() => edit(removeToken(text, current))}>
            {t('quickAdd.remove')}
          </Button>
        </div>
      )}
      <p className={message?.error ? styles.error : styles.notice} aria-live="polite">
        {message?.text}
      </p>
      <div className={styles.row}>
        <input
          className={styles.input}
          type="text"
          value={text}
          placeholder={t('quickAdd.placeholder')}
          aria-label={t('quickAdd.field')}
          autoComplete="off"
          enterKeyHint="done"
          onInput={(event) => edit(event.currentTarget.value)}
        />
        <Button type="submit" icon={AddIcon} disabled={busy}>
          {t('quickAdd.submit')}
        </Button>
      </div>
    </form>
  );
}
