/*
 * Is the page being scrolled right now? Home's cards hold their current frame while it is true and carry on from the same frame
 * a moment after it turns false (see LiveCanvas, `pauseOnScroll`). One passive listener for the whole app, set up the first time a
 * card asks. "Scrolling" ends REST_MS after the last scroll event, which also covers a fling's momentum (it keeps sending events).
 */
const REST_MS = 150;
let active = false;
let lastAt = 0;
let timer = 0;
let installed = false;
const ends = new Set<() => void>();

export const isScrolling = () => active;

function check() {
  timer = 0;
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

/** Calls `fn` once each time scrolling stops. Returns the way to stop listening. */
export function onScrollEnd(fn: () => void) {
  if (!installed) {
    installed = true;
    // No capture: only the page's own scroll counts (an inner scroller such as the chip strip does not reach `window`).
    window.addEventListener('scroll', onScroll, { passive: true });
  }
  ends.add(fn);
  return () => void ends.delete(fn);
}

/** A swipe of something that does not scroll the page (the template page's slides) counts as moving too: call this on each of its scroll events. */
export const noteSwipe = () => onScroll();
