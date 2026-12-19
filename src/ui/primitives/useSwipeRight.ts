import { useRef, useState } from 'preact/hooks';

/** How far a row must travel to count as a swipe. */
export const SWIPE_DISTANCE_PX = 96;
const LOCK_PX = 8;

/**
 * Swipe right on touch and pen (spec §10). Vertical moves stay scrolls (with `touch-action: pan-y`
 * on the element), and a click that ends a swipe is swallowed so it does not also tap the row.
 */
export function useSwipeRight(onSwipe: () => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const locked = useRef(false);
  const swallowClick = useRef(false);
  const distance = useRef(0);
  const [offset, setOffset] = useState(0);

  const reset = () => {
    start.current = null;
    locked.current = false;
    distance.current = 0;
    setOffset(0);
  };

  const handlers = {
    onPointerDown: (event: PointerEvent) => {
      if (event.pointerType === 'mouse') return;
      start.current = { x: event.clientX, y: event.clientY };
      swallowClick.current = false;
    },
    onPointerMove: (event: PointerEvent) => {
      if (!start.current) return;
      const dx = event.clientX - start.current.x;
      const dy = event.clientY - start.current.y;
      if (!locked.current) {
        if (Math.abs(dx) < LOCK_PX && Math.abs(dy) < LOCK_PX) return;
        if (Math.abs(dy) > Math.abs(dx) || dx < 0) return reset();
        locked.current = true;
        swallowClick.current = true;
        (event.currentTarget as Element).setPointerCapture?.(event.pointerId);
      }
      distance.current = Math.max(0, dx);
      setOffset(distance.current);
    },
    onPointerUp: () => {
      if (locked.current && distance.current >= SWIPE_DISTANCE_PX) onSwipe();
      reset();
    },
    onPointerCancel: reset,
    onClickCapture: (event: MouseEvent) => {
      if (!swallowClick.current) return;
      swallowClick.current = false;
      event.preventDefault();
      event.stopPropagation();
    },
  };

  return { offset, armed: offset >= SWIPE_DISTANCE_PX, handlers };
}
