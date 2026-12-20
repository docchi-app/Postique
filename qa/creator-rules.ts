/*
 * The Creator checker's rules: design/business-templates `_renderer/check.js` + `draw.js check()` (D-A4 fix pass) run 1:1 over what a template logged
 * with markLog (src/creator/marks.ts). Page-side module: qa/creator-check.mjs imports it into Chromium.
 *
 *  1. 26 px floor at 1080 (text ≥ 25.9)            4. text on a photo needs its own opaque pill or a designed shade
 *  2. text inside the safe zone of the format       5. text covered by a later opaque box
 *  3. text never on text (ink boxes overlap ≤ 3 px) 6. exactly one loud element per frame (per slide)
 *  0. something was logged at all, and the signature mark (logo) is there
 *  7. brand-deal label: cap height ≥ 39.5 px, ≥ 24 px clear of every photo      8. no text that did not fit (fitText 'long')
 */
import type { Fmt, Mark } from '../src/creator/contract';

export type Verdict = { pass: boolean; minPx: number; loud: number[]; texts: number; fails: string[] };

const SLIDE = 1080;
type Zone = { x0: number; x1: number; y0: number; y1: number; reel?: boolean };
const zoneOf = (fmt: Fmt): Zone => (fmt === 'feed45' ? { x0: 66, x1: 1014, y0: 56, y1: 1294 } : fmt === 'reel916' ? { x0: 66, x1: 1014, y0: 230, y1: 1482, reel: true } : { x0: 66, x1: 1014, y0: 250, y1: 1670 });

const gx = (a: Mark, b: Mark) => Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w));
const gy = (a: Mark, b: Mark) => Math.max(b.y - (a.y + a.h), a.y - (b.y + b.h));
const inter = (a: Mark, b: Mark) => ({ x0: Math.max(a.x, b.x), x1: Math.min(a.x + a.w, b.x + b.w), y0: Math.max(a.y, b.y), y1: Math.min(a.y + a.h, b.y + b.h) });

let scratch: CanvasRenderingContext2D | null = null;
const inShape = (p: Mark, x: number, y: number) => (p.shape ? (scratch ??= document.createElement('canvas').getContext('2d')!).isPointInPath(p.shape, x, y) : x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h);

/** `slack` widens the safe zone by that many px (mid-motion samples: a rising part travels up to 16 px (M1 `soft`)). */
export function checkMarks(marks: Mark[], fmt: Fmt, slides = 1, slack = 0): Verdict {
  const fails: string[] = [];
  const z0 = zoneOf(fmt);
  const z = { ...z0, x0: z0.x0 - slack, x1: z0.x1 + slack, y0: z0.y0 - slack, y1: z0.y1 + slack };
  const slideOf = (m: Mark) => Math.min(slides - 1, Math.max(0, Math.floor((m.x + m.w / 2) / SLIDE)));
  const texts = marks.filter((m) => m.kind === 'text' && m.w > 0);
  let minPx = 999;
  // A post with no logged text at all means the template does not call markLog (drawText/markText): the other rules would pass on nothing.
  if (!texts.length) fails.push('nothing logged: the template does not log its text (marks.ts)');
  const nm = (m: Mark) => (m.text ?? m.tag ?? m.kind).slice(0, 24);
  for (const t of texts) {
    if (t.px! < minPx) minPx = t.px!;
    if (t.px! < 25.9) fails.push(`floor ${t.px!.toFixed(1)} px: ${nm(t)}`);
    const ox = slideOf(t) * SLIDE;
    const [x0, x1, y0, y1] = [t.x - ox, t.x + t.w - ox, t.y, t.y + t.h];
    let out = x0 < z.x0 - 2 || x1 > z.x1 + 2 || y0 < z.y0 - 2 || y1 > z.y1 + 2;
    if (z.reel && y1 > 730 && x1 > 906 + 2) out = true;
    if (out) fails.push(`unsafe ${nm(t)} [${x0 | 0},${y0 | 0},${x1 | 0},${y1 | 0}]`);
  }
  const logos = marks.filter((m) => m.kind === 'logo');
  // The shop's signature mark (Design DA M5) is part of every post's wordmark: at least one per post, and it obeys the text rules (safe zone, not on text, not on a photo).
  if (!logos.length) fails.push('signature missing: no logo mark logged (drawSignature + signatureMark)');
  for (const l of logos) {
    const ox = slideOf(l) * SLIDE;
    if (l.x - ox < z.x0 - 2 || l.x + l.w - ox > z.x1 + 2 || l.y < z.y0 - 2 || l.y + l.h > z.y1 + 2) fails.push(`unsafe signature [${(l.x - ox) | 0},${l.y | 0}]`);
  }
  const flat = [...texts.filter((t) => !t.ring), ...logos];
  const seen = new Set<string>();
  for (let i = 0; i < flat.length; i++)
    for (let j = i + 1; j < flat.length; j++) {
      const a = flat[i];
      const b = flat[j];
      const q = inter(a, b);
      if (q.x1 - q.x0 > 3 && q.y1 - q.y0 > 3) {
        const k = nm(a) + '|' + nm(b);
        if (!seen.has(k)) (seen.add(k), fails.push(`text on text: ${nm(a)} x ${nm(b)}`));
      }
    }
  const photos = marks.filter((m) => m.kind === 'photo');
  for (const t of flat) {
    if (t.pill) continue;
    for (const p of photos) {
      const q = inter(t, p);
      if (q.x1 - q.x0 < 3 || q.y1 - q.y0 < 3) continue;
      let hit = 0;
      for (let ix = 0; ix < 9; ix++) for (let iy = 0; iy < 5; iy++) if (inShape(p, q.x0 + ((q.x1 - q.x0) * (ix + 0.5)) / 9, q.y0 + ((q.y1 - q.y0) * (iy + 0.5)) / 5)) hit++;
      if (hit >= 2) {
        fails.push(`text on photo: ${nm(t)}`);
        break;
      }
    }
  }
  // Covered: a text logged BEFORE an opaque box (a pill / card / label painted later) that overlaps it.
  marks.forEach((t, i) => {
    if (t.kind !== 'text' || t.ring || t.w <= 0) return;
    for (let j = i + 1; j < marks.length; j++) {
      const o = marks[j];
      if (o.kind !== 'opaque' && o.kind !== 'label') continue;
      const q = inter(t, o);
      if (q.x1 - q.x0 > 3 && q.y1 - q.y0 > 3) {
        fails.push(`covered: ${nm(t)}`);
        break;
      }
    }
  });
  const loud: number[] = Array(slides).fill(0);
  marks.forEach((m) => m.loud && loud[slideOf(m)]++);
  loud.forEach((n, i) => n !== 1 && fails.push(`loud things on slide ${i + 1}: ${n} (must be exactly 1)`));
  for (const l of marks.filter((m) => m.kind === 'label')) {
    if ((l.px ?? 0) < 39.5) fails.push(`label cap height ${(l.px ?? 0).toFixed(1)}`);
    for (const p of photos) if (Math.max(gx(l, p), gy(l, p)) < 23.5) fails.push(`label gap ${Math.round(Math.max(gx(l, p), gy(l, p)))}`);
  }
  marks.filter((m) => m.kind === 'fit').forEach((m) => fails.push(`does not fit: ${m.tag}${m.text ? ' ' + m.text.slice(0, 24) : ''}`));
  return { pass: !fails.length, texts: texts.length, minPx: texts.length ? Math.round(minPx * 10) / 10 : 0, loud, fails: [...new Set(fails)] };
}
