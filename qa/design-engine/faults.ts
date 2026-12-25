/* What judge.mjs measures on a drawn design. Marks: docs/team/features/design-composer-spec.md, section 2. */
import { compileDesign } from '../../src/engine/design/compile';
import { expand, isWhite, layWord, pictureOf } from '../../src/engine/design/parts';
import { inShape } from '../../src/engine/shapes';
import { areaOf, meet, roomOf } from '../../src/engine/design/pull';
import { renderSlide } from '../../src/engine/design/slide';
import type { Design, FreePart, PhotoPart, WordPart } from '../../src/engine/design/types';
import LIVE from './live.json';
import { LIVE as SHIPPED } from '../../src/templates/designs';
import { analyse, refineFaces } from '../../src/engine/focus';
import { studyRecs } from '../../src/engine/luma';
import { renderFrame } from '../../src/engine/render';
import { loadSample, sampleImg } from '../../src/engine/samples';
import { defaultSeq, samplesOf, seqOfLength, seqPages, seqText } from '../../src/engine/seq';
import { isCarousel, type Face, type Img, type PhotoInfo, type Template } from '../../src/engine/types';
import { DEFAULT_TYPE } from '../../src/engine/typestyle';
import { TEMPLATES } from '../../src/templates';
import { FACES, allFaces, facePhotos } from './faces';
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
const drawn = new Map<string, Mask[]>();
function templateMasks(t: Template): Mask[] {
  if (!drawn.has(t.id)) drawn.set(t.id, drawMasks(t));
  return drawn.get(t.id)!;
}
function drawMasks(t: Template): Mask[] {
  const { n, slideH } = drawThumbs(t);
  return masks(photoRecs(), n, slideH);
}
function drawThumbs(t: Template) {
  const seq = t.seq && defaultSeq(t.seq);
  const ids = seq ? samplesOf(t, seq) : t.samples;
  const n = seq ? seqPages(t.seq!, seq) : (t.pages ?? 3);
  const slideH = t.seq?.slideH ?? 450;
  const c = document.createElement('canvas');
  [c.width, c.height] = [360 * n, slideH];
  const text = seq ? seqText(t, seq, 'en') : Object.fromEntries(t.fields.map((f) => [f.key, f.value]));
  renderFrame(c, { template: t, photos: ids.map((s) => sampleImg(s, 'thumb')), text, accent: t.accents[0], watermark: false, type: DEFAULT_TYPE, seq } as never, 9);
  return { c, n, slideH };
}

/** `others`: designs outside the app to compare with as well (kept, this batch, dropped). */
async function lookalike(d: Design, mine: Mask[], others: Design[]) {
  const a = shapes(mine);
  const list = [...TEMPLATES.filter(isCarousel), ...others.map(compileDesign)].filter((t) => t.id !== d.id && !(NOT_ALIKE.includes(t.id) && NOT_ALIKE.includes(d.id)));
  let near = { id: 'nothing', d: 1 };
  // The older w3-* and w5-* carousels are code: only their boxes can be read, so they are judged by boxes alone.
  let old = { id: 'nothing', d: 1 };
  let [count, olds] = [0, 0];
  for (const t of list) {
    const ms = templateMasks(t);
    count++;
    const dist = Math.min(distance(a, shapes(ms)), distance(a, shapes(ms, true)));
    if (dist < near.d) near = { id: t.id, d: dist };
    if (!/^w[35]-/.test(t.id)) continue;
    olds++;
    if (dist < old.d) old = { id: t.id, d: dist };
  }
  return { ...near, count, old, olds };
}

/* The five things two designs are compared by: photo boxes (by distance), ground kind, thread kind, type set, word places. */
const groundKind = (d: New) => d.ground?.kind ?? d.surface ?? (d.fibres === false ? 'flat' : 'paper');
const typeSet = (d: Design) => [...new Set(wordsOf(d).map(({ w }) => `${w.face} ${w.size >= 40 ? 'big' : w.size > 16 ? 'mid' : 'small'}`))].sort().join();
const places = (d: Design) => new Set(wordsOf(d).map(({ w, i }) => `${Math.min(i, 2)}:${Math.round(w.x / 120)}:${Math.round(w.y / 90)}`));
function shared(a: Set<string>, b: Set<string>) {
  const both = [...a].filter((v) => b.has(v)).length;
  return a.size || b.size ? both / (a.size + b.size - both) : 1;
}
/** Data designs only: a code carousel has no ground, thread or word list to read. */
async function fiveThings(d: Design, mine: Mask[], others: Design[]) {
  const a = shapes(mine);
  const out = { fail: [] as string[], warn: [] as string[] };
  // The app's own designs as data, beside this batch.
  for (const o of new Map([...(SHIPPED as Design[]), ...others].map((x) => [x.id, x])).values()) {
    if (o.id === d.id || (NOT_ALIKE.includes(o.id) && NOT_ALIKE.includes(d.id))) continue;
    const ms = templateMasks(compileDesign(o));
    const same = {
      'photo boxes': Math.min(distance(a, shapes(ms)), distance(a, shapes(ms, true))) < 0.5,
      'ground kind': groundKind(d) === groundKind(o),
      'thread kind': (d as New).thread?.kind === (o as New).thread?.kind,
      'type set': typeSet(d) === typeSet(o),
      'word places': shared(places(d), places(o)) >= 0.6,
    };
    const alike = Object.entries(same).filter(([, v]) => v).map(([k]) => k);
    if (alike.length >= 4) out.fail.push(`Lookalike: ${alike.length} of 5 things are like "${o.id}" (${alike.join(', ')}); at most 3.`);
    else if (same['photo boxes'] && !same['ground kind']) out.warn.push(`Lookalike, for the AI look: the photo boxes of "${o.id}" on another ground.`);
  }
  return out;
}

async function shapeRules(d: Design, others: Design[], fail: string[], warn: string[], notes: string[], isNew: boolean) {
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
  // A new data design that is close is judged by the five things instead.
  if (near.d < 0.5 && !(isNew && [...(SHIPPED as Design[]), ...others].some((o) => o.id === near.id))) fail.push(`Lookalike: too like ${line}; at least 0.50.`);
  else if (near.d < 0.6) warn.push(`Lookalike, for the AI look: close to ${line}.`);
  // A close data design must not hide a close older carousel behind it.
  if (isNew && near.old.d < 0.5 && near.old.id !== near.id) fail.push(`Lookalike: too like "${near.old.id}" at distance ${two(near.old.d)}; at least 0.50.`);
  notes.push(`measured: nearest of ${near.olds} older w3/w5 carousels is ${near.old.id} ${two(near.old.d)}`);
  const five = await fiveThings(d, ms, others);
  if (isNew) warn.push(...five.warn);
  notes.push(`measured: thinnest spot ${two(thinnest)}, biggest photo ${pc(big)}, emptiest ${pc(deadest)}, joins crossed ${joins.size}, slides alike ${alike.length}, nearest ${near.id} ${two(near.d)} of ${near.count} compared`);
  return five.fail;
}

/* ── Words ──────────────────────────────────────────────────────────────────────────────────────────────── */

const hasHindi = (d: Design) => d.slides.some((s) => expand(s.parts).some((p) => p.kind === 'word' && !!p.text.hindi));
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
  for (const set of (hasHindi(d) ? ['en', 'hindi', 'plain'] : ['en', 'plain']) as TextSet[]) {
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
  if (!hasHindi(d)) return;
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
  const masksOf = [await letters(d, 'en', 1), ...(hasHindi(d) ? [await letters(d, 'hindi', 1)] : [])];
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

/**
 * Every test photo in turn in each spot that crosses a join: how many still have a face on the join.
 * Reported, not judged: the app moves most faces off a join by itself, and 1 to 4 of 24 stay on one in most live designs too.
 */
async function facesOnJoins(d: Design) {
  const t = compileDesign(d);
  const bad = new Map<number, Set<string>>();
  const seq = defaultSeq(t.seq!);
  const spots = samplesOf(t, seq).length;
  for (let from = 0; from < FACES.length; from++) {
    const photos = await facePhotos(spots, (ph) => ({ template: t, photos: ph, text: seqText(t, seq, 'en'), accent: t.accents[0], watermark: false, type: DEFAULT_TYPE, seq }) as never, from);
    const { n } = await draw(t, 'faces', 1, seq, photos);
    for (const r of photoRecs()) {
      const k = (r.slot + from) % FACES.length;
      const faces = allFaces(k);
      const tall = Math.max(0, ...faces.map((f) => f.h));
      for (const f of faces.filter((q) => q.h >= tall * 0.5)) {
        const [x0, y0] = [Math.max(r.x + f.x * r.w, r.bx), Math.max(r.y + f.y * r.h, r.by)];
        const [w, h] = [Math.min(r.x + (f.x + f.w) * r.w, r.bx + r.bw) - x0, Math.min(r.y + (f.y + f.h) * r.h, r.by + r.bh) - y0];
        if (w <= 0 || h <= 0) continue;
        const b = onStrip(r, x0, y0, w, h);
        for (let j = 1; j < n; j++) if (b.x0 < j * 360 && b.x1 > j * 360) bad.set(j, (bad.get(j) ?? new Set()).add(FACES[k].id));
      }
    }
  }
  return [...bad].map(([j, ids]) => ({ j, ids: [...ids] }));
}

/* ── Studio rules: new designs only (design-thinking spec, L4, G7, G8; study B6) ─────────────────────────── */

/** Read as optional: src/engine/design builds these. */
type New = Design & {
  ground?: { kind: string; bands?: { y: number; h: number }[] };
  thread?: { kind: string; points: [number, number][] };
};
type Ink = { x0: number; y0: number; x1: number; y1: number };
type Item = Ink & { p: FreePart; i: number };

const gapOf = (a: Ink, b: Ink) => Math.hypot(Math.max(0, a.x0 - b.x1, b.x0 - a.x1), Math.max(0, a.y0 - b.y1, b.y0 - a.y1));
const deg = (r?: number) => ((r ?? 0) * 180) / Math.PI;
const straight = (p: FreePart) => 'w' in p && Math.abs(deg((p as PhotoPart).rot)) < 0.05;

/** The largest photo of each slide, as a share of it. */
const shareOf = (ms: Mask[]) => ms.map((m) => {
  const count = new Map<number, number>();
  m.forEach((k) => k >= 0 && count.set(k, (count.get(k) ?? 0) + 1));
  return Math.max(0, ...count.values()) / (W * H);
});
function paceFaults(share: number[]) {
  return share.slice(1).flatMap((b, i) => {
    const a = share[i];
    return a && b && Math.max(a, b) / Math.min(a, b) < 1.5 ? [`Pace: the largest photo of slides ${i + 1} and ${i + 2} is ${pc(a)} and ${pc(b)} (changes 1.5 times).`] : [];
  });
}
function captionFault(name: string, size: number, b: Ink, photos: Ink[]) {
  const gaps = photos.map((e) => gapOf(b, e)).sort((x, y) => x - y);
  if (size > 20 || !(gaps[0] > 0 && gaps[0] <= 40)) return [];
  if (gaps[0] < 7 || gaps[0] > 15) return [`Caption: ${name} is ${Math.round(gaps[0])} px from its photo (8 to 14).`];
  return gaps[1] !== undefined && gaps[1] < gaps[0] * 2 ? [`Caption: ${name} is ${Math.round(gaps[1])} px from the next photo (at least twice its ${Math.round(gaps[0])}).`] : [];
}
/** `end`: the width the joins repeat over. */
function edgeFault(name: string, e: Ink, end: number, h = 450) {
  const dx = [e.x0, e.x1].map((v) => Math.abs(v - Math.round(v / 360) * 360));
  const close = [...dx, e.y0, h - e.y1].find((v) => v > 1 && v < 11.5);
  return close === undefined ? [] : [`Margins: ${name} stops ${Math.round(close)} px from an edge or join (cross it, or stay 12 clear).`];
}

/** A line that ends at the right edge and goes on at the same height on the next slide (a horizon, a border). */
const runsOn = (a: FreePart[], b: FreePart[]) => a.some((p) => p.kind === 'line' && b.some((q) => {
  if (q.kind !== 'line') return false;
  const [end, start] = [p.x1 > p.x2 ? [p.x1, p.y1] : [p.x2, p.y2], q.x1 < q.x2 ? [q.x1, q.y1] : [q.x2, q.y2]];
  return end[0] >= 359.5 && start[0] <= 0.5 && Math.abs(end[1] - start[1]) < 1;
}));

/** The box round each word's drawn letters, in its slide's units. */
async function inkOf(d: Design) {
  const mask = await letters(d, 'en', 1);
  const width = mask.length / 450;
  return wordsOf(d).map(({ w, i }) => {
    const room = roomOf(w);
    const spare = w.size * 0.4 + Math.abs(Math.sin(w.rot ?? 0)) * w.w;
    const b = { x0: 1e4, y0: 1e4, x1: -1e4, y1: -1e4 };
    for (let y = Math.max(0, Math.floor(room.y0 - spare)); y < Math.min(450, Math.ceil(room.y1 + spare)); y++)
      for (let x = Math.max(0, Math.floor(i * 360 + room.x0 - 4)); x < Math.min(width, Math.ceil(i * 360 + room.x1 + 4)); x++)
        if (mask[y * width + x]) [b.x0, b.y0, b.x1, b.y1] = [Math.min(b.x0, x - i * 360), Math.min(b.y0, y), Math.max(b.x1, x + 1 - i * 360), Math.max(b.y1, y + 1)];
    return { w, i, b };
  }).filter((e) => e.b.x1 > e.b.x0);
}

/** Pixels that differ between each slide drawn alone (as it is saved) and the same slide in the strip. */
async function drift(d: Design, fail: string[]) {
  const th = (d as New).thread;
  if (th) {
    const [a, z] = [th.points[0], th.points[th.points.length - 1]];
    if (a[0] !== 0 || z[0] !== 360 || a[1] !== z[1]) fail.push(`Join drift: the thread starts at ${a.join(',')} and ends at ${z.join(',')}; it must run from x 0 to 360 and meet itself (0 px).`);
  }
  if (d.slides.length < 3) return;
  const t = compileDesign(d);
  for (const seq of [defaultSeq(t.seq!), seqOfLength(t.seq!, d.slides.length)]) {
    const { c, n, input } = await draw(t, 'en', 1, seq);
    const one = document.createElement('canvas');
    [one.width, one.height] = [360, 450];
    for (let i = 0; i < n; i++) {
      renderSlide(one, input as never, i);
      const [A, B] = [pixels(one), c.getContext('2d')!.getImageData(i * 360, 0, 360, 450).data];
      let m = 0;
      for (let q = 0; q < A.length; q += 4) if (Math.max(Math.abs(A[q] - B[q]), Math.abs(A[q + 1] - B[q + 1]), Math.abs(A[q + 2] - B[q + 2])) > 32) m++;
      if (m > 100) return void fail.push(`Join drift: with ${n} slides, ${m} pixels of slide ${i + 1} drawn alone differ from the strip (at most 100).`);
    }
  }
}

/** `batch`: the other designs of this proof set, for the white-edge count. */
async function studio(d: New, batch: Design[] = []) {
  const fail: string[] = [];
  const parts = d.slides.map((s) => expand(s.parts));
  const ink = await inkOf(d);
  const { n } = await draw(compileDesign(d), 'en', 1);
  const recs = photoRecs();
  const ms = masks(recs, n);
  const big = (p: FreePart): p is PhotoPart => p.kind === 'photo' && !p.blur && p.same === undefined;

  // Scale (L4).
  const share = shareOf(ms);
  if (Math.max(...share) < 0.6) fail.push(`Small photos: the biggest photo fills ${pc(Math.max(...share))} of a slide (at least 60% somewhere).`);
  const areas = parts.flat().filter(big).map((p) => p.w * Math.max(0, Math.min(450, p.y + p.h) - Math.max(0, p.y)));
  const ratio = Math.max(...areas) / Math.min(...areas);
  if (areas.length > 1 && ratio < 4) fail.push(`Even photos: the largest photo is ${two(ratio)} times the smallest in area (at least 4).`);
  // Few words (D-127): photos carry the design; a slide or a whole design may have none.
  const lettered = d.slides.map((_, i) => ink.filter((e) => e.i === i).reduce((sum, e) => sum + (e.b.x1 - e.b.x0) * (e.b.y1 - e.b.y0), 0) / (360 * 450));
  lettered.forEach((v, i) => v > 0.12 && fail.push(`Wordy: the words take ${pc(v)} of slide ${i + 1} (at most 12%).`));
  const withWords = lettered.filter((v) => v > 0).length;
  if (d.slides.length > 3 && withWords > (d.slides.length * 2) / 3) fail.push(`Wordy: ${withWords} of ${d.slides.length} slides have words (at most two in three).`);
  const white = (x: Design) => x.slides.some((s) => expand(s.parts).some((p) => p.kind === 'photo' && isWhite(p)));
  const others = batch.filter((o) => o.id !== d.id && white(o));
  if (white(d) && others.length >= 2) fail.push(`White edges: white-edged prints here and in ${others.length} others of the batch (${others.map((o) => o.id).join(', ')}); at most 2 designs.`);

  parts.forEach((own, i) => {
    const at = `slide ${i + 1}`;
    const words = ink.filter((e) => e.i === i);
    const prints: Item[] = own.filter((p): p is PhotoPart => big(p)).map((p, k) => ({ ...areaOf(p), p, i: k }));
    // What lies on this slide, its neighbours' parts included.
    const near: Item[] = [-1, 0, 1].flatMap((o) => (parts[i + o] ?? []).filter(big).map((p, k) => {
      const a = areaOf(p);
      return { ...a, x0: a.x0 + o * 360, x1: a.x1 + o * 360, p: p as FreePart, i: k };
    })).filter((e) => e.x1 > 0 && e.x0 < 360);

    // B6 1: left edges.
    const lefts = [
      ...words.filter((e) => (e.w.align ?? 'left') === 'left' && !e.w.rot).map((e) => ({ x: e.w.x, name: `"${e.w.key}"`, set: undefined as number | undefined })),
      ...prints.filter((e) => straight(e.p) && e.x0 > 0.5).map((e) => ({ x: e.x0, name: `photo ${e.i + 1}`, set: (e.p as PhotoPart).set })),
    ];
    lefts.forEach((a, k) => lefts.slice(k + 1).forEach((b) => {
      const off = Math.abs(a.x - b.x);
      if (off > 0.5 && off < 12 && (a.set === undefined || a.set !== b.set)) fail.push(`Left edges: ${at}, ${a.name} and ${b.name} start ${two(off)} px apart (0, or at least 12).`);
    }));

    // B6 2: rows and columns of photos.
    for (const [same, size, from, to] of [['y0', 'y1', 'x0', 'x1'], ['x0', 'x1', 'y0', 'y1']] as const) {
      const lines = new Map<string, Item[]>();
      for (const e of prints.filter((q) => straight(q.p))) {
        const key = `${Math.round(e[same])} ${Math.round(e[size])}`;
        lines.set(key, [...(lines.get(key) ?? []), e]);
      }
      for (const g of lines.values()) {
        if (g.length < 2) continue;
        g.sort((a, b) => a[from] - b[from]);
        const gaps = g.slice(1).map((e, k) => e[from] - g[k][to]);
        if (gaps.some((v) => v < 0)) continue;
        const [lo, hi] = [Math.min(...gaps), Math.max(...gaps)];
        if (hi - lo > 1) fail.push(`Uneven gaps: ${at}, the gaps in one group are ${gaps.map((v) => Math.round(v)).join(' and ')} px (equal within 1).`);
        const box = { x0: Math.min(...g.map((e) => e.x0)), y0: Math.min(...g.map((e) => e.y0)), x1: Math.max(...g.map((e) => e.x1)), y1: Math.max(...g.map((e) => e.y1)) };
        const round = [...prints.filter((e) => !g.includes(e)), ...words.map((e) => e.b)].map((o) => gapOf(box, o)).filter((v) => v > 0);
        if (hi > 1 && round.length && Math.min(...round) < hi * 2 - 1) fail.push(`Uneven gaps: ${at}, ${Math.round(hi)} px inside a group and ${Math.round(Math.min(...round))} px round it (inside at most half).`);
      }
    }

    // B6 3: side margins, and nothing just short of an edge or a join.
    for (const { w, b } of words) {
      if (w.rot || w.align === 'center') continue;
      const m = w.align === 'right' ? 360 - w.x : w.x;
      if (m >= 12 && m <= 60 && (m < 22 || m > 26) && Math.min(b.x0, 360 - b.x1) <= 60) fail.push(`Margins: ${at} "${w.key}" stands ${two(m)} px from the side (22 to 26, or clear of it past 60).`);
    }
    const edges = [
      ...own.filter((p) => big(p) || p.kind === 'tape' || (p.kind === 'sheet' && (p.w < 360 || p.h < 450))).map((p) => ({ ...areaOf(p), name: p.kind })),
      ...words.map((e) => ({ ...e.b, name: `"${e.w.key}"` })),
    ];
    for (const e of edges) fail.push(...edgeFault(`${at}, ${e.name}`, e, 360));

    // B6 8: turns.
    const turned = own.filter((p): p is PhotoPart => (p.kind === 'photo' && !p.blur) || (p.kind === 'sheet' && !!p.over)).filter((p) => !straight(p)).sort((a, b) => a.x - b.x);
    turned.forEach((p, k) => {
      const t = Math.abs(deg(p.rot));
      if (t < 0.95 || t > 4.05) fail.push(`Turns: ${at}, a print is turned ${two(t)} degrees (1 to 4, or straight).`);
      const q = turned[k - 1];
      if (q && (q.set === undefined || q.set !== p.set) && Math.abs(deg(p.rot) - deg(q.rot)) < 0.5) fail.push(`Turns: ${at}, two neighbouring prints are turned alike (${two(deg(p.rot))} degrees).`);
    });
    for (const tape of own) {
      if (tape.kind !== 'tape') continue;
      const under = prints.map((e) => ({ e, m: meet(areaOf(tape), e) })).sort((a, b) => b.m - a.m)[0];
      if (!under?.m) continue;
      const off = (((deg(tape.rot) - deg((under.e.p as PhotoPart).rot)) % 90) + 90) % 90;
      const t = Math.min(off, 90 - off);
      if (t < 2.95 || t > 12.05) fail.push(`Turns: ${at}, tape is turned ${two(t)} degrees from its print (3 to 12).`);
    }

    // B6 11 and 12: captions, and words on one ground.
    const cards = own.filter((p) => p.kind === 'sheet' && (p.w < 360 || p.h < 450)).map((p) => areaOf(p));
    for (const { w, b } of words) {
      fail.push(...captionFault(`${at} "${w.key}"`, w.size, b, near));
      const size = (b.x1 - b.x0) * (b.y1 - b.y0);
      const half = cards.some((c) => { const on = meet(b, c) / size; return on > 0.03 && on < 0.97; })
        || (d.ground?.bands ?? []).some((q) => [q.y, q.y + q.h].some((v) => v > b.y0 + 2 && v < b.y1 - 2));
      if (half) fail.push(`Split ground: ${at} "${w.key}" lies half on a band or card and half off it.`);
    }

    // B6 13: hung things touch their line, standing things their shelf.
    for (const e of prints) {
      const p = e.p as PhotoPart & { hang?: boolean };
      if (p.hang) {
        const mid = p.x + p.w / 2;
        const x = ((mid % 360) + 360) % 360;
        const pts = d.thread?.points ?? [];
        const k = pts.findIndex((q, j) => j > 0 && x <= q[0]);
        const line = k > 0 ? pts[k - 1][1] + ((pts[k][1] - pts[k - 1][1]) * (x - pts[k - 1][0])) / (pts[k][0] - pts[k - 1][0] || 1) : undefined;
        // The drawn top of its paper, not the number in the file.
        const r = recs.find((q) => Math.abs(onStrip(q, q.bx + q.bw / 2, q.by, 0, 0).x0 - i * 360 - mid) < 8);
        const paper = r ? onStrip(r, r.bx + r.bw / 2, r.by, 0, 0).y0 - pictureOf(p).y : p.y;
        if (line === undefined) fail.push(`Not touching: ${at}, photo ${e.i + 1} hangs and there is no thread.`);
        else if (Math.abs(paper - line) > 2.5) fail.push(`Not touching: ${at}, photo ${e.i + 1} hangs ${Math.round(Math.abs(paper - line))} px off its line (0 to 2).`);
      }
      for (const q of d.ground?.bands ?? []) {
        const off = Math.abs(e.y1 - q.y);
        if (off > 0.5 && off <= 12) fail.push(`Not touching: ${at}, photo ${e.i + 1} stands ${Math.round(off)} px off the shelf at ${q.y} (0).`);
      }
    }

    // B6 15: the slide alone.
    if (!prints.length && !near.length && !words.length) fail.push(`Slide alone: ${at} shows no photo and no word.`);
    else if (i < d.slides.length - 1) {
      const leaves = !!d.thread || d.ground?.kind === 'photo' || d.ground?.kind === 'bands'
        || [own, parts[i + 1]].some((list, o) => list.some((p) => {
          if (p.kind === 'word' || ((p.kind === 'photo' && p.blur) || (p.kind === 'sheet' && p.w >= 360 && p.h >= 450))) return false;
          const a = areaOf(p);
          return a.x0 + o * 360 < 348 && a.x1 + o * 360 > 372;
        })) || runsOn(own, parts[i + 1]);
      if (!leaves) fail.push(`Slide alone: nothing leaves ${at} by its right edge.`);
    }
  });

  // Pace: the largest photo changes from each slide to the next.
  fail.push(...paceFaults(share));
  await drift(d, fail);
  return [...new Set(fail)];
}

const isLive = (d: Design) => d.id in LIVE;

/** Caption, Margins, Pace and Slide alone on an older carousel written in code: its photos and words as they were drawn. */
async function codeRules(id: string) {
  const t = TEMPLATES.find((x) => x.id === id);
  if (!t) throw new Error(`No carousel "${id}".`);
  const slideH = t.seq?.slideH ?? 450;
  const proto = CanvasRenderingContext2D.prototype;
  const plain = proto.fillText;
  let lines: (Ink & { text: string; size: number; canvas: HTMLCanvasElement })[] = [];
  proto.fillText = function (this: CanvasRenderingContext2D, text: string, x: number, y: number, ...rest: number[]) {
    const [m, q] = [this.measureText(text), this.getTransform()];
    const at = [-m.actualBoundingBoxLeft, m.actualBoundingBoxRight].flatMap((a) => [-m.actualBoundingBoxAscent, m.actualBoundingBoxDescent].map((b) => [q.a * (x + a) + q.c * (y + b) + q.e, q.b * (x + a) + q.d * (y + b) + q.f]));
    const [xs, ys] = [at.map((v) => v[0]), at.map((v) => v[1])];
    if (text.trim() && this.globalAlpha > 0.05) lines.push({ text, size: parseFloat(/([\d.]+)px/.exec(this.font)?.[1] ?? '0') * Math.hypot(q.a, q.b), canvas: this.canvas, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) });
    return plain.call(this, text, x, y, ...rest);
  } as typeof plain;
  let drawn;
  // Some older ones have fixed pages and cannot go through `draw`.
  if (!t.seq) await Promise.all(t.samples.map((x) => loadSample(x, 'full', true)));
  try { drawn = t.seq ? await draw(t, 'en', 1) : drawThumbs(t); } finally { proto.fillText = plain; }
  const { c, n } = drawn;
  const recs = photoRecs();
  lines = lines.filter((l) => l.canvas === c);
  // Letters and lines of one word field belong together.
  for (let i = 0; i < lines.length; i++) for (let j = i + 1; j < lines.length; j++) {
    const [a, b] = [lines[i], lines[j]];
    if (Math.abs(a.size - b.size) > 0.5 || Math.floor(a.x0 / 360) !== Math.floor(b.x0 / 360) || gapOf(a, b) > a.size * 0.6) continue;
    lines[i] = { ...a, text: a.text + ' ' + b.text, x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) };
    lines.splice(j, 1);
    j = i;
  }
  const spots = recs.map((r) => onStrip(r, r.bx, r.by, r.bw, r.bh));
  const fail: string[] = [];
  for (const l of lines) {
    const name = `slide ${Math.floor(l.x0 / 360) + 1} "${l.text.slice(0, 24)}"`;
    fail.push(...captionFault(name, l.size, l, spots), ...edgeFault(name, l, n * 360, slideH));
  }
  spots.forEach((b) => fail.push(...edgeFault(`slide ${Math.floor((b.x0 + b.x1) / 720) + 1}, photo`, b, n * 360, slideH)));
  fail.push(...paceFaults(shareOf(masks(recs, n, slideH))));
  for (let j = 1; j < n; j++) if (!spots.some((b) => b.x0 < j * 360 - 12 && b.x1 > j * 360 + 12)) fail.push(`Slide alone: no photo leaves slide ${j} by its right edge (ribbons and lines of a code carousel are not seen: look).`);
  return [...new Set(fail)];
}

/** What a live design (or an older carousel, by its id) would fail of the studio rules, for the table. */
export async function wouldFail(d: Design | string, others: Design[], joins = false) {
  if (typeof d === 'string') return codeRules(d);
  const { n } = await draw(compileDesign(d), 'en', 1);
  const five = await fiveThings(d, masks(photoRecs(), n), others);
  return [...(await studio(d)), ...five.fail, ...(joins ? await facesOnJoins(d) : []).map((e) => `Face on a join: ${e.ids.length} of ${FACES.length} at join ${e.j}`)];
}

/** `fail` rejects the design; `faces` are the face faults with the faces test photos; `later` are studio rules a live design is not failed for. */
export async function judge(d: Design, others: Design[] = [], batch: Design[] = [], old = false) {
  const [fail, warn, notes]: string[][] = [[], [], []];
  const isNew = !old && !isLive(d);
  const five = await shapeRules(d, [...others, ...batch], fail, warn, notes, isNew);
  await contrast(d, fail, notes);
  hindi(d, fail, notes);
  wordsOnJoins(d, fail);
  fail.push(...(await faceRules(d, 'own')).map((l) => l.replace(':', ' (own samples):')));
  const later = [...(await studio(d, batch)), ...five];
  if (isNew) fail.push(...later);
  return { fail, warn, notes, later: isNew ? [] : later, faces: await faceRules(d, 'faces') };
}
