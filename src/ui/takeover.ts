/*
 * Cards that show their ready-made picture start painting here: one at a time, at most one per frame with a free frame
 * between, and only while nothing moves (no scroll, no finger on the screen, no opening or entrance, no cover gliding).
 */
import { arriving } from '../brand/arrive';
import { afterOpening } from '../brand/opening';
import { isScrolling, onScrollEnd } from './scrolling';

type Waiting = { el: HTMLElement; take: () => void };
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

/** Puts a card in line. Returns the way to take it out again. */
export function queueTakeover(el: HTMLElement, take: () => void) {
  if (!installed) {
    installed = true;
    onScrollEnd(run);
    afterOpening(() => {
      opened = true;
      run();
    });
  }
  const w = { el, take };
  queue.add(w);
  run();
  return () => void queue.delete(w);
}
