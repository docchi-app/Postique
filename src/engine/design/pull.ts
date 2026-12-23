/*
 * A print that crosses a join was drawn for one neighbour. After the person adds or removes a slide it may meet another:
 * if it would cover that slide's words, main photo or prints, it comes back inside its own slide, with whatever lies on it.
 * Wider than the slide, it would then reach the neighbour on the other side: if it would cover that one's words or prints, it
 * stops where it covers neither, or, where there is no such place, it is made smaller to fit.
 */
import { MIN_WORD, isSmall, type FreePart, type WordPart } from './types';

export type Area = { x0: number; y0: number; x1: number; y1: number };
export const meet = (a: Area, b: Area) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
/** A Hindi word under a print sits this much higher, times its size: its foot has vowel signs, and without them it is another word. */
export const HINDI_LIFT = 0.42;
/** The room a word may take (its turn not counted). */
export function roomOf(w: WordPart): Area {
  if (w.vertical) return { x0: w.x - w.size * 0.6, y0: w.y - w.size * 0.75, x1: w.x + w.size * 0.6, y1: w.y - w.size * 0.75 + w.w };
  const x0 = w.x - (w.align === 'center' ? w.w / 2 : w.align === 'right' ? w.w : 0);
  const more = ((w.lines ?? 1) - 1) * w.size * (w.lead ?? 1.2);
  const y0 = w.y - w.size * (w.under ? 0.75 + HINDI_LIFT : 0.75) - (w.up ? more : 0);
  return { x0, y0, x1: x0 + w.w, y1: w.y + w.size * 0.2 + (w.up ? 0 : more) };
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
/** The part `k` times as large, seen from the point (0, cy), then moved right by `dx`. */
function scaled(p: FreePart, k: number, cy: number, dx: number): FreePart {
  const X = (x: number) => x * k + dx;
  const Y = (y: number) => cy + (y - cy) * k;
  if (p.kind === 'line') return { ...p, x1: X(p.x1), x2: X(p.x2), y1: Y(p.y1), y2: Y(p.y2), width: p.width * k };
  if (p.kind === 'word') return { ...p, x: X(p.x), y: Y(p.y), w: p.w * k, size: Math.max(MIN_WORD, p.size * k), min: Math.max(MIN_WORD, (p.min ?? p.size * 0.62) * k) };
  return { ...p, x: X(p.x), y: Y(p.y), w: p.w * k, h: p.h * k };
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

/** A slide as a neighbour: its place in the design, and its parts with shortcuts opened. */
export type Neighbour = { at: number; parts: FreePart[] };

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
        const clear = (k: number, dx: number) => all.every((j) => {
          const a = areaOf(scaled(out[j], k, cy, dx));
          return !hitsFar(j, a) && !hitsNear(j, a);
        });
        // A neighbour's print can reach into this slide: then smaller still, and away from the edge, until it is clear of that too.
        let [k, dx] = [fit, edge(fit)];
        search: for (let s = fit; s >= fit * LEAST; s *= LESS)
          for (let off = 0; off <= 360 - (x1 - x0) * s + 0.01; off += 6)
            if (clear(s, edge(s) - side * off)) {
              [k, dx] = [s, edge(s) - side * off];
              break search;
            }
        all.forEach((j) => moved.set(j, scaled(out[j], k, cy, dx)));
      }
      out = out.map((o, j) => moved.get(j) ?? o);
    });
  }
  return out;
}
