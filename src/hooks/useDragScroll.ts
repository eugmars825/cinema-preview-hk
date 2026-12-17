import { useCallback, useEffect, useRef, useState } from 'react';
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react';

/**
 * Enables mouse/pen click-and-drag horizontal scrolling on overflow-x containers
 * while preserving clicks on child cards/buttons until pointer movement exceeds 6px.
 */
export function useDragScroll<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const dragStateRef = useRef({
    active: false,
    moved: false,
    startX: 0,
    startScrollLeft: 0,
    capturedPointerId: null as number | null,
  });
  const suppressClickRef = useRef(false);

  const updateScrollBounds = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    updateScrollBounds();
    const ro = new ResizeObserver(updateScrollBounds);
    ro.observe(el);
    el.addEventListener('scroll', updateScrollBounds, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener('scroll', updateScrollBounds);
    };
  }, [updateScrollBounds]);

  const onPointerDown = useCallback((e: ReactPointerEvent<T>) => {
    if (e.pointerType === 'touch' || e.button !== 0) return;
    const el = ref.current;
    if (!el) return;
    dragStateRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startScrollLeft: el.scrollLeft,
      capturedPointerId: null,
    };
    suppressClickRef.current = false;
  }, []);

  const onPointerMove = useCallback((e: ReactPointerEvent<T>) => {
    const state = dragStateRef.current;
    const el = ref.current;
    if (!state.active || !el) return;
    const dx = e.clientX - state.startX;
    if (!state.moved && Math.abs(dx) > 6) {
      state.moved = true;
      suppressClickRef.current = true;
      setIsDragging(true);
      try {
        el.setPointerCapture(e.pointerId);
        state.capturedPointerId = e.pointerId;
      } catch {
        // Ignore if pointer capture is rejected
      }
    }
    if (state.moved) {
      el.scrollLeft = state.startScrollLeft - dx;
    }
  }, []);

  const endDrag = useCallback(() => {
    const state = dragStateRef.current;
    if (!state.active) return;
    const el = ref.current;
    if (el && state.capturedPointerId !== null) {
      try {
        if (el.hasPointerCapture(state.capturedPointerId)) {
          el.releasePointerCapture(state.capturedPointerId);
        }
      } catch {
        // Ignore capture release error
      }
    }
    const hadMoved = state.moved;
    state.active = false;
    state.moved = false;
    state.capturedPointerId = null;
    setIsDragging(false);
    if (hadMoved) {
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 60);
    }
  }, []);

  const onClickCapture = useCallback((e: ReactMouseEvent<T>) => {
    if (suppressClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
      suppressClickRef.current = false;
    }
  }, []);

  const scrollByAmount = useCallback((deltaPx: number) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: deltaPx, behavior: 'smooth' });
  }, []);

  return {
    ref,
    isDragging,
    canScrollLeft,
    canScrollRight,
    scrollByAmount,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: endDrag,
      onPointerCancel: endDrag,
      onClickCapture,
    },
  };
}
