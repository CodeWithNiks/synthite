import { useEffect } from 'react';

const SCROLLABLE = /(auto|scroll)/;
const LINE_HEIGHT_PX = 40;
const DRAG_THRESHOLD_PX = 4;
// Things a press should stay with instead of starting a pan.
const NO_PAN_TARGETS = 'input,textarea,select,button,a,label,[draggable="true"],[contenteditable="true"],[role="button"],[data-no-pan]';

const canScrollY = (el, cs, dy) => {
  if (!SCROLLABLE.test(cs.overflowY) || el.scrollHeight <= el.clientHeight + 1) return false;
  return dy < 0 ? el.scrollTop > 0 : el.scrollTop + el.clientHeight < el.scrollHeight - 1;
};

const canScrollX = (el, cs, dx) => {
  if (!SCROLLABLE.test(cs.overflowX) || el.scrollWidth <= el.clientWidth + 1) return false;
  return dx < 0 ? el.scrollLeft > 0 : el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
};

const isHorizontallyScrollable = (el) => SCROLLABLE.test(getComputedStyle(el).overflowX) && el.scrollWidth > el.clientWidth + 1;

// Horizontal scrolling for mouse users. Wide tables can be wider than the screen,
// and a plain wheel only goes up/down, so there was no way to move sideways. Three ways now:
//   1. Wheel over a wide area that can't scroll vertically scrolls it sideways (falls through to
//      normal page scrolling once it hits the left/right end).
//   2. Shift + wheel always scrolls the wide area sideways — including areas that also scroll
//      vertically, like tall scroll areas, where a plain wheel has to stay vertical.
//   3. Click-and-drag anywhere on a horizontally scrolling area (tables) pans it
//      (grab cursor) — presses on buttons, links, inputs and draggable cards are left alone.
// Trackpad swipes / real horizontal wheels and Ctrl+wheel are left alone.
export const useWheelHorizontalScroll = () => {
  useEffect(() => {
    const onWheel = (e) => {
      if (e.defaultPrevented || e.ctrlKey || e.deltaY === 0) return;
      if (!e.shiftKey && Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;

      const dy = e.deltaMode === 1 ? e.deltaY * LINE_HEIGHT_PX : e.deltaY;
      let el = e.target instanceof Element ? e.target : null;

      while (el && el !== document.body && el !== document.documentElement) {
        const cs = getComputedStyle(el);
        // Plain wheel: anything that can still scroll vertically keeps it. Shift: skip straight to sideways.
        if (!e.shiftKey && canScrollY(el, cs, dy)) return;
        if (canScrollX(el, cs, dy)) {
          el.scrollLeft += dy;
          e.preventDefault();
          return;
        }
        el = el.parentElement;
      }
    };

    let pan = null;
    let suppressClick = false;

    const onMouseDown = (e) => {
      if (e.button !== 0 || !(e.target instanceof Element) || e.target.closest(NO_PAN_TARGETS)) return;
      let el = e.target;
      while (el && el !== document.body && el !== document.documentElement) {
        if (isHorizontallyScrollable(el)) break;
        el = el.parentElement;
      }
      if (!el || el === document.body || el === document.documentElement) return;
      // A press on the area's own native scrollbar is the scrollbar's job, not a pan.
      if (el === e.target && (e.offsetX > el.clientWidth || e.offsetY > el.clientHeight)) return;
      pan = { el, x: e.clientX, y: e.clientY, left: el.scrollLeft, top: el.scrollTop, moved: false };
    };

    const onMouseMove = (e) => {
      if (!pan) return;
      const dx = e.clientX - pan.x;
      const dy = e.clientY - pan.y;
      if (!pan.moved) {
        if (Math.abs(dx) < DRAG_THRESHOLD_PX && Math.abs(dy) < DRAG_THRESHOLD_PX) return;
        pan.moved = true;
        document.body.style.userSelect = 'none';
        document.body.style.cursor = 'grabbing';
      }
      pan.el.scrollLeft = pan.left - dx;
      if (pan.el.scrollHeight > pan.el.clientHeight + 1) pan.el.scrollTop = pan.top - dy;
    };

    const endPan = () => {
      if (!pan) return;
      if (pan.moved) {
        suppressClick = true;
        document.body.style.userSelect = '';
        document.body.style.cursor = '';
        // The release often lands on a clickable child — swallow that one click.
        setTimeout(() => { suppressClick = false; }, 0);
      }
      pan = null;
    };

    const onClickCapture = (e) => {
      if (suppressClick) { e.stopPropagation(); e.preventDefault(); }
    };

    document.addEventListener('wheel', onWheel, { passive: false });
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', endPan);
    document.addEventListener('click', onClickCapture, true);
    return () => {
      document.removeEventListener('wheel', onWheel);
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', endPan);
      document.removeEventListener('click', onClickCapture, true);
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
    };
  }, []);
};

export default useWheelHorizontalScroll;
