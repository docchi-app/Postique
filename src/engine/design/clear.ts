/*
 * What lies round each photo of a design (`nearOf`), and the last resort for a face that cannot be kept clear of a join by moving
 * the photo inside its print: `clearJoins` moves the print itself, as little as it can, with whatever lies on it.
 */
import { arrived } from '../crop';
import { SLIDE_H, SLIDE_W, type Img, type Pan, type SlideArgs } from '../types';
import { cutOf, passOf, pictureOf } from './parts';
import { placeOnce, type Frame, type Near, type Slab } from './place';
import { areaOf, meet, onTop, oneSet, pullBack, roomOf, shift, type Area, type Neighbour } from './pull';
import type { FreePart, PhotoPart } from './types';

const zOf = (p: FreePart) => ('z' in p && p.z) || 0;
/** Is `p` (number `i`) painted after `q` (number `j`) of the same slide? */
const after = (p: FreePart, i: number, q: FreePart, j: number) => passOf(p) - passOf(q) || zOf(p) - zOf(q) || i - j;
const slabOf = (a: { x: number; y: number; w: number; h: number; rot?: number }, dx: number): Slab => {
  const r = a.rot ?? 0;
  return { x: a.x + a.w / 2 + dx, y: a.y + a.h / 2, hw: a.w / 2, hh: a.h / 2, cos: Math.cos(r), sin: Math.sin(r) };
};
/** Photos and cards hide what is under them. Tape and lines are thin. */
const hides = (p: FreePart): p is FreePart & { x: number; y: number; w: number; h: number; rot?: number } => p.kind === 'photo' || p.kind === 'sheet';
const roomSlab = (p: FreePart, dx: number): Slab[] => {
  if (p.kind !== 'word') return [];
  const a = roomOf(p);
  return [slabOf({ x: a.x0, y: a.y0, w: a.x1 - a.x0, h: a.y1 - a.y0 }, dx)];
};

/** For photo part `i` of `parts`: what is painted over it, on this slide and the two beside it. `self`: this slide as designed. */
export function nearOf(a: Pick<SlideArgs, 'i' | 'n'>, parts: FreePart[], prev?: Neighbour, next?: Neighbour, moves: Move[] = [], self?: Neighbour): (i: number) => Near {
  if (self?.clear) {
    prev &&= { ...prev, parts: pullBack(prev.at, prev.parts, undefined, self) };
    next &&= { ...next, parts: pullBack(next.at, next.parts, self) };
  }
  const x = a.i * SLIDE_W;
  const beside = [...(prev ? [{ side: -1, parts: prev.parts }] : []), ...(next ? [{ side: 1, parts: next.parts }] : [])];
  // A word painted `under` the prints covers no face.
  const on = (list: FreePart[], dx: number) => list.flatMap((p) => (p.kind === 'word' && p.under ? [] : roomSlab(p, dx)));
  const words = [...on(parts, x), ...beside.flatMap((o) => on(o.parts, x + o.side * SLIDE_W))];
  return (i) => {
    const me = parts[i];
    const mine = parts.flatMap((p, j) => (hides(p) && after(p, j, me, i) > 0 ? [slabOf(p, x)] : []));
    // Slides are painted from left to right, layer by layer.
    const theirs = beside.flatMap((o) => o.parts.flatMap((p) => (hides(p) && (passOf(p) - passOf(me) || o.side) > 0 ? [slabOf(p, x + o.side * SLIDE_W)] : [])));
    return { cut: me.kind === 'photo' ? cutOf(me) : 'rect', over: [...mine, ...theirs], words, wide: a.n * SLIDE_W, tall: SLIDE_H, lift: 0, zoom: (me.kind === 'photo' && me.zoom) || 1, at: atOf(moves, i), ...(me.kind === 'photo' && me.slice ? { whole: true as const } : {}) };
  };
}

/** The photo's box on the strip. `x`: where its slide starts. */
export function frameOf(p: PhotoPart, img: Img, x: number): Frame {
  const { ow, oh } = img.info!;
  const [cos, sin] = [Math.cos(p.rot ?? 0), Math.sin(p.rot ?? 0)];
  const q = pictureOf(p);
  const [rx, ry] = [q.x - p.w / 2, q.y - p.h / 2];
  const fill = Math.max(q.w / ow, q.h / oh) * (p.zoom ?? 1);
  return { a: cos, b: sin, c: -sin, d: cos, e: x + p.x + p.w / 2 + rx * cos - ry * sin, f: p.y + p.h / 2 + rx * sin + ry * cos, w: q.w, h: q.h, dw: ow * fill, dh: oh * fill };
}

const size = (a: Area) => (a.x1 - a.x0) * (a.y1 - a.y0);
/** One print moved: `root` is its part, `key` its name in a draft, `group` everything that went along, `shots` its photos (a strip has more than one). */
type Move = { root: number; key: string; group: number[]; by: number; shots: number[] };
const atOf = (moves: Move[], i: number) => {
  const mine = moves.filter((m) => m.group.includes(i));
  return mine.length ? Object.fromEntries(mine.map((m) => [m.key, Math.round(m.by * 100) / 100])) : undefined;
};
type Answer = { faces: unknown[]; maybe: unknown[]; pins: string; prev?: FreePart[]; next?: FreePart[]; i: number; n: number; out: FreePart[]; moves: Move[] };
type Own = { /** Names the slide of the design. */ id: string; /** The parts as the designer placed them. */ drawn: FreePart[]; self: Neighbour };
const kept = new WeakMap<FreePart[], Answer[]>();
const STEP = 6;
const GAP = 18;

/**
 * `photos[k]`: what the k-th photo of the slide shows; undefined when it is blurred.
 * A photo the person has placed (`pan`) holds its print: it stays where it was at that moment, whatever faces or slides come later.
 * Only `pullBack` still moves it, when it would cover the words of a new neighbour.
 */
export function clearJoins(a: Pick<SlideArgs, 'i' | 'n'>, parts: FreePart[], photos: (Img | undefined)[], prev: Neighbour | undefined, next: Neighbour | undefined, own: Own): { parts: FreePart[]; moves: Move[] } {
  const seen = (list: 'faces' | 'maybe') => photos.map((p) => (p?.info && p.info.state !== 'pending' && p.info[list]?.length ? p.info[list] : undefined));
  const [faces, maybe] = [seen('faces'), seen('maybe')];
  const pins = photos.map((p) => (p?.pan ? JSON.stringify(p.pan.at ?? {}) : '')).join();
  if (!faces.some(Boolean) && !maybe.some(Boolean) && !pins.includes(':')) return { parts, moves: [] };
  // pullBack gives the same array for the same slides, so an answer is kept by slide order, photos and faces.
  const list = kept.get(parts) ?? [];
  if (!list.length) kept.set(parts, list);
  let hit = list.find((h) => h.i === a.i && h.n === a.n && h.pins === pins && h.prev === prev?.parts && h.next === next?.parts && h.faces.every((f, k) => f === faces[k]) && h.maybe.every((f, k) => f === maybe[k]));
  if (!hit) {
    hit = { faces, maybe, pins, prev: prev?.parts, next: next?.parts, i: a.i, n: a.n, out: parts, moves: [] };
    look(a, hit, parts, photos, prev, next, own);
    if (list.length > 12) list.shift();
    list.push(hit);
  }
  // While the photos ease to a new crop, so does the print.
  const come = (m: Move) => Math.min(1, ...m.shots.flatMap((s) => (photos[s]?.info ? [arrived(photos[s])] : [])));
  if (hit.moves.some((m) => come(m) < 1)) {
    const moves = hit.moves.map((m) => ({ ...m, by: m.by * come(m) }));
    return { parts: parts.map((p, i) => moves.reduce((q, m) => (m.group.includes(i) ? shift(q, m.by) : q), p)), moves };
  }
  return { parts: hit.out, moves: hit.moves };
}

function look(a: Pick<SlideArgs, 'i' | 'n'>, hit: Answer, parts: FreePart[], photos: (Img | undefined)[], prev: Neighbour | undefined, next: Neighbour | undefined, own: Own) {
  const x = a.i * SLIDE_W;
  let shot = -1;
  let count = 0;
  const shotOf = parts.map((p) => (p.kind === 'photo' ? count++ : -1));
  /** The photo parts the person has placed, and the moves their prints had made by then. */
  const held = new Set<number>();
  const pinned: Pan['at'] = {};
  let k = -1;
  parts.forEach((p, i) => {
    const pan = p.kind === 'photo' ? photos[++k]?.pan : undefined;
    if (!pan) return;
    held.add(i);
    Object.assign(pinned, pan.at);
  });
  /** What lies on a part, its captions, and the rest of its strip or grid go with it. */
  const groupOf = (i: number, areas: Area[]) => {
    const group = [i];
    for (let k = 0; k < group.length; k++)
      hit.out.forEach((o, j) => {
        if (!group.includes(j) && o.kind !== 'word' && onTop(o) && (oneSet(o, hit.out[group[k]]) || (after(o, j, hit.out[group[k]], group[k]) > 0 && meet(areas[group[k]], areas[j]) > 0))) group.push(j);
      });
    hit.out.forEach((o, j) => {
      if (o.kind === 'word' && group.some((k) => meet(areas[k], areas[j]) > size(areas[j]) / 2)) group.push(j);
    });
    return group;
  };
  const move = (root: number, group: number[], by: number, shots: number[]) => {
    hit.out = hit.out.map((o, j) => (group.includes(j) ? shift(o, by) : o));
    hit.moves.push({ root, key: `${own.id}/${root}`, group, by, shots });
  };
  parts.forEach((p, i) => {
    if (p.kind !== 'photo') return;
    shot++;
    // The photos of a strip, contact sheet or grid keep their places on it: they are looked at once, together.
    const mates = parts.flatMap((o, j) => (j === i || oneSet(o, p) ? [j] : []));
    const mine = mates.flatMap((j) => (parts[j].kind === 'photo' ? [{ p: parts[j] as PhotoPart, j, shot: shotOf[j] }] : []));
    if (mine[0].j !== i) return;
    const shots = mine.map((m) => m.shot);
    const img = photos[shot];
    const by = pinned[`${own.id}/${i}`];
    // Already pulled back inside its slide, or cut at its edge: there it stays.
    const [is, drawn] = [areaOf(p), areaOf(own.drawn[i])];
    if (by && img && is.x0 === drawn.x0 && is.x1 === drawn.x1) return move(i, groupOf(i, hit.out.map(areaOf)), by, shots);
    const area = mates.map((j) => areaOf(parts[j])).reduce((a, b) => ({ x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) }));
    // A still from one evening may be cropped another way, but its box and the words on it keep their place.
    if (p.night) return;
    const side = area.x1 > SLIDE_W + 2 && next ? 1 : area.x0 < -2 && prev ? -1 : 0;
    if (!side || !shots.some((s) => hit.faces[s] || hit.maybe[s]) || !onTop(p) || hit.moves.some((m) => m.group.includes(i))) return;
    const harm = (by: number, out: FreePart[]) => {
      const near = nearOf(a, out, prev, next, [], own.self);
      const all = { harm: { head: 0 }, sure: { head: 0 } };
      for (const { p, j, shot } of mine) {
        if (!hit.faces[shot] && !hit.maybe[shot]) continue;
        const { info } = photos[shot]!;
        const g = frameOf(shift(p, by) as PhotoPart, photos[shot]!, x);
        const at = placeOnce(info!.faces, g, near(j), { dx: (g.w - g.dw) / 2, dy: (g.h - g.dh) * (info!.faces.length ? (p.fy ?? 0.4) : (p.top0 ?? p.fy ?? 0.4)) }, true, info!.maybe);
        all.harm.head += at.harm.head;
        all.sure.head += at.sure.head;
      }
      return all;
    };
    const now = harm(0, hit.out);
    if (now.harm.head < 0.1) return;
    const areas = hit.out.map(areaOf);
    const group = groupOf(i, areas);
    if (group.some((j) => held.has(j))) return;
    // What it may not cover more of than it does now: words, and other photos.
    const still = [
      ...hit.out.flatMap((o, j) => (group.includes(j) ? [] : [{ o, at: areas[j] }])),
      ...[prev && { o: prev.parts, d: -SLIDE_W }, next && { o: next.parts, d: SLIDE_W }].flatMap((b) => (b ? b.o.map((o) => ({ o, at: ((q) => ({ ...q, x0: q.x0 + b.d, x1: q.x1 + b.d }))(areaOf(o)) })) : [])),
    ].filter(({ o }) => o.kind === 'word' || (o.kind === 'photo' && onTop(o)));
    // A gap to another photo that nearly or wholly closes looks like a slip, not a design.
    const crowd = (by: number) => {
      let worst = 0;
      for (const { o, at } of still) {
        if (o.kind !== 'photo' || at.y0 >= area.y1 || at.y1 <= area.y0) continue;
        const gap = (d: number) => Math.max(at.x0 - area.x1 - d, area.x0 + d - at.x1);
        const [was, now] = [gap(0), gap(by)];
        if (was >= 0 && now < was && now < GAP) worst = Math.max(worst, 0.2 * Math.min(2, 1 - now / GAP));
      }
      return worst;
    };
    const covers = (by: number) => {
      let words = 0;
      let share = 0;
      for (const j of group) {
        const at = { ...areas[j], x0: areas[j].x0 + by, x1: areas[j].x1 + by };
        for (const s of still) {
          const more = meet(at, s.at) - meet(areas[j], s.at);
          if (more <= 0) continue;
          if (s.o.kind === 'word') words += more;
          else share = Math.max(share, more / size(s.at));
        }
      }
      return words > 40 || share > 0.15 ? Infinity : share;
    };
    const past = side > 0 ? area.x1 - SLIDE_W : -area.x0;
    type Found = ReturnType<typeof harm>;
    /** The best move, from `best` on. `limit`: the most it may cover. `rate`: null when a place is not allowed. */
    const search = (best: { by: number; cost: number; at: Found }, limit: number, rate: (h: Found) => number | null) => {
      for (let d = STEP; d < SLIDE_W; d += STEP)
        for (const by of [-side * d, side * d]) {
          // Never further than whole on one side, and always most of it on its own slide or the next.
          const to = { x0: area.x0 + by, x1: area.x1 + by };
          if (by * side < 0 ? d > past + STEP + 6 : side > 0 ? to.x0 > SLIDE_W : to.x1 < 0) continue;
          if (to.x0 < -SLIDE_W || to.x1 > SLIDE_W * 2 || (!prev && to.x0 < Math.min(area.x0, 0)) || (!next && to.x1 > Math.max(area.x1, SLIDE_W))) continue;
          const over = covers(by);
          if (over > limit) continue;
          const price = 0.06 + (0.3 * d) / SLIDE_W + over + crowd(by);
          if (price >= best.cost) continue;
          const at = harm(by, hit.out.map((o, j) => (group.includes(j) ? shift(o, by) : o)));
          const bad = rate(at);
          if (bad !== null && bad + price < best.cost - 1e-6) best = { by, cost: bad + price, at };
        }
      return best;
    };
    let best = { by: 0, cost: now.sure.head, at: now };
    if (now.sure.head >= 0.1) best = search(best, 1, (h) => h.sure.head);
    // Then the boxes that may be no face: nothing else may pay for them, so no more is covered and no sure face is worse off.
    const { by: was, at: got } = best;
    if (got.harm.head - got.sure.head >= 0.1 && !group.some((j) => !mates.includes(j) && parts[j].kind === 'photo'))
      best = search({ ...best, cost: best.cost + got.harm.head - got.sure.head }, was ? covers(was) : 0, (h) => (h.sure.head > got.sure.head + 1e-6 ? null : h.harm.head));
    if (!best.by) return;
    move(i, group, best.by, shots);
  });
}
