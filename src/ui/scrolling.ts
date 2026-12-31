/*
 * Is the page being scrolled right now? Home's cards hold their current frame while it is true and carry on from the same frame
 * a moment after it turns false (see LiveCanvas, `pauseOnScroll`). Passive listeners for the whole app, set up the first time a
 * card asks. "Scrolling" ends REST_MS after the last scroll event, which also covers a fling's momentum (it keeps sending events).
 * A finger on the screen counts too, from the moment it lands: the scroll it starts must not find a card half painted.
 */
const REST_MS = 150;
let active = false;
let lastAt = 0;
let timer = 0;
let installed = false;
let touching = false;
const ends = new Set<() => void>();

export const isScrolling = () => active;

function check() {
  timer = 0;
  // The finger's lifting starts the clock again.
  if (touching) return;
  const left = REST_MS - (performance.now() - lastAt);
  if (left > 4) {
    timer = window.setTimeout(check, left);
    return;
  }
  active = false;
  for (const fn of [...ends]) fn();
}

function onScroll() {
  lastAt = performance.now();
  active = true;
  if (!timer) timer = window.setTimeout(check, REST_MS);
}

function onTouch(e: TouchEvent) {
  touching = true;
  active = true;
  // Heard on the target itself: the events of a node taken out of the page never reach `window`.
  const el = e.target as EventTarget;
  const up = (ev: Event) => {
    el.removeEventListener('touchend', up);
    el.removeEventListener('touchcancel', up);
    if ((ev as TouchEvent).touches.length) return;
    touching = false;
    lastAt = performance.now();
    if (!timer) timer = window.setTimeout(check, REST_MS);
  };
  el.addEventListener('touchend', up, { passive: true });
  el.addEventListener('touchcancel', up, { passive: true });
}

/** Calls `fn` once each time scrolling stops. Returns the way to stop listening. */
export function onScrollEnd(fn: () => void) {
  if (!installed) {
    installed = true;
    // No capture: only the page's own scroll counts (an inner scroller such as the chip strip does not reach `window`).
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('touchstart', onTouch, { passive: true, capture: true });
  }
  ends.add(fn);
  return () => void ends.delete(fn);
}

/** A swipe of something that does not scroll the page (the template page's slides) counts as moving too: call this on each of its scroll events. */
export const noteSwipe = () => onScroll();
