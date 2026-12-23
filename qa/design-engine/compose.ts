/* STUDY, throwaway: rules + scored random search. Pure: no canvas, no DOM. */
import { PATTERNS, type Pattern, type Pic } from './patterns';
export type Photo = { id: string; ar: number; fx: number; fy: number };
export const rng = (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const area = (a: Pic, b: Pic, dx: number) => Math.max(0, Math.min(a.x + a.w, b.x + b.w + dx) - Math.max(a.x, b.x + dx)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
/** Can B follow A? <0 = no. Worked out from the boxes, no hand-made list. */
export function joinScore(A: Pattern, B: Pattern): number {
  let s = 0;
  const cross = A.photos.filter((p) => p.x + p.w > 372);
  for (const p of cross) {
    for (const q of B.photos) {
      const o = area(p, q, 360);
      if (!o || q.frame === 'bleed') { if (q.frame === 'bleed' && p.frame === 'bleed') s -= 0.5; continue; }
      if (o / Math.min(p.w * p.h, q.w * q.h) > (p.frame === 'thin' || q.frame === 'thin' ? 0.02 : 0.2)) return -1;
    }
    for (const w of B.words) { const x = w.align === 'center' ? w.x - w.w / 2 : w.x; if (x + 360 < p.x + p.w + 6 && w.y > p.y - 4 && w.y - w.size * (w.lines ?? 1) < p.y + p.h) return -1; }
  }
  return s + (cross.length ? 1 : 0);
}
/** Same number of photos in nearly the same places. */
const alike = (a: Pattern, b: Pattern) => a.photos.length === b.photos.length && a.photos.every((p, i) => Math.abs(p.w - b.photos[i].w) < 40 && Math.abs(p.x - b.photos[i].x) < 60);
export const seqScore = (seq: Pattern[]) => {
  let s = 0;
  for (let i = 1; i < seq.length; i++) {
    const j = joinScore(seq[i - 1], seq[i]);
    if (j < 0) return -99;
    s += j * 1.2;
    const d = Math.abs(seq[i].loud - seq[i - 1].loud);
    s += [-1, 0.6, 1, 0.8][d];
    if (!j && seq[i].loud < 2 && seq[i - 1].loud < 2) s -= 2; // two calm pages with nothing across the join
  }
  const l = seq.map((p) => p.loud);
  s += l.includes(0) ? 1 : -2;
  for (let i = 0; i < seq.length; i++) for (let j = i + 1; j < seq.length; j++) if (alike(seq[i], seq[j])) s -= 1.5;
  s += l.filter((x) => x === 3).length >= 2 ? 1 : -1;
  const pics = seq.reduce((n, p) => n + p.photos.filter((q) => q.same === undefined).length, 0);
  return s - Math.max(0, pics - 24) - Math.max(0, 10 - pics);
};
export function compose(o: { mood: string; n: number; seed: number; tries: number; avoid?: string[] }) {
  const r = rng(o.seed);
  const of = (role: string) => PATTERNS.filter((p) => p.role === role && p.mood.includes(o.mood));
  const [H, B, T] = [of('head'), of('body'), of('tail')];
  let best: Pattern[] = [], top = -Infinity, ok = 0;
  for (let k = 0; k < o.tries; k++) {
    const pool = [...B];
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const seq = [H[Math.floor(r() * H.length)], ...pool.slice(0, o.n - 2), T[Math.floor(r() * T.length)]];
    const s = seqScore(seq) - (o.avoid ?? []).filter((id) => seq.some((p) => p.id === id)).length * 0.7 + r() * 0.3;
    if (s > -50) ok++;
    if (s > top) (top = s), (best = seq);
  }
  return { seq: best, score: top, ok };
}
type Spot = { p: Pic; slide: number };
/** How badly a photo fits a spot: what the crop throws away, and its subject on a join. */
export function fit(ph: Photo, s: Spot): number {
  const a = s.p.w / s.p.h;
  let c = 1 - Math.min(a / ph.ar, ph.ar / a);
  const pw = Math.max(s.p.w, s.p.h * ph.ar), px = Math.min(Math.max(s.p.w / 2 - ph.fx * pw, s.p.w - pw), 0);
  const at = s.p.x + px + ph.fx * pw;
  for (const j of [0, 360]) if (s.p.x < j - 10 && s.p.x + s.p.w > j + 10) c += Math.max(0, 1 - Math.abs(at - j) / 50);
  return c * Math.sqrt(s.p.w * s.p.h);
}
export function assign(seq: Pattern[], photos: Photo[], seed: number) {
  const r = rng(seed);
  const spots: Spot[] = seq.flatMap((p, slide) => p.photos.map((q) => ({ p: q, slide }))).filter((s) => s.p.same === undefined);
  // fewer photos than spots: they repeat, never on neighbouring slides
  const pick = spots.map((_, i) => i % photos.length);
  const cost = (i: number, k: number) => fit(photos[k], spots[i]) + spots.reduce((c, s, j) => c + (j !== i && pick[j] === k ? (Math.abs(s.slide - spots[i].slide) < 2 ? 900 : 420) : 0), 0);
  for (let t = 0; t < 6000; t++) {
    const i = Math.floor(r() * spots.length), j = Math.floor(r() * spots.length);
    const [a, b] = [pick[i], pick[j]];
    const was = cost(i, a) + cost(j, b);
    if (t % 3) (pick[i] = b), (pick[j] = a); else pick[i] = Math.floor(r() * photos.length);
    if (cost(i, pick[i]) + cost(j, pick[j]) > was) (pick[i] = a), (pick[j] = b);
  }
  return pick;
}
