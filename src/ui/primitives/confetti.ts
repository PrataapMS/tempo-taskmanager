import confetti from 'canvas-confetti';
import styles from './confetti.module.css';

const TOKENS = ['--color-accent', '--color-success', '--color-warning', '--color-project-sky'];

let fire: confetti.CreateTypes | undefined;

// canvas-confetti wants hex colours; the tokens use light-dark(), so read what the browser resolved.
function tokenColors(): string[] {
  const probe = document.createElement('span');
  document.body.append(probe);
  const colors = TOKENS.map((token) => {
    probe.style.color = `var(${token})`;
    const [r = 0, g = 0, b = 0] = (getComputedStyle(probe).color.match(/\d+/g) ?? []).map(Number);
    return `#${[r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('')}`;
  });
  probe.remove();
  return colors;
}

/**
 * A short burst of about 30 particles (spec §9), for clearing Today or finishing a P1 task. Skipped
 * with reduced motion. Drawn on the page's own canvas without a worker, which the CSP would block.
 */
export function burstConfetti() {
  if (!fire) {
    const canvas = document.createElement('canvas');
    if (!canvas.getContext('2d')) return;
    canvas.className = styles.canvas ?? '';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.append(canvas);
    fire = confetti.create(canvas, { resize: true, disableForReducedMotion: true });
  }
  void fire({
    particleCount: 30,
    spread: 70,
    startVelocity: 35,
    ticks: 90,
    origin: { y: 0.7 },
    colors: tokenColors(),
  });
}
