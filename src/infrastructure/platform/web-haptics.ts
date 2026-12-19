import type { Haptics } from '@/application/ports';

// Browsers without the Vibration API (iOS Safari, desktop) silently do nothing.
export const webHaptics: Haptics = {
  tick: () => {
    navigator.vibrate?.(10);
  },
};
