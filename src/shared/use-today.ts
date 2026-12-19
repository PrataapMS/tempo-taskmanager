import { useEffect, useState } from 'preact/hooks';

/** Keeps a date string current across midnight and when the app comes back to the foreground. */
export function useToday(today: () => string): string {
  const [value, setValue] = useState(today);
  useEffect(() => {
    const refresh = () => setValue(today());
    const timer = setInterval(refresh, 60_000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [today]);
  return value;
}
