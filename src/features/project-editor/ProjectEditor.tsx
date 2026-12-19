import { useEffect, useState } from 'preact/hooks';
import type { ProjectDraft, ProjectUseCases } from '@/application/usecases/projects';
import { DEFAULT_PROJECT_COLOR, PROJECT_COLORS, type Id, type ProjectState } from '@/domain';
import { t } from '@/shared/i18n';
import { NEW, useSheetRoute } from '@/shared/sheet-route';
import { BottomSheet } from '@/ui/primitives/BottomSheet';
import { Button } from '@/ui/primitives/Button';
import { ColorPicker } from '@/ui/primitives/ColorPicker';
import { ArchiveIcon, DeleteIcon, PauseIcon, ResumeIcon, UnarchiveIcon } from '@/ui/primitives/icons';
import { TextField } from '@/ui/primitives/TextField';
import styles from './ProjectEditor.module.css';

const COLORS = PROJECT_COLORS.map((value) => ({ value, label: t(`color.${value}`) }));

/**
 * The project editor sheet, open while the URL has `?project=<id>` or `?project=new`. For an
 * existing project it is also the project menu (spec §10): pause, archive and delete.
 */
export function ProjectEditor({ projects }: { projects: ProjectUseCases }) {
  const sheet = useSheetRoute('project');
  const id = sheet.value;
  return (
    <BottomSheet
      open={id !== null}
      onClose={sheet.close}
      title={t(id === NEW ? 'project.new' : 'project.edit')}
    >
      {id !== null && <ProjectForm key={id} id={id} projects={projects} onDone={sheet.close} />}
    </BottomSheet>
  );
}

interface Loaded {
  draft: Required<ProjectDraft>;
  state: ProjectState;
}

const empty: Loaded = { draft: { name: '', color: DEFAULT_PROJECT_COLOR, emoji: '' }, state: 'active' };

function ProjectForm({ id, projects, onDone }: { id: Id; projects: ProjectUseCases; onDone: () => void }) {
  const isNew = id === NEW;
  const [loaded, setLoaded] = useState<Loaded | 'loading' | 'missing'>(isNew ? empty : 'loading');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (isNew) return;
    let current = true;
    void projects.get(id).then((project) => {
      if (!current) return;
      setLoaded(
        project
          ? {
              draft: { name: project.name, color: project.color, emoji: project.emoji ?? '' },
              state: project.state,
            }
          : 'missing',
      );
    });
    return () => (current = false);
  }, [id, isNew, projects]);

  if (loaded === 'loading') return null;
  if (loaded === 'missing') return <p className={styles.missing}>{t('project.missing')}</p>;

  const { draft, state } = loaded;
  const set = (change: Partial<ProjectDraft>) => setLoaded({ ...loaded, draft: { ...draft, ...change } });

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
      const result = isNew ? await projects.create(draft) : await projects.update(id, draft);
      if (result.ok) onDone();
      else if (result.error === 'empty-name') setError(t('project.error.emptyName'));
      else setLoaded('missing');
    });

  // State changes apply straight away and keep the sheet open, like a menu.
  const changeState = (action: ProjectUseCases['pause']) =>
    run(async () => {
      const result = await action(id);
      setLoaded(result.ok ? { ...loaded, state: result.value.state } : 'missing');
    });

  const remove = () =>
    run(async () => {
      await projects.remove(id);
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
        label={t('project.field.name')}
        value={draft.name}
        onInput={(name) => {
          set({ name });
          setError(undefined);
        }}
        error={error}
        required
        autoFocus={isNew}
      />
      <ColorPicker
        label={t('project.field.color')}
        options={COLORS}
        value={draft.color}
        onChange={(color) => set({ color })}
      />
      <TextField
        label={t('project.field.emoji')}
        hint={t('project.field.emoji.hint')}
        value={draft.emoji}
        onInput={(emoji) => set({ emoji })}
      />
      {!isNew && (
        <div className={styles.menu}>
          {state === 'active' ? (
            <>
              <Button
                variant="secondary"
                icon={PauseIcon}
                onClick={() => void changeState(projects.pause)}
                disabled={busy}
              >
                {t('project.pause')}
              </Button>
              <Button
                variant="secondary"
                icon={ArchiveIcon}
                onClick={() => void changeState(projects.archive)}
                disabled={busy}
              >
                {t('project.archive')}
              </Button>
            </>
          ) : (
            <Button
              variant="secondary"
              icon={state === 'paused' ? ResumeIcon : UnarchiveIcon}
              onClick={() => void changeState(projects.activate)}
              disabled={busy}
            >
              {t(state === 'paused' ? 'project.resume' : 'project.unarchive')}
            </Button>
          )}
        </div>
      )}
      {confirmDelete ? (
        <div className={styles.confirm}>
          <p className={styles.confirmText}>{t('project.delete.confirm')}</p>
          <div className={styles.actions}>
            <Button variant="secondary" onClick={() => setConfirmDelete(false)} disabled={busy}>
              {t('action.cancel')}
            </Button>
            <Button variant="danger" icon={DeleteIcon} onClick={() => void remove()} disabled={busy}>
              {t('project.delete')}
            </Button>
          </div>
        </div>
      ) : (
        <div className={styles.actions}>
          {!isNew && (
            <Button variant="danger" onClick={() => setConfirmDelete(true)} disabled={busy}>
              {t('action.delete')}
            </Button>
          )}
          <Button type="submit" disabled={busy}>
            {t('action.save')}
          </Button>
        </div>
      )}
    </form>
  );
}
