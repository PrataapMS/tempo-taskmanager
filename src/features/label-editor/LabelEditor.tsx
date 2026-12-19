import { useEffect, useState } from 'preact/hooks';
import type { LabelError, LabelUseCases } from '@/application/usecases/labels';
import { PROJECT_COLORS, type Id } from '@/domain';
import { t, type MessageKey } from '@/shared/i18n';
import { NEW, useSheetRoute } from '@/shared/sheet-route';
import { BottomSheet } from '@/ui/primitives/BottomSheet';
import { Button } from '@/ui/primitives/Button';
import { ColorPicker } from '@/ui/primitives/ColorPicker';
import { DeleteIcon } from '@/ui/primitives/icons';
import { TextField } from '@/ui/primitives/TextField';
import styles from './LabelEditor.module.css';

const NONE = 'none';
const COLORS = ([NONE, ...PROJECT_COLORS] as const).map((value) => ({ value, label: t(`color.${value}`) }));

/** The label editor sheet, open while the URL has `?label=<id>` or `?label=new`. */
export function LabelEditor({ labels }: { labels: LabelUseCases }) {
  const sheet = useSheetRoute('label');
  const id = sheet.value;
  return (
    <BottomSheet open={id !== null} onClose={sheet.close} title={t(id === NEW ? 'label.new' : 'label.edit')}>
      {id !== null && <LabelForm key={id} id={id} labels={labels} onDone={sheet.close} />}
    </BottomSheet>
  );
}

interface Draft {
  name: string;
  color: string;
}

const empty: Draft = { name: '', color: NONE };

const errorText: Record<Exclude<LabelError, 'not-found'>, MessageKey> = {
  'empty-name': 'label.error.emptyName',
  'duplicate-name': 'label.error.duplicateName',
};

function LabelForm({ id, labels, onDone }: { id: Id; labels: LabelUseCases; onDone: () => void }) {
  const isNew = id === NEW;
  const [draft, setDraft] = useState<Draft | 'loading' | 'missing'>(isNew ? empty : 'loading');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (isNew) return;
    let current = true;
    void labels.get(id).then((label) => {
      if (current) setDraft(label ? { name: label.name, color: label.color ?? NONE } : 'missing');
    });
    return () => (current = false);
  }, [id, isNew, labels]);

  if (draft === 'loading') return null;
  if (draft === 'missing') return <p className={styles.missing}>{t('label.missing')}</p>;

  const set = (change: Partial<Draft>) => setDraft({ ...draft, ...change });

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
      const fields = { name: draft.name, color: draft.color === NONE ? undefined : draft.color };
      const result = isNew ? await labels.create(fields) : await labels.update(id, fields);
      if (result.ok) onDone();
      else if (result.error === 'not-found') setDraft('missing');
      else setError(t(errorText[result.error]));
    });

  const remove = () =>
    run(async () => {
      await labels.remove(id);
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
        label={t('label.field.name')}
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
        label={t('label.field.color')}
        options={COLORS}
        value={draft.color}
        onChange={(color) => set({ color })}
      />
      {confirmDelete ? (
        <div className={styles.confirm}>
          <p className={styles.confirmText}>{t('label.delete.confirm')}</p>
          <div className={styles.actions}>
            <Button variant="secondary" onClick={() => setConfirmDelete(false)} disabled={busy}>
              {t('action.cancel')}
            </Button>
            <Button variant="danger" icon={DeleteIcon} onClick={() => void remove()} disabled={busy}>
              {t('label.delete')}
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
