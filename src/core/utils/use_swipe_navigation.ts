import { useRef, useState, type TouchEvent } from 'react';

// Helper reutilizable para navegar con gesto táctil horizontal y animación direccional
export function useSwipeNavigation(onPrev: () => void, onNext: () => void) {
  const startRef = useRef<{ x: number; y: number } | null>(null);
  const [swipeDir, setSwipeDir] = useState<'prev' | 'next' | null>(null);

  const onTouchStart = (e: TouchEvent) => {
    if ((e.target as HTMLElement | null)?.closest('.lesson-table-wrap')) { startRef.current = null; return; }
    const t = e.touches[0];
    if (t) startRef.current = { x: t.clientX, y: t.clientY };
  };

  const onTouchEnd = (e: TouchEvent) => {
    const start = startRef.current;
    const t = e.changedTouches[0];
    startRef.current = null;
    if (!start || !t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    if (dx < 0) { setSwipeDir('next'); onNext(); }
    else { setSwipeDir('prev'); onPrev(); }
  };

  const animClass = swipeDir ? `swipe-anim-${swipeDir}` : '';
  return { onTouchStart, onTouchEnd, animClass };
}
