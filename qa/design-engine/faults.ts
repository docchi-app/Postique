/* What judge.mjs measures on a drawn design. Marks: docs/team/features/design-composer-spec.md, section 2. */
import { compileDesign } from '../../src/engine/design/compile';
import { expand, layWord } from '../../src/engine/design/parts';
import { inShape } from '../../src/engine/shapes';
import { areaOf, meet, roomOf } from '../../src/engine/design/pull';
import type { Design, WordPart } from '../../src/engine/design/types';
import { analyse, refineFaces } from '../../src/engine/focus';
import { studyRecs } from '../../src/engine/luma';
import { renderFrame } from '../../src/engine/render';
import { loadSample, sampleImg } from '../../src/engine/samples';
import { defaultSeq, samplesOf, seqPages, seqText } from '../../src/engine/seq';
import { isCarousel, type Face, type Img, type PhotoInfo, type Template } from '../../src/engine/types';
import { DEFAULT_TYPE } from '../../src/engine/typestyle';
import { TEMPLATES } from '../../src/templates';
import { FACES, allFaces } from './faces';
import { draw, type Set as TextSet } from './show.ts';

const [W, H] = [36, 45];
type Rec = ReturnType<typeof studyRecs>[number];
const photoRecs = () => studyRecs().filter((r) => r.slot >= 0);
/** Only these two: large letters are the picture here, set round one photo, so it may cover 25% and not 40% (the owner's choice). */
const LETTER_LED = new Set(['d-round-again', 'd-round-again-b']);
/** This pair only is not compared (the lead's decision): the photo boxes are alike, but in Round again the lettering makes the frame, so they look nothing alike. */
const NOT_ALIKE = ['d-round-again', 'd-new-keys'];

/** The upright box, in strip units, round a box given in the photo's own units. */
function onStrip(r: Rec, x: number, y: number, w: number, h: number) {
  const at = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(([a, b]) => [r.a * a + r.c * b + r.e, r.b * a + r.d * b + r.f]);
  const [xs, ys] = [at.map((p) => p[0]), at.map((p) => p[1])];
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}
const pc = (v: number) => Math.round(v * 100) + '%';
const two = (v: number) => v.toFixed(2);
const pixels = (c: HTMLCanvasElement) => c.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, c.width, c.height).data;

/* ── Photo area ─────────────────────────────────────────────────────────────────────────────────────────── */

/** One slide on the 36 × 45 grid: which photo box is in each cell, -1 for none. */
type Mask = Int16Array;
/** The photo boxes of the last drawing, slide by slide. `slideH`: the slide's height in the drawing. */
function masks(recs: Rec[], n: number, slideH = 450): Mask[] {
  const out = Array.from({ length: n }, () => new Int16Array(W * H).fill(-1));
  recs.forEach((r, k) => {
    const det = r.a * r.d - r.b * r.c;
    for (let y = 0; y < H; y++) for (let x = 0; x < W * n; x++) {
      const [X, Y] = [(x + 0.5) * 10 - r.e, ((y + 0.5) * slideH) / H - r.f];
      const [u, v] = [(r.d * X - r.c * Y) / det, (r.a * Y - r.b * X) / det];
      if (inShape(r.shape, (u - r.bx) / r.bw, (v - r.by) / r.bh)) out[Math.floor(x / W)][y * W + (x % W)] = k;
    }
  });
  return out;
}

type Shape = { area: Uint8Array; edge: Uint8Array };
/** A slide's photo area and its outlines; undefined for a slide with no photo. */
function shapeOf(m: Mask, mirror = false): Shape | undefined {
  if (m.every((v) => v < 0)) return undefined;
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? -1 : m[y * W + (mirror ? W - 1 - x : x)]);
  const [area, edge] = [new Uint8Array(W * H), new Uint8Array(W * H)];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = at(x, y);
    if (v < 0) continue;
    area[y * W + x] = 1;
    edge[y * W + x] = at(x - 1, y) !== v || at(x + 1, y) !== v || at(x, y - 1) !== v || at(x, y + 1) !== v ? 1 : 0;
  }
  return { area, edge };
}
/** 1 − shared ÷ joined. */
function apart(a: Uint8Array, b: Uint8Array) {
  let [both, any] = [0, 0];
  for (let i = 0; i < a.length; i++) { both += a[i] & b[i]; any += a[i] | b[i]; }
  return any ? 1 - both / any : 0;
}
const slideDiff = (a: Shape, b: Shape) => (apart(a.area, b.area) + apart(a.edge, b.edge)) / 2;
const shapes = (ms: Mask[], mirror = false) => ms.map((m) => shapeOf(m, mirror)).filter((s): s is Shape => !!s);
function distance(a: Shape[], b: Shape[]) {
  return a.length && b.length ? a.reduce((sum, s) => sum + Math.min(...b.map((o) => slideDiff(s, o))), 0) / a.length : 1;
}

/** The photo area of a carousel template, drawn with stand-in pictures (only the boxes matter). */
function templateMasks(t: Template): Mask[] {
  const seq = t.seq && defaultSeq(t.seq);
  const ids = seq ? samplesOf(t, seq) : t.samples;
  const n = seq ? seqPages(t.seq!, seq) : (t.pages ?? 3);
  const slideH = t.seq?.slideH ?? 450;
  const c = document.createElement('canvas');
  [c.width, c.height] = [360 * n, slideH];
  const text = seq ? seqText(t, seq, 'en') : Object.fromEntries(t.fields.map((f) => [f.key, f.value]));
  renderFrame(c, { template: t, photos: ids.map((s) => sampleImg(s, 'thumb')), text, accent: t.accents[0], watermark: false, type: DEFAULT_TYPE, seq } as never, 9);
  return masks(photoRecs(), n, slideH);
}

/** `others`: designs outside the app to compare with as well (kept, this batch, dropped). */
async function lookalike(d: Design, mine: Mask[], others: Design[]) {
  const a = shapes(mine);
  const list = [...TEMPLATES.filter(isCarousel), ...others.map(compileDesign)].filter((t) => t.id !== d.id && !(NOT_ALIKE.includes(t.id) && NOT_ALIKE.includes(d.id)));
  let near = { id: 'nothing', d: 1 };
  let count = 0;
  for (const t of list) {
    const ms = templateMasks(t);
    count++;
    const dist = Math.min(distance(a, shapes(ms)), distance(a, shapes(ms, true)));
    if (dist < near.d) near = { id: t.id, d: dist };
  }
  return { ...near, count };
}

async function shapeRules(d: Design, others: Design[], fail: string[], warn: string[], notes: string[]) {
  const { n } = await draw(compileDesign(d), 'en', 1);
  const recs = photoRecs();
  const ms = masks(recs, n);
  const joins = new Set<number>();
  let thinnest = 1;
  recs.forEach((r) => {
    const b = onStrip(r, r.bx, r.by, r.bw, r.bh);
    for (let j = 1; j < n; j++) if (b.x0 < j * 360 - 12 && b.x1 > j * 360 + 12) joins.add(j);
    const thin = Math.min(r.bw, r.bh) / Math.max(r.bw, r.bh);
    thinnest = Math.min(thinnest, thin);
    if (thin < 0.28) fail.push(`Sliver crop: slide ${Math.floor((b.x0 + b.x1) / 720) + 1} has a photo spot too thin for a photo (${two(thin)}, at least 0.28).`);
  });
  let [big, deadest] = [0, 0];
  ms.forEach((m, s) => {
    let [on, dead] = [0, 0];
    const run = new Int16Array(W);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) { const p = m[y * W + x] >= 0; on += p ? 1 : 0; run[x] = p ? 0 : run[x] + 1; }
      for (let x = 0; x < W; x++) for (let z = x, h = run[x]; z < W && h; z++) { h = Math.min(h, run[z]); dead = Math.max(dead, h * (z - x + 1)); }
    }
    big = Math.max(big, on / (W * H));
    deadest = Math.max(deadest, dead / (W * H));
    if (dead / (W * H) > 0.85) fail.push(`Dead slide: ${pc(dead / (W * H))} of slide ${s + 1} is one empty area with no photo (at most 85%).`);
  });
  const least = LETTER_LED.has(d.id) ? 0.25 : 0.4;
  if (big < least) fail.push(`Nothing big: photos cover at most ${pc(big)} of any slide (at least ${pc(least)} on one).`);
  if (n > 1 && !joins.size) fail.push('No reason to swipe: no photo crosses a join.');

  // Same slide again: the largest set of slides whose outlines match one of them.
  const all = ms.map((m) => shapeOf(m));
  let alike: number[] = [];
  all.forEach((a) => {
    if (!a) return;
    const same = all.flatMap((b, j) => (b && apart(a.edge, b.edge) < 0.1 ? [j + 1] : []));
    if (same.length > alike.length) alike = same;
  });
  if (alike.length >= 3) fail.push(`Same slide again: slides ${alike.join(', ')} have the same photo outlines (${alike.length} alike, at most 2).`);

  const near = await lookalike(d, ms, others);
  const line = `"${near.id}" at distance ${two(near.d)} (${near.count} compared)`;
  if (near.d < 0.5) fail.push(`Lookalike: too like ${line}; at least 0.50.`);
  else if (near.d < 0.6) warn.push(`Lookalike, for the AI look: close to ${line}.`);
  notes.push(`measured: thinnest spot ${two(thinnest)}, biggest photo ${pc(big)}, emptiest ${pc(deadest)}, joins crossed ${joins.size}, slides alike ${alike.length}, nearest ${near.id} ${two(near.d)} of ${near.count} compared`);
}

/* ── Words ──────────────────────────────────────────────────────────────────────────────────────────────── */

const wordsOf = (d: Design) => d.slides.flatMap((s, i) => expand(s.parts).filter((p): p is WordPart => p.kind === 'word').map((w) => ({ w, i })));
/** The same design with every word in one colour. */
const inked = (d: Design, col: string): Design => ({ ...d, slides: d.slides.map((s) => ({ parts: s.parts.map((p) => (p.kind === 'word' ? { ...p, col } : p)) })) });
/** Which pixels of the strip are letters, however faint the design's own colour: black words against white words. */
async function letters(d: Design, set: TextSet, k: number) {
  const A = pixels((await draw(compileDesign(inked(d, '#000000')), set, k)).c);
  const B = pixels((await draw(compileDesign(inked(d, '#ffffff')), set, k)).c);
  const m = new Uint8Array(A.length / 4);
  for (let i = 0; i < m.length; i++) m[i] = Math.abs(A[i * 4] - B[i * 4]) + Math.abs(A[i * 4 + 1] - B[i * 4 + 1]) + Math.abs(A[i * 4 + 2] - B[i * 4 + 2]) > 600 ? 1 : 0;
  return m;
}
const lin = Array.from({ length: 256 }, (_, v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
const lum = (p: Uint8ClampedArray, i: number) => 0.2126 * lin[p[i]] + 0.7152 * lin[p[i + 1]] + 0.0722 * lin[p[i + 2]];

async function contrast(d: Design, fail: string[], notes: string[]) {
  const k = 2;
  const worst = new Map<string, { r: number; set: TextSet }>();
  for (const set of ['en', 'hindi', 'plain'] as const) {
    const t = compileDesign(d);
    const { c } = await draw(t, set, k);
    const [A, B, mask] = [pixels(c), pixels((await draw(t, set, k, undefined, undefined, true)).c), await letters(d, set, k)];
    for (const { w, i } of wordsOf(d)) {
      const room = roomOf(w);
      const spare = w.size * 0.4 + Math.abs(Math.sin(w.rot ?? 0)) * w.w;
      const ratios: number[] = [];
      const [x0, x1] = [Math.max(0, Math.floor((i * 360 + room.x0 - 4) * k)), Math.min(c.width, Math.ceil((i * 360 + room.x1 + 4) * k))];
      for (let y = Math.max(0, Math.floor((room.y0 - spare) * k)); y < Math.min(c.height, Math.ceil((room.y1 + spare) * k)); y++)
        for (let x = x0; x < x1; x++) {
          if (!mask[y * c.width + x]) continue;
          const q = (y * c.width + x) * 4;
          const [a, b] = [lum(A, q), lum(B, q)];
          ratios.push((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05));
        }
      if (ratios.length < 20) continue;
      const r = ratios.sort((a, b) => a - b)[Math.floor(ratios.length / 5)];
      const name = `slide ${i + 1} "${w.key}"`;
      if (!worst.has(name) || r < worst.get(name)!.r) worst.set(name, { r, set });
    }
  }
  for (const [name, { r, set }] of worst) if (r < 2.8) fail.push(`Weak contrast: ${name} (${set}) reaches ${two(r)} on its worst fifth (at least 2.8).`);
  if (worst.size) notes.push(`measured: weakest word contrast ${two(Math.min(...[...worst.values()].map((v) => v.r)))}`);
}

/** The text made 1.6× as long, out of its own words. */
function stretched(s: string) {
  const words = s.split(/\s+/);
  let out = s;
  for (let i = 0; out.length < s.length * 1.6; i++) out += ' ' + words[i % words.length];
  return out;
}
function hindi(d: Design, fail: string[], notes: string[]) {
  const ctx = document.createElement('canvas').getContext('2d')!;
  let smallest = 1;
  for (const { w, i } of wordsOf(d)) {
    const s = w.text.hindi;
    if (!s) { fail.push(`Long Hindi: slide ${i + 1} "${w.key}" has no Hindi words.`); continue; }
    const { l, cut } = layWord(ctx, w, s);
    const share = l.size / w.size;
    smallest = Math.min(smallest, share);
    if (cut) fail.push(`Long Hindi: slide ${i + 1} "${w.key}" does not fit and is cut.`);
    else if (share < 0.6) fail.push(`Long Hindi: slide ${i + 1} "${w.key}" shrank to ${two(share)} of its size (at least 0.60).`);
    else if (/^(title|big)/.test(w.key) && /\p{L}/u.test(s) && layWord(ctx, w, stretched(s)).cut) fail.push(`Long Hindi: slide ${i + 1} title "${w.key}" is cut when the words are 1.6× as long.`);
  }
  notes.push(`measured: smallest Hindi size ${two(smallest)} of the design's`);
}

function wordsOnJoins(d: Design, fail: string[]) {
  const parts = d.slides.map((s) => expand(s.parts));
  for (const { w, i } of wordsOf(d)) {
    const room = roomOf(w);
    if (room.x0 < -0.5 || room.x1 > 360.5) fail.push(`Word on a join: the room of slide ${i + 1} "${w.key}" runs outside its slide (${Math.round(room.x0)} to ${Math.round(room.x1)}, 0 to 360).`);
    for (const j of [i - 1, i + 1]) {
      const under = (parts[j] ?? []).some((p) => {
        if (!((p.kind === 'photo' && !p.blur) || (p.kind === 'sheet' && p.over) || p.kind === 'tape')) return false;
        const a = areaOf(p);
        return meet(room, { ...a, x0: a.x0 + (j - i) * 360, x1: a.x1 + (j - i) * 360 }) > 4;
      });
      if (under) fail.push(`Word on a join: a print of slide ${j + 1} reaches under slide ${i + 1} "${w.key}".`);
    }
  }
}

/* ── Faces ──────────────────────────────────────────────────────────────────────────────────────────────── */

type Seen = { name: string; faces: Face[] };
/** The app's face finder on a sample photo (a copy, so the drawing itself is not changed). */
async function sampleFaces(id: string): Promise<Seen> {
  await loadSample(id, 'full', true);
  const src: Img = sampleImg(id, 'full');
  const c = document.createElement('canvas');
  [c.width, c.height] = [src.w, src.h];
  c.getContext('2d')!.drawImage(src.el, 0, 0, src.w, src.h);
  const info = { ow: src.w, oh: src.h, state: 'pending', refine: 'idle', kind: 'none', faces: [], focus: null } as PhotoInfo;
  const img = { el: c, w: src.w, h: src.h, info } as Img;
  await analyse(info, img);
  refineFaces(info, img);
  while (info.refine !== 'done') await new Promise((r) => setTimeout(r, 25));
  return { name: id, faces: info.kind === 'face' ? info.faces : [] };
}

/** Cut face, face on a join, word on a face. `set`: the faces test photos, or the design's own samples. */
async function faceRules(d: Design, set: 'faces' | 'own') {
  const t = compileDesign(d);
  const { c, n } = await draw(t, set === 'faces' ? 'faces' : 'en', 1);
  const recs = photoRecs();
  const ids = samplesOf(t, defaultSeq(t.seq!));
  const seen: Seen[] = [];
  if (set === 'own') for (const id of ids) seen.push(await sampleFaces(id));
  const of = (slot: number): Seen => (set === 'own' ? seen[slot] : { name: FACES[slot % FACES.length].id, faces: allFaces(slot % FACES.length) });
  const masksOf = [await letters(d, 'en', 1), await letters(d, 'hindi', 1)];
  const out = new Set<string>();
  for (const r of recs) {
    const { name, faces } = of(r.slot);
    const tall = Math.max(0, ...faces.map((f) => f.h));
    for (const f of faces.filter((q) => q.h >= tall * 0.5)) {
      const [x, y, w, h] = [r.x + f.x * r.w, r.y + f.y * r.h, f.w * r.w, f.h * r.h];
      const [vx, vy] = [Math.max(x, r.bx), Math.max(y, r.by)];
      const [vw, vh] = [Math.max(0, Math.min(x + w, r.bx + r.bw) - vx), Math.max(0, Math.min(y + h, r.by + r.bh) - vy)];
      const spot = onStrip(r, r.bx, r.by, r.bw, r.bh);
      const slide = (v: number) => Math.max(1, Math.min(n, Math.floor(v / 360) + 1));
      let gone = 1 - (vw * vh) / (w * h);
      if (r.shape !== 'rect') {
        let seen = 0;
        for (let i = 0; i < 400; i++) if (inShape(r.shape, (x + (((i % 20) + 0.5) / 20) * w - r.bx) / r.bw, (y + ((Math.floor(i / 20) + 0.5) / 20) * h - r.by) / r.bh)) seen++;
        gone = 1 - seen / 400;
      }
      if (gone > 0.1) out.add(`Cut face: slide ${slide((spot.x0 + spot.x1) / 2)}, ${pc(gone)} of a face in "${name}" is outside its photo spot (at most 10%).`);
      if (!vw || !vh) continue;
      const b = onStrip(r, vx, vy, vw, vh);
      for (let j = 1; j < n; j++) if (b.x0 - 10 < j * 360 && b.x1 + 10 > j * 360) out.add(`Face on a join: a face in "${name}" lies on or within 10 units of the join of slides ${j} and ${j + 1}.`);
      for (const mask of masksOf) {
        let hit = 0;
        for (let Y = Math.max(0, Math.floor(b.y0)); Y < Math.min(450, b.y1); Y++) for (let X = Math.max(0, Math.floor(b.x0)); X < Math.min(c.width, b.x1); X++) hit += mask[Y * c.width + X];
        if (hit > 4) out.add(`Word on a face: slide ${slide((b.x0 + b.x1) / 2)}, letters cover a face in "${name}".`);
      }
    }
  }
  return [...out];
}

/** `fail` rejects the design; `faces` are the face faults with the faces test photos. */
export async function judge(d: Design, others: Design[] = []) {
  const [fail, warn, notes]: string[][] = [[], [], []];
  await shapeRules(d, others, fail, warn, notes);
  await contrast(d, fail, notes);
  hindi(d, fail, notes);
  wordsOnJoins(d, fail);
  fail.push(...(await faceRules(d, 'own')).map((l) => l.replace(':', ' (own samples):')));
  return { fail, warn, notes, faces: await faceRules(d, 'faces') };
}
