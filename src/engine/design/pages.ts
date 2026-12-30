/* Which middle slides ("pages") of a design stay for a person's photos. Pure: same photos, same answer. Called by rank.ts. */
import { defaultSeq } from '../seq';
import type { SeqSlide, Template } from '../types';
import { spotsOf, type Arranged, type Fault, type Kind } from './arrange';

const FACE: Kind[] = ['cut', 'hid', 'join', 'word'];

type Count = { slots: number; large: number };
/** Photo spots of the cover and end together, and of each middle slide. Worked out once: they are the same in every set. */
const counts = new WeakMap<Template, { ends: Count; pages: Count[] }>();
function countsOf(tpl: Template, all: SeqSlide[]) {
  let hit = counts.get(tpl);
  if (!hit) {
    const head = tpl.seq!.head.length;
    hit = { ends: { slots: 0, large: 0 }, pages: all.map(() => ({ slots: 0, large: 0 })) };
    for (const s of spotsOf(tpl, all)) {
      const of = hit.pages[s.slide - head] ?? hit.ends;
      of.slots++;
      if (s.large) of.large++;
    }
    counts.set(tpl, hit);
  }
  return hit;
}

/**
 * The sets of middle slides that hold `m` photos, in the order of the design, the likeliest first: fewest photos left out, fewest shown
 * again, most pages, then the one that taking pages off the end gives. Each has no more large spots than photos, at most two spots a photo (one at 4),
 * room for half the photos, and no page without those it `needs`. With a photo for every spot no page goes. Empty: the design cannot hold them.
 */
export const pageSets = (tpl: Template, m: number): SeqSlide[][] => allowed(tpl, m).map((set) => set.seq);

/** `pageSets`, each with the number of its photo spots. */
function allowed(tpl: Template, m: number): { seq: SeqSlide[]; slots: number }[] {
  // A design that says `from` is not for fewer photos: not offered by "start with photos" or "Another design". Home does not ask here.
  if (!tpl.seq || !m || m < (tpl.design?.from ?? 0)) return [];
  const all = defaultSeq(tpl.seq);
  const { ends, pages } = countsOf(tpl, all);
  const add = (on: boolean[], k: keyof Count) => pages.reduce((n, p, i) => n + (on[i] ? p[k] : 0), ends[k]);
  const whole = all.map(() => true);
  // A single post has no page to take out: it is only for as many photos as it shows.
  if (tpl.seq.max === 1) return add(whole, 'slots') === m ? [{ seq: all, slots: m }] : [];
  const fits = (on: boolean[]) => {
    const slots = add(on, 'slots');
    // At exactly 4 photos every photo is shown once (D-119): 6 designs hold them that way, the other 2 are left out.
    return add(on, 'large') <= m && slots <= (m === 4 ? m : 2 * m) && slots * 2 >= m;
  };
  if (add(whole, 'slots') <= m) return fits(whole) ? [{ seq: all, slots: add(whole, 'slots') }] : [];
  const needs = tpl.design?.needs ?? {};
  const sets: { on: boolean[]; slots: number; rank: number[] }[] = [];
  // Counting down keeps the first pages first between equals.
  for (let bits = (1 << all.length) - 1; bits > 0; bits--) {
    const on = all.map((_, i) => !!((bits >> (all.length - 1 - i)) & 1));
    const count = on.filter(Boolean).length;
    if (count < tpl.seq.min || !fits(on) || on.some((yes, i) => yes && needs[i]?.some((k) => !on[k]))) continue;
    const slots = add(on, 'slots');
    const fromEnd = on.lastIndexOf(true) === count - 1;
    sets.push({ on, slots, rank: [Math.max(0, m - slots), Math.max(0, slots - m), -count, fromEnd ? 0 : 1] });
  }
  sets.sort((a, b) => a.rank.map((v, k) => v - b.rank[k]).find((v) => v) ?? 0);
  return sets.map(({ on, slots }) => ({ seq: all.filter((_, i) => on[i]), slots }));
}

/**
 * How many sets are looked at, and how many of those are arranged when none is without a fault. Numbers, not a clock, so the answer is the
 * same on every phone. 3 gives first designs with as few faults as 16, with fewer photos left out, in less time (qa best.mjs).
 */
export const LOOK = 3;
const FULL = 2;
/** A set of pages may win over the fullest one only if it leaves out at most this many photos more: no fault is worth a much shorter post. */
const SPARE = 2;

const sum = (left: Fault[], face: boolean) => left.reduce((n, f) => n + (FACE.includes(f.kind) === face ? f.slots.length : 0), 0);

export type Paged = { seq: SeqSlide[]; made: Arranged };
/**
 * The pages that suit the photos best, with the photos in them. `fit` arranges the photos in a set of pages; with `stay` it only judges the
 * person's own order. Faces count first, then other faults, then the order of `pageSets`: so the first set without a fault wins and ends the search.
 */
export function pickPages(tpl: Template, m: number, fit: (seq: SeqSlide[], stay: boolean) => Arranged, stay = false): Paged | null {
  const seen: (Paged & { at: number })[] = [];
  const best = (list: typeof seen) => [...list].sort((a, b) => sum(a.made.left, true) - sum(b.made.left, true) || sum(a.made.left, false) - sum(b.made.left, false) || a.at - b.at);
  const sets = allowed(tpl, m);
  const out = (slots: number) => Math.max(0, m - slots);
  // The fullest comes first. The others are taken out before `LOOK` cuts the list.
  for (const [at, { seq }] of sets.filter((set) => out(set.slots) <= out(sets[0].slots) + SPARE).slice(0, LOOK).entries()) {
    const made = fit(seq, true);
    seen.push({ seq, made, at });
    if (!made.left.length) break;
  }
  if (!seen.length) return null;
  const list = best(seen);
  if (stay || !list[0].made.left.length) return list[0];
  const full: typeof seen = [];
  for (const one of list.slice(0, FULL)) {
    full.push({ ...one, made: fit(one.seq, false) });
    if (!full[full.length - 1].made.left.length) break;
  }
  return best(full)[0];
}
