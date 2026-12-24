/* Where the known faces are on one slide of handled paper (`join.creased`), so that no crease runs over one. */
import { cropFor } from '../crop';
import { SLIDE_W, type Img, type PhotoInfo, type SlideArgs } from '../types';
import { frameOf, nearOf } from './clear';
import type { Smooth } from './crease';
import { placeOnce, type Near } from './place';
import { pullBack, type Neighbour } from './pull';
import type { FreePart, PhotoPart } from './types';

/** Half the height of a head round a sample's hand-set point, as a share of the photo's short side: samples have no face boxes. */
const HEAD = 0.17;

/** The faces in photo `p`, on the strip. `x`: where its slide starts. */
function heads(p: PhotoPart, img: Img | undefined, near: Near, x: number): Smooth[] {
  if (!img || img.ph || p.blur) return [];
  const info = img.info;
  const g = frameOf(p, info ? img : { ...img, info: { ow: img.w, oh: img.h } as PhotoInfo }, x);
  const own = img.pan ? Math.max(img.pan.z, Math.min(1, 1 / near.zoom)) : 1;
  const c = cropFor(img, g.dw * own, g.dh * own, g.w, g.h, p.fy ?? 0.4, 0.5, p.top0);
  const base = { dx: (g.w - g.dw * own) * c.fx, dy: (g.h - g.dh * own) * c.fy };
  const boxes = [...(info?.faces ?? []), ...(info?.maybe ?? [])];
  const { dx, dy, z } = info && !img.pan && boxes.length ? placeOnce(info.faces, g, near, base, !img.bias || img.bias === 'auto', info.maybe).place : { ...base, z: own };
  const f = !info && img.sample?.focus;
  const r = HEAD * Math.min(img.w, img.h);
  const all = f ? [{ x: f.x - r / img.w, y: f.y - r / img.h, w: (2 * r) / img.w, h: (2 * r) / img.h }] : boxes;
  return all.map((b) => {
    const [u, v] = [(b.x + b.w / 2) * g.dw * z + dx, (b.y + b.h / 2) * g.dh * z + dy];
    return { x: g.a * u + g.c * v + g.e, y: g.b * u + g.d * v + g.f, r: (Math.max(b.w * g.dw, b.h * g.dh) * z) / 2 };
  });
}

type Side = { at: Neighbour; photos: (Img | undefined)[] };
/** Those on slide `a.i`, also from a neighbour's photo that runs across the fold. Places are measured from the slide's own left edge. */
export function facesHere(a: SlideArgs, parts: FreePart[], shown: (Img | undefined)[], near: (i: number) => Near, self: Neighbour, prev?: Side, next?: Side): Smooth[] {
  const of = (list: FreePart[], photos: (Img | undefined)[], nearAt: (i: number) => Near, i: number) => {
    let k = -1;
    return list.flatMap((p, at) => (p.kind === 'photo' ? heads(p, photos[++k], nearAt(at), i * SLIDE_W) : []));
  };
  const beside = (s: Side | undefined, by: -1 | 1) => {
    if (!s) return [];
    const list = pullBack(s.at.at, s.at.parts, by > 0 ? self : undefined, by < 0 ? self : undefined);
    const at = { i: a.i + by, n: a.n };
    return of(list, s.photos, nearOf(at, list, by > 0 ? self : undefined, by < 0 ? self : undefined, [], s.at), at.i);
  };
  return [...of(parts, shown, near, a.i), ...beside(prev, -1), ...beside(next, 1)]
    .map((f) => ({ ...f, x: f.x - a.i * SLIDE_W }))
    .filter((f) => f.x > -f.r * 2 && f.x < SLIDE_W + f.r * 2);
}
