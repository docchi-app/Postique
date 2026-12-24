/* Which design suits a person's photos best. Pure: same photos, same answer. Nothing in the live app calls this yet. */
import { defaultSeq } from '../seq';
import { plainOf } from './compile';
import type { SeqSlide, Template } from '../types';
import { arrange, spotsOf, type Arranged, type Kind, type Shot } from './arrange';

/** `seq`: the design's slides, fewer than usual for few photos. `score`: what the order goes by, the first number first, less is better. */
export type Ranked = { tpl: Template; seq: SeqSlide[]; made: Arranged; score: number[] };

/** Faults by weight: a fault of one row counts for more than any number in the rows after it. */
const ROWS: Kind[][] = [['cut', 'hid', 'join', 'word'], ['twice', 'blur', 'next', 'cover', 'large'], ['twins']];

/** Starting from photos: only designs whose words are true of any photo (D-105), each with its plain words. Hand the result to `rank`, and open the template it gives. */
export const forAny = (list: Template[]) => list.map(plainOf).filter((t) => t.design?.about === 'any');

/** The slides for `m` photos: middle slides go, the last first, until no photo has to show large twice. Null: the design cannot hold them, or would leave more than half out. A single post holds exactly as many as it has spots. */
export function seqFor(tpl: Template, m: number): SeqSlide[] | null {
  if (!tpl.seq || !m) return null;
  let seq = defaultSeq(tpl.seq);
  for (;;) {
    const spots = spotsOf(tpl, seq);
    // A single post has no slide to drop: it is only for as many photos as it shows.
    if (tpl.seq.max === 1) return spots.length === m ? seq : null;
    if (spots.length * 2 < m) return null;
    if (spots.filter((s) => s.large).length <= m) return seq;
    const at = Math.max(-1, ...seq.flatMap((b, i) => (tpl.seq!.body[b.v].slots ? [i] : [])));
    if (seq.length <= tpl.seq.min || at < 0) return null;
    seq = seq.filter((_, i) => i !== at);
  }
}

/** How well the photos stand out from the paper: 0 the same colour … 1. */
function standOut(paper: string, shots: Shot[], order: number[]) {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(paper);
  if (!m || !order.length) return 0.5;
  const p = m.slice(1).map((v) => parseInt(v, 16));
  return order.reduce((s, i) => s + Math.min(1, Math.hypot(...shots[i].r.colour.map((v, k) => v - p[k])) / 220), 0) / order.length;
}

/** One design with the photos in it; null when it cannot hold them. Nearly all the time goes here, so a caller can stop or pause between two. */
export function rankOne(tpl: Template, shots: Shot[], stay = false): Ranked | null {
  const seq = seqFor(tpl, shots.length);
  if (!seq) return null;
  const made = arrange(tpl, seq, shots, stay);
  const faults = ROWS.map((kinds) => made.left.reduce((n, f) => n + (kinds.includes(f.kind) ? f.slots.length : 0), 0));
  const used = new Set(made.order).size / shots.length;
  return { tpl, seq, made, score: [...faults, 1 - used, 1 - standOut(tpl.design?.paper ?? '', shots, made.order)] };
}

/** Best first; equals stay in the order of the list. "Another design" takes the next one. */
export const inOrder = (all: (Ranked | null)[]): Ranked[] =>
  all.filter((r) => r !== null).sort((a, b) => a.score.map((v, i) => v - b.score[i]).find((v) => Math.abs(v) > 1e-9) ?? 0);

export const rank = (list: Template[], shots: Shot[]): Ranked[] => inOrder(list.map((t) => rankOne(t, shots)));

/** What the order goes by after the faults, of the person's own order: photos left out, colour near the paper's. Costs next to nothing. */
function hopes(tpl: Template, shots: Shot[]): number[] | null {
  const seq = seqFor(tpl, shots.length);
  if (!seq) return null;
  const order = Array.from({ length: spotsOf(tpl, seq).length }, (_, i) => i % shots.length);
  return [1 - new Set(order).size / shots.length, 1 - standOut(tpl.design?.paper ?? '', shots, order)];
}
const LEFT_OUT = ROWS.length;

/** How many designs get their photos arranged. 10 gives the first design of all arranged in all ten test sets (qa best.mjs); the person does not wait for them, only when no design is without a fault. */
export const BEST = 10;
/**
 * One design a step, so the caller can stop or pause between two. Every design is judged in the person's own order, the best `few` are
 * arranged, the rest keep the own order. `first` is told once, as soon as a design is known to be good enough: no face, repeat or
 * look-alike fault, and none seen before it both without a fault and with fewer photos left out. The list then starts with that one.
 */
export function* rankSteps(list: Template[], shots: Shot[], few = BEST, first: (r: Ranked) => void = () => {}): Generator<void, Ranked[]> {
  /** With only dark or blurred photos, one of them is on the cover whatever the design. */
  const poor = shots.every(({ r }) => r.soft || r.light === 'dark');
  const clean = (r: Ranked) => r.made.left.every((f) => poor && (f.kind === 'cover' || f.kind === 'large'));
  const near = list.flatMap((tpl) => { const h = hopes(tpl, shots); return h ? [{ tpl, h }] : []; }).sort((a, b) => a.h[0] - b.h[0] || a.h[1] - b.h[1]);
  const all = new Map<string, Ranked>();
  const done = new Set<string>();
  let top: Ranked | null = null;
  const give = (r: Ranked) => { if (!top) first((top = r)); };
  const settle = (r: Ranked): Ranked => {
    done.add(r.tpl.id);
    if (!r.made.was.length) return r;
    const made = rankOne(r.tpl, shots)!;
    all.set(r.tpl.id, made);
    return made;
  };
  for (const { tpl } of near) {
    const r = rankOne(tpl, shots, true);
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
