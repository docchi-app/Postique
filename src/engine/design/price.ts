/* What is wrong with the faces of one slide, each photo cropped the way the app crops it there. Nothing in the live app calls this yet. */
import { cropFor } from '../crop';
import { slideList } from '../seq';
import { inShape } from '../shapes';
import { SLIDE_W, type Face, type Img, type SeqSlide, type Template } from '../types';
import { frameOf } from './clear';
import { slideNow } from './compile';
import { isWhite } from './parts';
import { placeOnce, within } from './place';
import { roomOf, type Area } from './pull';

/** A face on the strip, as far as its print shows it. `cut`: a tenth or more lies outside the print. `hid`: or under another print, or past the shape or the post. */
export type Seen = Area & { slot: number; cut: boolean; hid: boolean; gone: boolean; /** Of a box the finder is sure of. */ sure: boolean };
export type Priced = { faces: Seen[]; words: Area[] };

/** Points across a face, to see how much of it is covered. */
const AT = [0.1, 0.3, 0.5, 0.7, 0.9];

/** The faces a photo is judged by, unsure ones too: the finder often sees a small face in a group only as those. */
export const facesOf = (img?: Img): Face[] => [...(img?.info?.faces ?? []), ...(img?.info?.maybe ?? [])];

/** `quick`: the prints where the designer put them, not moved to keep faces off a join: much faster, for choosing what to look at. */
export function priceSlide(tpl: Template, seq: SeqSlide[], photos: Img[], i: number, quick = false): Priced {
  const out: Priced = { faces: [], words: [] };
  // No ease, for the crop or for a print that moves off a join: this asks where things end up, whatever a live preview is doing, and must not disturb it.
  // One copy for each photo, not each spot: a photo shown again is known by its `info` (repeats, seq.ts).
  const still = new Map(photos.flatMap((p) => (p?.info ? [[p.info, { ...p.info, ease: undefined }] as const] : [])));
  photos = photos.map((p) => (p?.info ? { ...p, info: still.get(p.info) } : p));
  const now = slideNow(tpl, seq, quick ? [] : photos, i);
  if (!now) return out;
  const { slide, slots } = slideList(tpl, seq)[i];
  const x = i * SLIDE_W;
  let k = -1;
  now.parts.forEach((p, at) => {
    if (p.kind === 'word' && !p.under) {
      const q = roomOf(p);
      out.words.push({ ...q, x0: q.x0 + x, x1: q.x1 + x });
    }
    if (p.kind !== 'photo') return;
    const slot = slots[slide.spots![++k].photo];
    const img = photos[slot];
    const info = img?.info;
    const judged = facesOf(img);
    if (p.blur || (now.blur?.[k] && !isWhite(p)) || !info || !judged.length) return;
    const g = frameOf(p, img, x);
    const near = now.near(at);
    // The person's own zoom, as `cover()` (draw.ts) takes it: never so far out that a gap shows.
    const own = img.pan ? Math.max(img.pan.z, Math.min(1, 1 / near.zoom)) : 1;
    const c = cropFor(img, g.dw * own, g.dh * own, g.w, g.h, p.fy ?? 0.4, 0.5, p.top0);
    const base = { dx: (g.w - g.dw * own) * c.fx, dy: (g.h - g.dh * own) * c.fy };
    const auto = !img.bias || img.bias === 'auto';
    const { dx, dy, z } = !img.pan && (info.faces.length || info.maybe?.length) ? placeOnce(info.faces, g, near, base, auto, info.maybe).place : { ...base, z: own };
    // People far behind do not count. An unsure box, which may be no face, makes no sure one small.
    const tall = Math.max(0, ...info.faces.map((f) => f.h));
    const most = Math.max(...judged.map((f) => f.h));
    for (const [q, f] of judged.entries()) {
      if (f.h < (q < info.faces.length ? tall : most) * 0.5) continue;
      const [w, h] = [f.w * g.dw * z, f.h * g.dh * z];
      const [X, Y] = [f.x * g.dw * z + dx, f.y * g.dh * z + dy];
      const [l, t, r, b] = [Math.max(X, 0), Math.max(Y, 0), Math.min(X + w, g.w), Math.min(Y + h, g.h)];
      const seen = (Math.max(0, r - l) * Math.max(0, b - t)) / (w * h);
      const on = (u: number, v: number) => [g.a * u + g.c * v + g.e, g.b * u + g.d * v + g.f];
      let lost = 0;
      for (const u of AT)
        for (const v of AT) {
          const [px, py] = [X + u * w, Y + v * h];
          const [sx, sy] = on(px, py);
          if (px < 0 || py < 0 || px > g.w || py > g.h || (near.cut !== 'rect' && !inShape(near.cut, px / g.w, py / g.h)) || sx < 0 || sy < 0 || sx > near.wide || sy > near.tall || near.over.some((s) => within(s, sx, sy))) lost++;
        }
      const c4 = seen ? [on(l, t), on(r, t), on(l, b), on(r, b)] : [[0, 0]];
      const [xs, ys] = [c4.map((q) => q[0]), c4.map((q) => q[1])];
      out.faces.push({ slot, cut: seen < 0.9, hid: lost > 2, gone: !seen, sure: q < info.faces.length, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) });
    }
  });
  return out;
}
