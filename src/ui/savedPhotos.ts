/**
 * What the saved files are made from, decided in one place: the Save sheet and the preview both ask here, so the preview shows
 * the slides that will be saved. Which slides exist is `savedDraft` (seqEdit.ts); what stands in an empty spot is here.
 */
import { isLightInput } from '../engine/render';
import { nearestFilled, neutralImg } from '../engine/neutral';
import { groundAt, slidesOf } from '../engine/seq';
import type { Img } from '../engine/types';
import { withCrop } from '../engine/crop';
import { savedDraft } from './seqEdit';
import { visibleSlots, type Draft } from './Editor';

/**
 * One picture for every spot of `sv` (a `savedDraft`). `photos` holds the person's pictures, ready to draw, at their spots;
 * a spot without one is filled with a soft blur of the nearest photo the person added (see neutral.ts), never with a sample.
 */
export function fillEmptySpots(sv: Draft, photos: (Img | null | undefined)[]): Img[] {
  const back = sv.seq ? groundAt(sv.tpl, sv.seq) : -1;
  // The photo behind the whole post is never repeated into an empty spot.
  const filled = Array.from({ length: visibleSlots(sv) }, (_, i) => i !== back && !!sv.raw[i]);
  const light = isLightInput({ template: sv.tpl, photos: [], text: sv.text, accent: sv.accent, watermark: false, grid: sv.grid, type: sv.type, seq: sv.seq });
  return filled.map((_, k) => photos[k] ?? neutralImg(photos[nearestFilled(k, filled)] ?? null, light, sv.accent));
}

/**
 * The draft and pictures the preview draws: what would be saved now. `seen[i]` is the preview's picture of `d.raw[i]`
 * (small, filtered). Null while there is no photo to save: the preview then stays as the editor shows the post.
 */
export function savedView(d: Draft, seen: Img[]): { d: Draft; photos: Img[] } | null {
  if (!d.raw.some(Boolean)) return null;
  const sv = savedDraft(d);
  const photos = sv.raw.map((r, k) => {
    if (!r) return null;
    // A photo repeated by `savedDraft` is the same picture at another spot.
    const c = withCrop(seen[d.raw.indexOf(r)], sv.crop?.[k]);
    return c.cut === r.cut && c.covers === r.covers ? c : { ...c, cut: r.cut, covers: r.covers };
  });
  return { d: sv, photos: fillEmptySpots(sv, photos) };
}

/** The page of `to` that shows what page `at` of `from` shows (the preview has no page for a slide that is not saved: the one before it). */
export function samePage(from: Draft, to: Draft, at: number): number {
  if (from === to || !from.seq || !to.seq) return at;
  const a = slidesOf(from.tpl, from.seq, from.text);
  const b = slidesOf(to.tpl, to.seq, to.text);
  const same = (x: (typeof a)[number][number], y: (typeof a)[number][number]) => (x.kind === 'body' ? x.id === y.id : x.slide === y.slide);
  for (let i = Math.min(at, a.length - 1); i >= 0; i--) {
    const j = b.findIndex((page) => page.some((y) => a[i].some((x) => same(x, y))));
    if (j >= 0) return j;
  }
  return 0;
}
