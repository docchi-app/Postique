/*
 * "Arrange again": the same design and slides, the free photos begun further along, so that others come first and those waiting come in.
 * Pure: same input, same answer. Nothing in the live app calls this yet.
 */
import type { SeqSlide, Template } from '../types';
import { arrange, viewOf, type Shot } from './arrange';
import { faultRows } from './rank';

/**
 * `order`, `unused`: as Arranged, numbers into the photos given. `k`: hand it back at the next press.
 * 'first': no more; show the first arrangement again and begin anew (`shown` only that one, `k` 1). 'none': no other order fits as well.
 */
export type Again = { order: number[]; unused: number[]; k: number } | 'first' | 'none';

/** The slots nobody placed a photo in, as the post is read, and the photos that may go there, as picked. Either empty: the person placed them all. */
export function freeOf(tpl: Template, seq: SeqSlide[], m: number, held: number[], now: number[]): { slots: number[]; photos: number[] } {
  const view = viewOf(tpl, seq);
  const taken = new Set(view.filter((s) => held.includes(s)).map((s) => now[s]));
  return { slots: view.filter((s) => !held.includes(s)), photos: Array.from({ length: m }, (_, p) => p).filter((p) => !taken.has(p)) };
}

/** Face faults count before repeats, those before look-alikes. */
const noWorse = (a: number[], b: number[]) => (a.map((v, i) => v - b[i]).find((v) => v) ?? 0) <= 0;

/**
 * One attempt a step, so the caller can stop or pause between two. `shots`: the photos as picked. `held`: slots whose photo the person placed.
 * `now[slot]`: the photo in each slot on screen. `shown`: every order shown since the design opened or anything was placed, added or removed, the first one first.
 */
export function* againSteps(tpl: Template, seq: SeqSlide[], shots: Shot[], held: number[], now: number[], shown: number[][], k: number): Generator<void, Again> {
  const seen = shown.length ? shown : [now];
  const { slots, photos } = freeOf(tpl, seq, shots.length, held, now);
  if (slots.length && k < photos.length) {
    const limit = faultRows(arrange(tpl, seq, shots, { stay: true, begin: seen[0], held }).was);
    const old = new Set(seen.map(String));
    for (let at = Math.max(1, k); at < photos.length; at++) {
      const begin = [...now];
      slots.forEach((s, v) => (begin[s] = photos[(v + at) % photos.length]));
      const { order, unused, left } = arrange(tpl, seq, shots, { begin, held });
      if (!old.has(String(order)) && noWorse(faultRows(left), limit)) return { order, unused, k: at + 1 };
      yield;
    }
  }
  return seen.length > 1 ? 'first' : 'none';
}

export function again(...args: Parameters<typeof againSteps>): Again {
  const steps = againSteps(...args);
  for (;;) {
    const s = steps.next();
    if (s.done) return s.value;
  }
}
