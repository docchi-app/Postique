/* Which design suits a person's photos best. Pure: same photos, same answer. Nothing in the live app calls this yet. */
import { defaultSeq } from '../seq';
import type { SeqSlide, Template } from '../types';
import { arrange, spotsOf, type Arranged, type Kind, type Shot } from './arrange';

/** `seq`: the design's slides, fewer than usual for few photos. `score`: what the order goes by, the first number first, less is better. */
export type Ranked = { tpl: Template; seq: SeqSlide[]; made: Arranged; score: number[] };

/** Faults by weight: a fault of one row counts for more than any number in the rows after it. */
const ROWS: Kind[][] = [['cut', 'hid', 'join', 'word'], ['twice', 'blur', 'next', 'cover', 'large'], ['twins']];

/** Starting from photos: only designs whose words are true of any photo (D-105). */
export const forAny = (list: Template[]) => list.filter((t) => t.design?.about === 'any');

/** The slides for `m` photos: middle slides go, the last first, until no photo has to show large twice. Null: the design cannot hold them, or would leave more than half out. */
export function seqFor(tpl: Template, m: number): SeqSlide[] | null {
  if (!tpl.seq || !m) return null;
  let seq = defaultSeq(tpl.seq);
  for (;;) {
    const spots = spotsOf(tpl, seq);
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

/** How many designs get their photos arranged when a person waits for the answer. 8 costs hardly more than 4 and gives the first design of all arranged far more often (qa best.mjs). */
export const BEST = 8;
/**
 * The quick way: every design is judged in the person's own order, then only the best `few` are arranged. The rest keep the own order.
 * One design a step, so the caller can stop or pause between two.
 */
export function* rankSteps(list: Template[], shots: Shot[], few = BEST): Generator<void, Ranked[]> {
  const all: Ranked[] = [];
  for (const t of list) {
    const r = rankOne(t, shots, few < list.length);
    if (r) all.push(r);
    yield;
  }
  const first = inOrder(all);
  if (few >= list.length) return first;
  for (let i = 0; i < Math.min(few, first.length); i++) {
    if (first[i].made.was.length) first[i] = rankOne(first[i].tpl, shots)!;
    yield;
  }
  return inOrder(first);
}
