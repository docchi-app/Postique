/* Which design suits a person's photos best. Pure: same photos, same answer. Nothing in the live app calls this yet. */
import { plainOf } from './compile';
import type { SeqSlide, Template } from '../types';
import { arrange, pickOrder, viewOf, type Arranged, type Fault, type Kind, type Shot } from './arrange';
import { pageSets, pickPages } from './pages';

/** `seq`: the design's slides, fewer than usual for few photos. `score`: what the order goes by, the first number first, less is better. */
export type Ranked = { tpl: Template; seq: SeqSlide[]; made: Arranged; score: number[] };

/** Faults by weight: a fault of one row counts for more than any number in the rows after it. */
const ROWS: Kind[][] = [['cut', 'hid', 'join', 'word'], ['twice', 'blur', 'next', 'cover', 'large'], ['twins']];
/** How many faults of each row: face faults, then repeats and poor photos, then look-alikes. */
export const faultRows = (faults: Fault[]) => ROWS.map((kinds) => faults.reduce((n, f) => n + (kinds.includes(f.kind) ? f.slots.length : 0), 0));

/** Starting from photos: only designs whose words are true of any photo (D-105), each with its plain words. Hand the result to `rank`, and open the template it gives. */
export const forAny = (list: Template[]) => list.map(plainOf).filter((t) => t.design?.about === 'any');

/** A post of one slide. */
const isSingle = (tpl: Template) => tpl.seq?.max === 1;

/** The likeliest slides for `m` photos, before any photo is looked at (pages.ts). Null: the design cannot hold them. */
export const seqFor = (tpl: Template, m: number): SeqSlide[] | null => pageSets(tpl, m)[0] ?? null;

/** How well the photos stand out from the paper: 0 the same colour … 1. */
function standOut(paper: string, shots: Shot[], order: number[]) {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(paper);
  if (!m || !order.length) return 0.5;
  const p = m.slice(1).map((v) => parseInt(v, 16));
  return order.reduce((s, i) => s + Math.min(1, Math.hypot(...shots[i].r.colour.map((v, k) => v - p[k])) / 220), 0) / order.length;
}

/** With exactly one photo the order is set (D-132), the calmest first: Right here, Look again, Round again, Oh, and. A design not named comes after them. */
const CALM = ['d-right-here', 'd-look-again', 'd-round-again', 'd-round-again-b'];
const calm = (tpl: Template) => CALM.indexOf(tpl.id) + 1 || CALM.length + 1;

/** What counts when the faults are equal: photos left out, spots that show one again, then the colour near the paper's (one photo: the set order instead). */
const rest = (tpl: Template, shots: Shot[], order: number[]) => [1 - new Set(order).size / shots.length, Math.max(0, order.length - shots.length), shots.length === 1 ? calm(tpl) : 1 - standOut(tpl.design?.paper ?? '', shots, order)];
/** With 1 or 2 photos a single post comes first; with more there is none. */
const long = (tpl: Template) => (isSingle(tpl) ? 0 : 1);

/** One design with the photos in it, and the pages that suit them best; null when it cannot hold them. Nearly all the time goes here, so a caller can stop or pause between two. `judged`: pages already judged with these photos, kept from call to call. */
export function rankOne(tpl: Template, shots: Shot[], stay = false, judged = new Map<string, Arranged>()): Ranked | null {
  const got = pickPages(tpl, shots.length, (seq, judge) => {
    if (!judge) return arrange(tpl, seq, shots);
    const key = [tpl.id, ...seq.map((b) => b.v)].join();
    let made = judged.get(key);
    if (!made) judged.set(key, (made = arrange(tpl, seq, shots, { stay: true })));
    return made;
  }, stay);
  if (!got) return null;
  const { seq, made } = got;
  const [faces, ...others] = faultRows(made.left);
  return { tpl, seq, made, score: [faces, long(tpl), ...others, ...rest(tpl, shots, made.order)] };
}
/** The place of "photos left out" in `score`. */
const LEFT_OUT = ROWS.length + 1;

/** A ranked design without its pictures, as it goes from the worker to the page. */
export const bare = ({ tpl, seq, made: { order, unused, was, left, doubt, moved, clearer } }: Ranked) => ({ id: tpl.id, seq, order, unused, was, left, doubt, moved, clearer });

const less = (a: number[], b: number[]) => a.map((v, i) => v - b[i]).find((v) => Math.abs(v) > 1e-9) ?? 0;
/** Best first; equals stay in the order of the list. "Another design" takes the next one. */
export const inOrder = (all: (Ranked | null)[]): Ranked[] =>
  all.filter((r) => r !== null).sort((a, b) => less(a.score, b.score));

export const rank = (list: Template[], shots: Shot[]): Ranked[] => inOrder(list.map((t) => rankOne(t, shots)));

/** What the order goes by after the faults, of the photos as picked. Costs next to nothing. */
function hopes(tpl: Template, shots: Shot[]): number[] | null {
  const seq = seqFor(tpl, shots.length);
  if (!seq) return null;
  return [long(tpl), ...rest(tpl, shots, pickOrder(viewOf(tpl, seq), shots.length))];
}

/** How many designs get their photos arranged. 10 gives the first design of all arranged in all ten test sets (qa best.mjs); the person does not wait for them, only when no design is without a fault. */
export const BEST = 10;
/**
 * One design a step, so the caller can stop or pause between two. Every design is judged in the person's own order, the best `few` are
 * arranged, the rest keep the own order. `first` is told once, as soon as a design is known to be good enough: no face, repeat or
 * look-alike fault, and none seen before it both without a fault and with fewer photos left out. A single post is good enough
 * without a face fault. The list then starts with that one.
 */
export function* rankSteps(list: Template[], shots: Shot[], few = BEST, first: (r: Ranked) => void = () => {}): Generator<void, Ranked[]> {
  /** With only dark or blurred photos, one of them is on the cover whatever the design. */
  const poor = shots.every(({ r }) => r.soft || r.light === 'dark');
  const clean = (r: Ranked) => r.made.left.every((f) => poor && (f.kind === 'cover' || f.kind === 'large'));
  const near = list.flatMap((tpl) => { const h = hopes(tpl, shots); return h ? [{ tpl, h }] : []; }).sort((a, b) => less(a.h, b.h));
  const all = new Map<string, Ranked>();
  const done = new Set<string>();
  const judged = new Map<string, Arranged>();
  let top: Ranked | null = null;
  const give = (r: Ranked) => { if (!top) first((top = r)); };
  const settle = (r: Ranked): Ranked => {
    done.add(r.tpl.id);
    if (!r.made.was.length) return r;
    const made = rankOne(r.tpl, shots, false, judged)!;
    all.set(r.tpl.id, made);
    return made;
  };
  let singles = near.some(({ tpl }) => isSingle(tpl));
  for (const { tpl } of near) {
    if (singles && !isSingle(tpl)) {
      singles = false;
      if (!top) {
        // None is without a fault as picked. With so few photos the best of them still comes before a carousel.
        for (const r of inOrder([...all.values()]).slice(0, few)) { settle(r); yield; }
        const [r] = inOrder([...all.values()]);
        if (r && !r.score[0]) give(r);
      }
    }
    const r = rankOne(tpl, shots, true, judged);
    yield;
    if (!r) continue;
    all.set(tpl.id, r);
    if (top || !clean(r)) continue;
    // One passed over for a fault may lose it when its photos are arranged, and shows more of them.
    const over = few ? inOrder([...all.values()].filter((q) => !done.has(q.tpl.id) && q.score[LEFT_OUT] < r.score[LEFT_OUT] - 1e-9)).slice(0, few).sort((a, b) => a.score[LEFT_OUT] - b.score[LEFT_OUT]) : [];
    for (const q of over) {
      const made = settle(q);
      yield;
      if (clean(made)) { give(made); break; }
    }
    give(r);
  }
  const rows = () => inOrder(list.map((t) => all.get(t.id) ?? null));
  const best = rows().slice(0, few);
  for (const [i, r] of best.entries()) {
    if (done.has(r.tpl.id)) continue;
    const made = settle(r);
    if (!top && clean(made) && best.slice(i + 1).every((q) => q.score[LEFT_OUT] >= made.score[LEFT_OUT] - 1e-9)) give(made);
    yield;
  }
  const out = rows();
  if (out.length) give(out[0]);
  return top ? [top, ...out.filter((r) => r.tpl.id !== top!.tpl.id)] : out;
}
