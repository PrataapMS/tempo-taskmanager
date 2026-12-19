import { useEffect, useState } from 'preact/hooks';
import type { UndoCommand, UndoManager } from '@/application/undo';
import { t } from '@/shared/i18n';
import { Snackbar } from '@/ui/primitives/Snackbar';

/** Offers Undo for the latest complete, delete or move for 6 seconds (spec §9). */
export function UndoSnackbar({ undo }: { undo: UndoManager }) {
  const [latest, setLatest] = useState<UndoCommand>();
  useEffect(() => undo.watch(setLatest), [undo]);
  return (
    <Snackbar
      message={latest ? t(`undo.${latest.kind}`) : null}
      resetKey={latest}
      onAction={() => void undo.undo()}
      onDismiss={() => undo.dismiss()}
    />
  );
}
