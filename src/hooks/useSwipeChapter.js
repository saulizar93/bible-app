import { useEffect, useRef } from "react";

/* Swipe across the reading panes to change chapter (touch screens).
 * Finger moving right-to-left = next chapter, left-to-right = previous, like
 * turning a page (NEXT_ON_RIGHT = false; set it to true to reverse it).
 * Only a quick, clearly horizontal one-finger swipe counts, so vertical scrolling,
 * text selection and pinch-zoom are left alone. Ignored when the swipe starts:
 *  - near the left/right screen edge (iOS/Android use those for "back"),
 *  - inside a side panel, a form field, the pane divider or the selection bar,
 *  - inside something that scrolls sideways itself (wide tables, the interlinear). */
const NEXT_ON_RIGHT = false;
const MIN_DX = 70; // px of horizontal travel
const MAX_MS = 700; // a slow drag is not a swipe
const EDGE = 24; // px from the screen edge
const SKIP =
  ".strongs-panel, .modal, .divider, .selection-bar, input, textarea, select, button, [contenteditable]";

function scrollsSideways(el, stop) {
  for (let n = el; n && n !== stop; n = n.parentElement) {
    if (n.scrollWidth > n.clientWidth + 2) {
      const ox = getComputedStyle(n).overflowX;
      if (ox === "auto" || ox === "scroll") return true;
    }
  }
  return false;
}

export default function useSwipeChapter(ref, onStep) {
  const stepRef = useRef(onStep);
  useEffect(() => {
    stepRef.current = onStep;
  }, [onStep]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let start = null;

    const onStart = (e) => {
      start = null;
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      if (t.clientX < EDGE || t.clientX > window.innerWidth - EDGE) return;
      if (e.target.closest?.(SKIP) || scrollsSideways(e.target, el)) return;
      if (window.visualViewport && window.visualViewport.scale > 1.05) return; // zoomed in: let the user pan
      start = { x: t.clientX, y: t.clientY, time: Date.now() };
    };
    const onMove = (e) => {
      if (start && e.touches.length > 1) start = null; // became a pinch
    };
    const onEnd = (e) => {
      if (!start) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - start.x;
      const dy = t.clientY - start.y;
      const quick = Date.now() - start.time < MAX_MS;
      start = null;
      if (!quick || Math.abs(dx) < MIN_DX || Math.abs(dx) < 2 * Math.abs(dy))
        return;
      if (String(window.getSelection?.() || "").trim()) return; // the user was selecting text
      const right = dx > 0;
      stepRef.current?.(right === NEXT_ON_RIGHT ? 1 : -1);
    };
    const cancel = () => {
      start = null;
    };

    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchmove", onMove, { passive: true });
    el.addEventListener("touchend", onEnd, { passive: true });
    el.addEventListener("touchcancel", cancel, { passive: true });
    return () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onEnd);
      el.removeEventListener("touchcancel", cancel);
    };
  }, [ref]);
}
