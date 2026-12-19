/** Short vibration feedback. The web adapter uses navigator.vibrate; Android will use Capacitor. */
export interface Haptics {
  tick(): void;
}
