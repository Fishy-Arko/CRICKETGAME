import { useEffect, useRef, useState } from 'react';

/**
 * Center-origin swipe gesture detector for mobile navigation:
 * - Swipe from CENTER -> LEFT  => onSwipeLeft()  (Go Back)
 * - Swipe from CENTER -> RIGHT => onSwipeRight() (Go to Main Menu)
 *
 * Ignores touches inside form inputs/sliders and vertical scrolling gestures.
 */
export function useSwipeNavigation({ enabled = true, onSwipeLeft, onSwipeRight }) {
  const startRef = useRef(null);
  const [hint, setHint] = useState(null); // null | { dir: 'left' | 'right', progress: 0..1 }

  useEffect(() => {
    if (!enabled) {
      setHint(null);
      return;
    }

    const onTouchStart = (e) => {
      if (e.touches.length !== 1) return;
      const target = e.target;
      if (
        target?.closest?.('input, textarea, select, [data-no-swipe="true"]')
      ) {
        startRef.current = null;
        return;
      }

      const touch = e.touches[0];
      const w = window.innerWidth || 375;
      // Only arm gesture when touch begins in the horizontal center band (22%–78% of screen width)
      const inCenter = touch.clientX >= w * 0.22 && touch.clientX <= w * 0.78;
      if (!inCenter) {
        startRef.current = null;
        return;
      }

      startRef.current = { x: touch.clientX, y: touch.clientY, locked: false };
    };

    const onTouchMove = (e) => {
      const s = startRef.current;
      if (!s || e.touches.length !== 1) return;
      const touch = e.touches[0];
      const dx = touch.clientX - s.x;
      const dy = touch.clientY - s.y;

      // Cancel if user is scrolling vertically
      if (Math.abs(dy) > Math.abs(dx) * 0.9 && Math.abs(dy) > 18) {
        startRef.current = null;
        setHint(null);
        return;
      }

      if (Math.abs(dx) > 26 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        const progress = Math.min(1, Math.abs(dx) / 85);
        setHint({ dir: dx < 0 ? 'left' : 'right', progress });
      }
    };

    const onTouchEnd = (e) => {
      const s = startRef.current;
      startRef.current = null;
      setHint(null);
      if (!s || e.changedTouches.length !== 1) return;

      const touch = e.changedTouches[0];
      const dx = touch.clientX - s.x;
      const dy = touch.clientY - s.y;

      if (Math.abs(dx) >= 75 && Math.abs(dx) > Math.abs(dy) * 1.45) {
        if (dx < 0) onSwipeLeft?.();
        else onSwipeRight?.();
      }
    };

    const onTouchCancel = () => {
      startRef.current = null;
      setHint(null);
    };

    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchCancel, { passive: true });

    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchCancel);
    };
  }, [enabled, onSwipeLeft, onSwipeRight]);

  return hint;
}
