/*
 * A print that crosses a join was drawn for one neighbour. After the person adds or removes a slide it may meet another:
 * if it would cover that slide's words, main photo or prints, it comes back inside its own slide, with whatever lies on it.
 * Wider than the slide, it would then reach the neighbour on the other side: if it would cover that one's words or prints, it
 * stops where it covers neither, or, where there is no such place, it is made smaller to fit. Where no size fits either, it is cut
 * at the edge of its slide.
 */
import { MIN_WORD, isSmall, type FreePart, type PhotoPart, type WordPart } from './types';

export type Area = { x0: number; y0: number; x1: number; y1: number };
export const meet = (a: Area, b: Area) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
/** A Hindi word under a print sits this much higher, times its size: its foot has vowel signs, and without them it is another word. */
export const HINDI_LIFT = 0.42;
/** The room a word may take (its turn not counted). */
export function roomOf(w: WordPart): Area {
  if (w.vertical) return { x0: w.x - w.size * 0.6, y0: w.y - w.size * 0.75, x1: w.x + w.size * 0.6, y1: w.y - w.size * 0.75 + w.w };
  const x0 = w.x - (w.align === 'center' ? w.w / 2 : w.align === 'right' ? w.w : 0);
  const more = ((w.lines ?? 1) - 1) * w.size * (w.lead ?? 1.2);
  const y0 = w.ink ? w.y - w.ink[0] : w.y - w.size * (w.under ? Math.max(0.75, (0.75 + HINDI_LIFT) * (w.hindi ?? 1)) : 0.75) - (w.up ? more : 0);
  const flat = { x0, y0, x1: x0 + w.w, y1: w.ink ? w.y + w.ink[1] : w.y + w.size * 0.2 + (w.up ? 0 : more) };
  if (Math.abs(w.rot ?? 0) < 1.4) return flat;
  // Set on its side: the room turns with it, about (x, y). A slight tilt is left out, as it always was.
  const [c, s] = [Math.cos(w.rot!), Math.sin(w.rot!)];
  const at = [[flat.x0, flat.y0], [flat.x1, flat.y0], [flat.x0, flat.y1], [flat.x1, flat.y1]].map(([x, y]) => [w.x + (x - w.x) * c - (y - w.y) * s, w.y + (x - w.x) * s + (y - w.y) * c]);
  const [xs, ys] = [at.map((q) => q[0]), at.map((q) => q[1])];
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}
/** The upright box round a part, its turn included. */
export function areaOf(p: FreePart): Area {
  if (p.kind === 'word') return roomOf(p);
  if (p.kind === 'line') return { x0: Math.min(p.x1, p.x2) - p.width / 2, y0: Math.min(p.y1, p.y2) - p.width / 2, x1: Math.max(p.x1, p.x2) + p.width / 2, y1: Math.max(p.y1, p.y2) + p.width / 2 };
  const [c, s] = [Math.abs(Math.cos(p.rot ?? 0)), Math.abs(Math.sin(p.rot ?? 0))];
  const [hw, hh] = [(c * p.w + s * p.h) / 2, (s * p.w + c * p.h) / 2];
  const [mx, my] = [p.x + p.w / 2, p.y + p.h / 2];
  return { x0: mx - hw, y0: my - hh, x1: mx + hw, y1: my + hh };
}
/** What a neighbour's print must not cover: the words and the big photos. */
export const keepOf = (parts: FreePart[]) => parts.filter((p) => p.kind === 'word' || (p.kind === 'photo' && !p.blur && !isSmall(p))).map(areaOf);
/** Prints, tape and lines; grounds lie under everything. */
export const onTop = (p: FreePart) => p.kind === 'tape' || p.kind === 'line' || (p.kind === 'photo' && p.frame !== 'full') || (p.kind === 'sheet' && !!p.over);
export const shift = (p: FreePart, dx: number): FreePart => (p.kind === 'line' ? { ...p, x1: p.x1 + dx, x2: p.x2 + dx } : { ...p, x: p.x + dx });
/** Two pieces of one strip, contact sheet or grid. */
export const oneSet = (a: FreePart, b: FreePart) => 'set' in a && 'set' in b && a.set !== undefined && a.set === b.set;
/** The part `k` times as large, seen from the point (0, cy), then moved right by `dx` and down by `dy`. */
function scaled(p: FreePart, k: number, cy: number, dx: number, dy: number): FreePart {
  const X = (x: number) => x * k + dx;
  const Y = (y: number) => cy + (y - cy) * k + dy;
  if (p.kind === 'line') return { ...p, x1: X(p.x1), x2: X(p.x2), y1: Y(p.y1), y2: Y(p.y2), width: p.width * k };
  if (p.kind === 'word') return { ...p, x: X(p.x), y: Y(p.y), w: p.w * k, size: Math.max(MIN_WORD, p.size * k), min: Math.max(MIN_WORD, (p.min ?? p.size * 0.62) * k) };
  return { ...p, x: X(p.x), y: Y(p.y), w: p.w * k, h: p.h * k };
}
/** What is left of an upright, straight-edged photo inside its own slide; undefined for other parts, or when too little is left. */
function trim(p: FreePart): FreePart | undefined {
  if (p.kind !== 'photo' || p.rot || p.set !== undefined || p.frame === 'circle' || p.frame === 'arch') return undefined;
  const x = Math.max(0, p.x);
  const w = Math.min(360, p.x + p.w) - x;
  return w < NARROW ? undefined : { ...p, x, w };
}
/** A full `night` still beside a slide it was not drawn with: it ends at the join when that slide has a photo there, and its dark fills the slide when the still that had the rest is gone. */
function stillAt(p: FreePart, side: -1 | 1, other: FreePart[]): FreePart {
  if (p.kind !== 'photo' || !p.night || p.frame !== 'full') return p;
  const [x0, x1] = [p.x, p.x + p.w];
  if (side > 0 ? x1 > 362 : x0 < -2) return other.some((o) => o.kind === 'photo') ? (trim(p) ?? p) : p;
  // The photo keeps its place; its own soft dark copy fills the rest (see night.ts).
  if (side < 0 && x0 > 2) return { ...p, in: { x: 0, w: x1 } };
  return p;
}
/** The words and photos of the neighbour on `side`, in this slide's own places. */
const beside = (side: -1 | 1, keep: Area[]) => keep.map((k) => ({ ...k, x0: k.x0 + side * 360, x1: k.x1 + side * 360 }));

const sizeOf = (a: Area) => (a.x1 - a.x0) * (a.y1 - a.y0);
/** What of a slide hides a neighbour's print, or is hidden by it: photos that are no ground. */
export const printsOf = (parts: FreePart[]) => parts.filter((p) => p.kind === 'photo' && p.frame !== 'full' && !p.blur).map(areaOf);
/** How much two prints lie over each other, as a share of the smaller one: whichever is on top, that much of a picture can be lost. */
export const lap = (a: Area, b: Area) => meet(a, b) / Math.min(sizeOf(a), sizeOf(b));
/** Prints of slides that were not drawn side by side may touch by this much. */
export const LAP = 0.1;
/** Steps to make a print smaller when it still covers something at the width of its slide, and the least it is tried at. */
const [LESS, LEAST] = [0.95, 0.25];
/** A print made smaller than this is first tried higher or lower on its slide, this far from the words there. */
const [SMALL, GAP] = [0.6, 10];
/** A photo cut at the edge of its slide keeps at least this width. */
const NARROW = 48;

/** A slide as a neighbour: its place in the design, and its parts with shortcuts opened. */
export type Neighbour = { at: number; parts: FreePart[]; /** The design's `pulledClear`. */ clear?: boolean };

const kept = new WeakMap<FreePart[], { at: number; prev?: FreePart[]; next?: FreePart[]; out: FreePart[] }[]>();
/** The same answer, the same array, for the same neighbours: it is asked every frame, and `clearJoins` keeps its answers by array. */
export function pullBack(at: number, parts: FreePart[], prev?: Neighbour, next?: Neighbour): FreePart[] {
  let list = kept.get(parts);
  if (!list) kept.set(parts, (list = []));
  let hit = list.find((h) => h.at === at && h.prev === prev?.parts && h.next === next?.parts);
  if (!hit) {
    hit = { at, prev: prev?.parts, next: next?.parts, out: pull(at, parts, prev, next) };
    if (list.length > 12) list.shift();
    list.push(hit);
  }
  return hit.out;
}

/** The parts of design slide `at`, between the neighbours it has now, in the same order. */
function pull(at: number, parts: FreePart[], prev?: Neighbour, next?: Neighbour): FreePart[] {
  let out = parts;
  for (const [side, other, far] of [[-1, prev, next], [1, next, prev]] as const) {
    // The neighbour it was drawn with: as the designer made it.
    if (!other || other.at === at + side) continue;
    out = out.map((p) => stillAt(p, side, other.parts));
    const keep = beside(side, keepOf(other.parts));
    // On the other side: a neighbour it was drawn with may be crossed as before, but no more of its words covered.
    const designed = far?.at === at - side;
    const farKeep = far ? beside(side > 0 ? -1 : 1, designed ? far.parts.filter((p) => p.kind === 'word').map(areaOf) : keepOf(far.parts)) : [];
    const prints = beside(side, printsOf(other.parts));
    const farPrints = far ? beside(side > 0 ? -1 : 1, designed ? far.parts.filter((p) => p.kind === 'photo' && !p.blur).map(areaOf) : printsOf(far.parts)) : [];
    const areas = out.map(areaOf);
    /** Cards count as prints: they hide what is under them too. */
    const solid = out.map((p) => p.kind === 'photo' || p.kind === 'sheet');
    const past = (a: Area) => (side > 0 ? a.x1 - 360 : -a.x0);
    const done = new Set<number>();
    out.forEach((p, i) => {
      if (done.has(i) || !onTop(p) || past(areas[i]) <= 2) return;
      // Everything that lies on it or under it goes together.
      const group = [i];
      for (let q = 0; q < group.length; q++)
        out.forEach((o, j) => {
          if (onTop(o) && !group.includes(j) && (oneSet(o, out[group[q]]) || meet(areas[group[q]], areas[j]) > 0)) group.push(j);
        });
      group.forEach((j) => done.add(j));
      if (!group.some((j) => keep.some((k) => meet(areas[j], k) > 0) || (solid[j] && prints.some((k) => lap(areas[j], k) > LAP)))) return;
      // Stills from one evening butt together: one ends at the join, it never gets smaller.
      if (group.every((j) => (out[j] as PhotoPart).night)) {
        const cut = group.map((j) => trim(out[j]));
        if (cut.every((t) => t)) {
          out = out.map((o, j) => cut[group.indexOf(j)] ?? o);
          return;
        }
      }
      const over = Math.max(...group.map((j) => past(areas[j])));
      // Its captions move too: words mostly on it.
      const words = out.flatMap((w, j) => (w.kind === 'word' && group.some((g) => meet(areas[g], areas[j]) > ((areas[j].x1 - areas[j].x0) * (areas[j].y1 - areas[j].y0)) / 2) ? [j] : []));
      const all = [...new Set([...group, ...words])];
      const moved = new Map(all.map((j) => [j, shift(out[j], -side * over)]));
      // This slide's own words that stay where they are: no more of them covered than drawn.
      const still = out.flatMap((w, j) => (w.kind === 'word' && !w.under && !all.includes(j) ? [areas[j]] : []));
      const hitsFar = (j: number, a: Area) =>
        (solid[j] && still.some((k) => meet(a, k) > meet(areas[j], k) + 0.01)) ||
        farKeep.some((k) => meet(a, k) > (designed ? meet(areas[j], k) + 0.01 : 0)) || (solid[j] && farPrints.some((k) => lap(a, k) > (designed ? lap(areas[j], k) + 0.01 : LAP)));
      const hitsNear = (j: number, a: Area) => keep.some((k) => meet(a, k) > 0) || (solid[j] && prints.some((k) => lap(a, k) > LAP));
      const to = (j: number, dx: number) => ({ ...areas[j], x0: areas[j].x0 + dx, x1: areas[j].x1 + dx });
      let by = over;
      while (by > 0 && all.some((j) => hitsFar(j, to(j, -side * by)))) by = by > 1 ? by - 1 : 0;
      if (by > 0 && by < over && !all.some((j) => hitsNear(j, to(j, -side * by)))) all.forEach((j) => moved.set(j, shift(out[j], -side * by)));
      else if (by < over) {
        const x0 = Math.min(...all.map((j) => areas[j].x0));
        const x1 = Math.max(...all.map((j) => areas[j].x1));
        const cy = (Math.min(...all.map((j) => areas[j].y0)) + Math.max(...all.map((j) => areas[j].y1))) / 2;
        const fit = Math.min(1, 360 / (x1 - x0));
        // At the edge it was pulled back to; what is left over is on the other side.
        const edge = (k: number) => (side > 0 ? 360 - x1 * k : -x0 * k);
        const y0 = Math.min(...all.map((j) => areas[j].y0));
        const y1 = Math.max(...all.map((j) => areas[j].y1));
        // Moved up or down it can come over this slide's own photos: no more than LAP of one that stays.
        const own = out.flatMap((w, j) => (w.kind === 'photo' && !w.blur && !(w.frame === 'full' && w.w >= 350 && w.h >= 440) && !all.includes(j) ? [areas[j]] : []));
        // Thousands of places can be tried, so what each part must stay clear of is worked out once: `most` is how much of it may be covered.
        type Limit = { k: Area; most: number; size: number };
        const limit = (list: Area[], most: (k: Area) => number, share = false): Limit[] => list.map((k) => ({ k, most: most(k), size: share ? sizeOf(k) : 0 }));
        const rules = all.map((j) => {
          const b = areas[j];
          return {
            b,
            solid: solid[j],
            limits: [
              ...limit(keep, () => 0),
              ...limit(farKeep, (k) => (designed ? meet(b, k) + 0.01 : 0)),
              ...(solid[j] ? [...limit(still, (k) => meet(b, k) + 0.01), ...limit(prints, () => LAP, true), ...limit(farPrints, (k) => (designed ? lap(b, k) + 0.01 : LAP), true)] : []),
            ],
            own: solid[j] ? limit(own, (k) => meet(b, k) + LAP * sizeOf(k)) : [],
          };
        });
        const clear = (k: number, dx: number, dy: number, gap = 0) => {
          for (const { b, solid: hides, limits, own: under } of rules) {
            const [ax0, ax1, ay0, ay1] = [b.x0 * k + dx, b.x1 * k + dx, cy + (b.y0 - cy) * k + dy, cy + (b.y1 - cy) * k + dy];
            const size = (ax1 - ax0) * (ay1 - ay0);
            const over = (o: Area, g: number) => {
              const w = Math.min(ax1 + g, o.x1) - Math.max(ax0 - g, o.x0);
              const h = Math.min(ay1 + g, o.y1) - Math.max(ay0 - g, o.y0);
              return w > 0 && h > 0 ? w * h : 0;
            };
            if (gap && hides) {
              for (const w of still) if (over(w, gap) > 0) return false;
              for (const l of under) if (over(l.k, 0) > l.most) return false;
            }
            for (const l of limits) if (over(l.k, 0) > l.most * (l.size ? Math.min(size, l.size) : 1)) return false;
          }
          return true;
        };
        // A neighbour's print can reach into this slide: then smaller still, and away from the edge, until it is clear of that too.
        const search = (ups: (k: number) => number[], gap: number, least: number, most = fit, step = 6) => {
          for (let s = most; s >= least; s *= LESS)
            for (const dy of ups(s))
              for (let off = 0; off <= 360 - (x1 - x0) * s + 0.01; off += step)
                if (clear(s, edge(s) - side * off, dy, gap)) return { k: s, dx: edge(s) - side * off, dy };
          return undefined;
        };
        const slices = all.every((j) => { const o = out[j]; return o.kind === 'photo' && !!o.slice; });
        const found = slices ? undefined : search(() => [0], 0, fit * LEAST);
        // No size is clear of the words: straight photos then keep their place and end at the edge of the slide.
        const trims = found ? [] : all.map((j) => trim(out[j]));
        if (trims.length && trims.every((t) => t)) {
          out = out.map((o, j) => trims[all.indexOf(j)] ?? o);
          return;
        }
        let best = found ?? { k: fit, dx: edge(fit), dy: 0 };
        // Small then: is there more room higher or lower on the slide? The nearest place counts.
        if (best.k < SMALL) {
          const ups = (step: number) => (k: number) => {
            const [top, foot] = [cy + (y0 - cy) * k, cy + (y1 - cy) * k];
            const list: number[] = [];
            for (let dy = step; dy <= 450; dy += step) for (const v of [dy, -dy]) if (top + v >= Math.min(0, y0) && foot + v <= Math.max(450 - GAP, Math.min(450, y1))) list.push(v);
            return list;
          };
          // In big steps first, then in small ones at the next two sizes up: this runs while the person waits for the slide.
          const rough = search(ups(12), GAP, best.k * 1.1, fit, 18);
          const from = rough?.k ?? best.k * 1.1;
          best = search(ups(3), GAP, from * 1.001, Math.min(fit, from / LESS ** 2)) ?? rough ?? best;
        }
        const { k, dx, dy } = best;
        all.forEach((j) => moved.set(j, scaled(out[j], k, cy, dx, dy)));
      }
      out = out.map((o, j) => moved.get(j) ?? o);
    });
  }
  return out;
}
