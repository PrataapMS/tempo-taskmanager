import { useEffect, useRef, useState } from 'preact/hooks';
import { useLocation, useSearch } from 'wouter-preact';
import type { AppLifecycle } from '@/application/ports';
import { t } from '@/shared/i18n';
import { isSheetOpen } from '@/shared/sheet-route';
import { Button } from '@/ui/primitives/Button';
import { Dialog } from '@/ui/primitives/Dialog';

/** Back with nothing open asks before leaving the app (spec §10). */
export function ExitPrompt({ lifecycle }: { lifecycle: AppLifecycle }) {
  const [location, navigate] = useLocation();
  const search = useSearch();
  const [asking, setAsking] = useState(false);
  const shown = useRef({ location, search, navigate });
  shown.current = { location, search, navigate };

  useEffect(
    () =>
      lifecycle.onBack(() => {
        // Back has left the app's own history entries; keep the screen the user was on.
        const { location, search, navigate } = shown.current;
        navigate(location, { replace: true });
        // A deep-linked sheet has no entry of its own, so this Back only closes it.
        if (isSheetOpen(search)) lifecycle.stay();
        else setAsking(true);
      }),
    [lifecycle],
  );

  const stay = () => {
    setAsking(false);
    lifecycle.stay();
  };
  const exit = () => {
    setAsking(false);
    lifecycle.exit();
  };

  return (
    <Dialog
      open={asking}
      onClose={stay}
      title={t('exit.title')}
      actions={
        <>
          <Button variant="secondary" onClick={stay}>
            {t('exit.stay')}
          </Button>
          <Button onClick={exit}>{t('exit.confirm')}</Button>
        </>
      }
    >
      <p>{t('exit.body')}</p>
    </Dialog>
  );
}
