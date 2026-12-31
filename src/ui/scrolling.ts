/*
 * Is the page being scrolled right now? Home's cards hold their current frame while it is true and carry on from the same frame
 * a moment after it turns false (see LiveCanvas, `pauseOnScroll`). Passive listeners for the whole app, set up the first time a
 * card asks. "Scrolling" ends REST_MS after the last scroll event, which also covers a fling's momentum (it keeps sending events).
 * A finger on the screen counts too, from the moment it lands: the scroll it starts must not find a card half painted.
 *
 * Whether a finger is down is never counted here: each lift says which touches are still on the screen, so fingers lifted one by one
 * cannot leave it stuck. When the app is left (hidden, another window, the page put away) no lift may ever be heard, so that ends the
 * touch too. There is no time limit: a finger that rests on the screen sends nothing, and nothing must be painted under it.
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

/** No finger is left on the screen. */
function released() {
  if (!touching) return;
  touching = false;
  lastAt = performance.now();
  if (!timer) timer = window.setTimeout(check, REST_MS);
}

const onLift = (e: Event) => {
  if (!(e as TouchEvent).touches.length) released();
};
const LIFTS = ['touchend', 'touchcancel'] as const;

function onTouch(e: TouchEvent) {
  touching = true;
  active = true;
  // Heard on the target itself too: the events of a node taken out of the page never reach `window`. Adding the same function again
  // does nothing, and it stays on the node: another finger may still be on it.
  for (const type of LIFTS) e.target!.addEventListener(type, onLift, { passive: true });
}

/** Calls `fn` once each time scrolling stops. Returns the way to stop listening. */
export function onScrollEnd(fn: () => void) {
  if (!installed) {
    installed = true;
    // No capture: only the page's own scroll counts (an inner scroller such as the chip strip does not reach `window`).
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('touchstart', onTouch, { passive: true, capture: true });
    for (const type of LIFTS) window.addEventListener(type, onLift, { passive: true, capture: true });
    // No capture on blur: only the window losing focus counts, not a field inside the page.
    window.addEventListener('blur', released);
    window.addEventListener('pagehide', released);
    document.addEventListener('visibilitychange', released);
  }
  ends.add(fn);
  return () => void ends.delete(fn);
}

/** A swipe of something that does not scroll the page (the template page's slides) counts as moving too: call this on each of its scroll events. */
export const noteSwipe = () => onScroll();
