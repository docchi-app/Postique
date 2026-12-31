/*
 * Cards that show their ready-made picture start painting here: one at a time, at most one per frame with a free frame
 * between, and only while nothing moves (no scroll, no finger on the screen, no opening or entrance, no cover gliding).
 * All that wait are painted first, unseen, and then shown, so no card that has started to play stands still for the next
 * one's paint. Under the opening the first of them are painted ahead, where nobody can see the page stand still.
 */
import { arriving } from '../brand/arrive';
import { afterOpening, unseenFor } from '../brand/opening';
import { isScrolling, onScrollEnd } from './scrolling';

/** `paint` draws the first frame without showing it (true: it spent the time on that now); `take` shows the card. */
type Waiting = { el: HTMLElement; paint: () => boolean; take: () => void };
/** No paint is begun under the opening with less cover left than this. One that runs a little over still hides behind the rise, but none may be near its end. */
const PAINT_MS = 100;
const queue = new Set<Waiting>();
let running = false;
let installed = false;
let opened = false;
/** The next frame stays free. */
let rest = false;

function run() {
  if (running || !queue.size || !opened || isScrolling()) return;
  running = true;
  requestAnimationFrame(step);
}

/** Still rising with Home's entrance. */
const entering = (el: HTMLElement) => !!el.closest('.card')?.getAnimations().some((a) => a.playState !== 'finished');

function step() {
  running = false;
  // A scroll or a finger: run() is called again when it is over.
  if (!queue.size || isScrolling()) return;
  if (!rest) {
    for (const w of queue) {
      if (arriving()) break;
      if (entering(w.el)) continue;
      // Someone is still to be painted: that comes before anyone is shown.
      if ([...queue].some((o) => !entering(o.el) && o.paint())) {
        rest = true;
        break;
      }
      queue.delete(w);
      w.take();
      rest = true;
      break;
    }
    // Nothing could start yet (an entrance or a cover): look again a moment later, not every frame.
    if (!rest) {
      running = true;
      setTimeout(() => requestAnimationFrame(step), 80);
      return;
    }
  } else rest = false;
  if (queue.size) run();
}

/** While the opening is up: one hidden paint at a time, as long as Home stays covered. */
function behind() {
  if (opened) return;
  if (unseenFor() > PAINT_MS && !isScrolling()) for (const w of queue) if (w.paint()) break;
  setTimeout(behind, 32);
}

/** Puts a card in line. Returns the way to take it out again. */
export function queueTakeover(el: HTMLElement, paint: () => boolean, take: () => void) {
  if (!installed) {
    installed = true;
    onScrollEnd(run);
    afterOpening(() => {
      opened = true;
      run();
    });
    if (!opened) setTimeout(behind, 32);
  }
  const w = { el, paint, take };
  queue.add(w);
  run();
  return () => void queue.delete(w);
}
