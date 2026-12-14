import { ensure, ladder, ladderSide, ready, setWantedListener, wanted } from './resize';
import { renderFrame, STILL_TIME, type RenderInput } from './render';
import { designSize, isCarousel, SLIDE_H, SLIDE_W, pagesOf, type Img } from './types';
import { layoutOf } from './layout';

/*
 * Makes the shrunk copies of photos (resize.ts `fitted`) ahead of time, a small piece at a time while the page is idle, so a frame of
 * the live preview never has to. Two things feed it: sizes a frame asked for and found missing, and `planLadder`, a dry run of the
 * template's whole animation that finds the sizes it will ask for before it does.
 */

type Idle = (fn: () => void) => void;
const idle: Idle = (fn) => {
  const w = window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number };
  if (w.requestIdleCallback) w.requestIdleCallback(fn, { timeout: 400 });
  else setTimeout(fn, 30);
};

let draining = false;
function drain() {
  draining = false;
  // One copy per turn: a copy is the only piece of work that can be long.
  for (const [img, sides] of wanted) {
    for (const side of sides) {
      sides.delete(side);
      if (sides.size === 0) wanted.delete(img);
      if (ready(img, side) || closed(img)) {
        schedule();
        return;
      }
      try {
        ensure(img, side);
      } catch {
        // The picture was released while it waited.
      }
      schedule();
      return;
    }
    wanted.delete(img);
  }
}
const closed = (img: Img) => img.el instanceof ImageBitmap && img.el.width === 0;
function schedule() {
  if (draining || wanted.size === 0) return;
  draining = true;
  idle(drain);
}

/** Starts making copies for sizes a live frame asked for (called once by the live preview). */
export function startLadder() {
  setWantedListener(schedule);
}

let planId = 0;
const DRY = 160;

/**
 * Dry-runs the template over its whole animation on a small canvas and queues every copy size it will want on a canvas that is
 * `liveW` pixels wide. Runs in slices, so the page never waits; a newer plan replaces an older one.
 */
export async function planLadder(input: RenderInput, liveW: number) {
  const id = ++planId;
  const t = input.template;
  const layout = layoutOf(t, input.grid?.layout);
  const carousel = isCarousel(t);
  const cv = document.createElement('canvas');
  const pages = carousel ? pagesOf(t, layout) : 1;
  const frame = { ...input, watermark: false, strip: undefined, guides: false, marks: undefined };
  // Each step is one drawing: a moment of the animation, or one slide of a carousel.
  const steps: { t: number; view?: { x: number; w: number } }[] = [];
  if (carousel) for (let p = 0; p < pages; p++) steps.push({ t: STILL_TIME, view: { x: p * SLIDE_W, w: SLIDE_W } });
  else {
    const n = 16;
    for (let i = 0; i <= n; i++) steps.push({ t: (t.duration * i) / n });
    steps.push({ t: STILL_TIME });
  }
  const seen = new Map<Img, number>();
  const d = carousel ? { w: SLIDE_W, h: SLIDE_H } : designSize(t, layout);
  cv.width = DRY;
  cv.height = Math.round((DRY * d.h) / d.w);
  for (let i = 0; i < steps.length; i += 4) {
    if (id !== planId) return;
    ladder.rec = seen;
    try {
      for (const s of steps.slice(i, i + 4)) {
        renderFrame(cv, frame, s.t, s.view);
      }
    } finally {
      ladder.rec = null;
    }
    await new Promise<void>((r) => idle(r));
  }
  if (id !== planId) return;
  const k = liveW / cv.width;
  for (const [img, need] of seen) {
    const long = Math.max(img.w, img.h);
    const want = need * k;
    if (!(want > 0) || long <= want * 1.5) continue;
    const side = ladderSide(want);
    if (side * 1.5 >= long || ready(img, side)) continue;
    let set = wanted.get(img);
    if (!set) wanted.set(img, (set = new Set()));
    set.add(side);
  }
  schedule();
}
