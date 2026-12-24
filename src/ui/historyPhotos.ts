/*
 * The decoded photos behind undo. Only the last few steps keep theirs; an older step keeps the file and the facts about it, and is
 * decoded again when undo or redo gets near it. Only pictures made from a picked file are ever let go (photo.ts `picked`).
 */
import { original, picked, resize } from '../engine/photo';
import { forget } from '../engine/resize';
import type { Img } from '../engine/types';
import type { Draft } from './Editor';

/** Steps on each side of the current one whose photos stay decoded. */
export const DECODED_STEPS = 3;

/** Stands where a let-go picture was. Never drawn: a step gets its pictures back before it is shown. */
let none: HTMLCanvasElement | undefined;
const gone = (im: Img) => !!none && im.el === none;

export const imgsOf = (d: Draft): Img[] => [...d.raw, ...(d.spare ?? []).map((s) => s.img)].filter((im): im is Img => !!im);

export function swap(d: Draft, to: Map<Img, Img>): Draft {
  if (!imgsOf(d).some((im) => to.has(im))) return d;
  const one = (im: Img) => to.get(im) ?? im;
  return { ...d, raw: d.raw.map((im) => im && one(im)), ...(d.spare ? { spare: d.spare.map((s) => ({ ...s, img: one(s.img) })) } : {}) };
}

export const release = (im: Img) => {
  forget(im);
  if (im.el instanceof HTMLCanvasElement) im.el.width = 0;
  else if (im.el instanceof ImageBitmap) im.el.close();
};

/**
 * Lets go of every picture in `held` that no draft in `keep` shows, and returns what takes its place in the older steps.
 * `held` remembers each picture ever seen in the history, so one dropped from it (past the step limit, or a redo list cleared) is freed too.
 */
export function letGo(held: Set<Img>, all: Draft[], keep: Draft[]): Map<Img, Img> {
  for (const d of all) for (const im of imgsOf(d)) if (im.src && picked.has(im.el)) held.add(im);
  // By picture, not by object: copies of one photo (a changed cut, a newer face check) share it.
  const live = new Set(keep.flatMap(imgsOf).map((im) => im.el));
  const out = new Map<Img, Img>();
  const free = new Map<CanvasImageSource, Img>();
  for (const im of held) {
    if (live.has(im.el)) continue;
    out.set(im, { ...im, el: (none ??= document.createElement('canvas')) });
    free.set(im.el, im);
    held.delete(im);
  }
  free.forEach(release);
  return out;
}

/**
 * The pictures a step needs before it can be shown: null when it has them all. A photo still decoded in `live` is shared, not read again.
 * `made` are the ones decoded now, to be freed if the step is not used after all.
 */
export function bringBack(d: Draft, live: Draft): Promise<{ to: Map<Img, Img>; made: Img[] }> | null {
  const need = [...new Set(imgsOf(d).filter(gone))];
  if (!need.length) return null;
  const made: Img[] = [];
  const to = new Map<Img, Img>();
  return (async () => {
    // One at a time: each is opened at full size first.
    try {
      for (const im of need) {
        const same = imgsOf(live).find((x) => x.src === im.src && x.w === im.w && x.h === im.h && !gone(x));
        if (same) {
          to.set(im, { ...im, el: same.el });
          continue;
        }
        const full = await original(im.src!);
        // The same halving steps as the first time (loadFile), so the same pixels.
        const out = resize(full.el, full.w, full.h, Math.max(im.w, im.h));
        if (out.el !== full.el && full.el instanceof ImageBitmap) full.el.close();
        picked.add(out.el);
        const back = { ...im, el: out.el };
        made.push(back);
        to.set(im, back);
      }
    } catch (e) {
      made.forEach(release);
      throw e;
    }
    return { to, made };
  })();
}
