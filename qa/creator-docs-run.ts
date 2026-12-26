/*
 * Page side of the doc checker (S1.5): every TemplateDoc (src/templates/creator/docs/*.json + qa/fixtures/docs/*.json) × 3 fake kits × items 1/2/3/4/10 × per-frame allowed ×
 * type pair × size × case × align × Elegant/Bold × frame × photo size × swatch × short / long names (35 EN, 41 HI), PAIRWISE-sampled (every pair of option values
 * appears in at least one drawn post), run through creator-rules.ts over what the engine logged. `full` draws the whole product (nightly / local).
 * Also: 3 sampled motion frames per post once M1 lands (hook `motionTimes`, empty today).
 */
import { markLog, JOB_IDS, type CreatorState, type CreatorType, type Fmt, type Look, type Size, type Swatch, TYPE_PAIRS, type FrameId } from '../src/creator/contract';
import { kitStore } from '../src/creator/kitStore';
import { loadCreatorFonts } from '../src/creator/fonts';
import { renderFrame, STILL_TIME, type RenderInput } from '../src/engine/render';
import { designSize, type Img, type Template } from '../src/engine/types';
import { seqOfLength, seqPages } from '../src/engine/seq';
import { compileDoc, withPerFrame } from '../src/engine/doc/compile';
import { offeredFrames } from '../src/engine/doc/frames';
import type { TemplateDoc } from '../src/engine/doc/types';
import { FAKE_KITS, LONG_NAME } from './creator-kits';
import { baPhoto, chatShot } from './fixtures/photos';
import { checkMarks } from './creator-rules';
import { frameSeconds, type MotionLevel } from '../src/engine/doc/motion';
import type { MoClock } from '../src/engine/doc/motion';
import '../src/templates/plugins/all';

void JOB_IDS;
const DOCS = Object.values({ ...import.meta.glob('../src/templates/creator/docs/*.json', { eager: true, import: 'default' }), ...import.meta.glob('./fixtures/docs/*.json', { eager: true, import: 'default' }) }) as TemplateDoc[];

/** Deterministic greedy all-pairs: rows of value indexes so that every pair of values of any two dimensions shares a row. */
export function pairwise(dims: number[], seed = 1): number[][] {
  let s = seed;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const key = (a: number, x: number, b: number, y: number) => `${a}:${x}|${b}:${y}`;
  const todo = new Set<string>();
  for (let a = 0; a < dims.length; a++) for (let b = a + 1; b < dims.length; b++) for (let x = 0; x < dims[a]; x++) for (let y = 0; y < dims[b]; y++) todo.add(key(a, x, b, y));
  const rows: number[][] = [];
  const gain = (r: number[]) => {
    let g = 0;
    for (let a = 0; a < dims.length; a++) for (let b = a + 1; b < dims.length; b++) if (todo.has(key(a, r[a], b, r[b]))) g++;
    return g;
  };
  while (todo.size) {
    let best: number[] | null = null;
    let bg = -1;
    // seed a candidate from an uncovered pair so every round makes progress
    const [first] = todo;
    const m = /^(\d+):(\d+)\|(\d+):(\d+)$/.exec(first)!;
    for (let c = 0; c < 40; c++) {
      const r = dims.map((n) => Math.floor(rnd() * n));
      r[+m[1]] = +m[2];
      r[+m[3]] = +m[4];
      const g = gain(r);
      if (g > bg) ((bg = g), (best = r));
    }
    rows.push(best!);
    for (let a = 0; a < dims.length; a++) for (let b = a + 1; b < dims.length; b++) todo.delete(key(a, best![a], b, best![b]));
  }
  return rows;
}

function photo(i: number, ow: number): Img {
  const c = document.createElement('canvas');
  c.width = 1200;
  c.height = 1500;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 1200, 1500);
  grad.addColorStop(0, ['#d9b48a', '#b98a64', '#c9a58a'][i % 3]);
  grad.addColorStop(1, '#6b4a33');
  g.fillStyle = grad;
  g.fillRect(0, 0, 1200, 1500);
  g.fillStyle = '#f1e4cf';
  g.beginPath();
  g.ellipse(600, 800, 420, 330, 0, 0, 7);
  g.fill();
  return { el: c, w: c.width, h: c.height, info: { ow, oh: Math.round(ow * 1.25), state: 'done', refine: 'none', kind: 'none', faces: [], focus: { x: 0.5, y: 0.55 } } };
}

const made = new Map<string, Img>();
/** The same photo is made once (the app keeps its shrunk copies with the photo); shrinking the same picture again for every post was nearly all of this check's time. */
const once = (k: string, make: () => Img): Img => {
  if (!made.has(k)) made.set(k, make());
  return made.get(k)!;
};

const NAMES = {
  en: ['Dark chocolate truffle', 'Gulkand pista tart', 'Red velvet slice', 'Lotus Biscoff jar', 'Walnut brownie box', 'Orange poppyseed loaf', 'Banana walnut loaf', 'Marble tea cake', 'Brown butter cookies', 'Fudge brownies'],
  hi: ['दुल्हन मेहंदी', 'अरेबिक मेहंदी', 'हाथ की मेहंदी', 'फ़ेशियल', 'थ्रेडिंग', 'वैक्सिंग', 'हेयर स्पा', 'मैनीक्योर', 'पेडीक्योर', 'ब्लीच'],
};
const NOTES = { en: ['Baked this morning, no preservatives', 'Small batch, limited'], hi: ['आज सुबह बनी, ताज़ा', 'सीमित मात्रा'] };

const canvas = document.createElement("canvas");
/** The draw scale of a checked post (0.3) and of `creatorShot` (a picture to look at). */
const scale = { k: 0.3 };
const SHOT_K = 0.3;
void SHOT_K;
const FLOORS: CreatorType['size'][] = ['S', 'M', 'L'];

type Combo = { kit: string; items: number; per: number; pair: CreatorType['pair']; tsize: Size; upper: boolean; centre: boolean; bold: boolean; frame: FrameId; psize: Size; sw: Swatch; long: boolean };

function drawCheck(doc: TemplateDoc, base: Template, c: Combo) {
  const kit = FAKE_KITS[c.kit as 'k1'];
  const hi = kit.lang === 'hi';
  const tpl = withPerFrame(base, c.per);
  const reel = !base.seq; // a Reel is a story template with no seq pages: its items are b1..bn on one page
  const seq = reel ? [] : seqOfLength(base.seq!, c.items);
  const ids = reel ? Array.from({ length: c.items }, (_, i) => `b${i + 1}`) : seq.map((s) => s.id);
  const look: Look = { style: c.bold ? 'bold' : 'elegant', size: c.psize, frame: c.frame, swatch: c.sw };
  const type: CreatorType = { pair: c.pair, size: c.tsize, case: c.upper ? 'upper' : 'normal', align: c.centre ? 'centre' : 'start' };
  const state: CreatorState = { job: doc.job, fmt: doc.format as Fmt, look, type, perFrame: c.per, show: {} };
  const fixedN = doc.items.fixed ?? 0;
  // F3: a Customer love photo is a chat screenshot (red header band, blue input bar), a Before / after item is a pair of photos (before, after)
  const ow = kit.photoOw;
  const lang = hi ? 'hi' : kit.lang === 'hinglish' ? 'hinglish' : 'en';
  const plain = (i: number) => once(`photo ${i} ${ow}`, () => photo(i, ow));
  const pairOf = (i: number, after: boolean) => once(`ba ${i} ${after} ${ow}`, () => baPhoto(i, after, ow));
  const shotOf = (i: number) => (doc.job === 'cr-love' ? once(`chat ${i} ${lang} ${ow}`, () => chatShot(i, lang, ow)) : plain(i + fixedN));
  const raw = [...Array.from({ length: fixedN }, (_, i) => plain(i)), ...(doc.items.photo === 2 ? ids.flatMap((_, i) => [pairOf(i, false), pairOf(i, true)]) : doc.items.photo ? ids.map((_, i) => shotOf(i)) : [])];
  const text: Record<string, string> = {};
  // post-wide words (Offer big/title/ends/kicker, a price list heading): the doc's own placeholder lines stand in for what a person types
  for (const f of doc.fields ?? []) if (!f.optional || f.key === 'ends') text[f.key] = (f.placeholder ?? f.label)[hi ? 1 : 0];
  ids.forEach((id, i) => {
    const s = { id };
    const names = hi ? NAMES.hi : NAMES.en;
    text[`${s.id}.name`] = c.long && i === 0 ? (hi ? LONG_NAME.hi : LONG_NAME.en) : names[i % names.length];
    text[`${s.id}.price`] = ['₹1,100', '₹450 / kg', '₹90', '₹2,100'][i % 4];
    text[`${s.id}.note`] = (hi ? NOTES.hi : NOTES.en)[i % 2];
  });
  const pages = reel ? 1 : seqPages(tpl.seq!, seq, text);
  const { w, h } = designSize(tpl, undefined, reel ? undefined : pages);
  canvas.width = Math.round(w * scale.k);
  canvas.height = Math.round(h * scale.k);
  const input: RenderInput = { template: tpl, photos: raw, text, accent: tpl.accents[0], watermark: true, ...(reel ? {} : { seq }), creator: { kit, look, fmt: state.fmt, sharp: raw.map(() => kit.photoOw >= 1600), type, perFrame: c.per, show: {} } };
  markLog.marks.length = 0;
  markLog.on = true;
  try {
    renderFrame(canvas, input, STILL_TIME);
  } finally {
    markLog.on = false;
  }
  const verdict = { ...checkMarks(markLog.marks.slice(), state.fmt, pages), moved: 0 };
  const geo = (ms: typeof markLog.marks) => ms.map((m) => [m.x, m.y, m.w, m.h].map((n) => Math.round(n)).join(',')).join('|');
  const still = geo(markLog.marks);
  // M1: 3 sampled motion frames per post (frame 0 just after the signature move's impact at Bold and Lively, a later frame after the cut at Bold 0.6 s, the stamp landed): safe zones + overlap mid-motion.
  // Known, by design: while a slam/spin FLIES (scale up to 2.7x, before the impact) the stamp covers its neighbours; the rules apply from the impact on. A rising part may sit 16 px off its place (zone slack).
  const T = frameSeconds(Math.max(1, pages));
  const samples: [string, MoClock][] = [
    ['motion bold 1.12 s', { lt: 1.12, T, first: true, level: 'bold' as MotionLevel }],
    ['motion lively 1.3 s', { lt: 1.3, T, first: true, level: 'lively' as MotionLevel }],
    ['motion bold cut 0.6 s', { lt: 0.6, T, first: false, level: 'bold' as MotionLevel }],
  ];
  for (const [tag, mo] of samples) {
    const withMo: RenderInput = { ...input, creator: { ...input.creator!, mo } };
    markLog.marks.length = 0;
    markLog.on = true;
    try {
      renderFrame(canvas, withMo, mo.lt);
    } finally {
      markLog.on = false;
    }
    if (geo(markLog.marks) !== still) verdict.moved++;
    // presence rules (something logged, the signature, exactly one loud thing) belong to the settle pose: mid-entry parts are legitimately not there yet
    const v = checkMarks(markLog.marks.slice(), state.fmt, pages, 16).fails.filter((f) => !/^nothing logged|^signature missing|\(must be exactly 1\)$/.test(f) || / [2-9]\d* \(must/.test(f));
    if (v.length) {
      verdict.pass = false;
      verdict.fails = [...verdict.fails, ...v.map((f) => tag + ': ' + f)];
    }
  }
  return verdict;
}

export async function runDocs(full = false) {
  await loadCreatorFonts();
  await document.fonts.ready;
  const t0 = performance.now();
  const res: Record<string, { combos: number; pass: number; minPx: number; texts: number; moved: number }> = {};
  const fails: { where: string; fails: string[] }[] = [];
  for (const doc of DOCS) {
    const base = compileDoc(doc);
    const r = (res[doc.id] = { combos: 0, pass: 0, minPx: 999, texts: 0, moved: 0 });
    const counts = [1, 2, 3, 4, 10].filter((n) => n >= doc.items.min && n <= doc.items.max);
    const frames = doc.items.photo ? offeredFrames(doc) : [doc.frames[0]];
    const pairs = doc.type.pairs;
    const dims = { kit: Object.keys(FAKE_KITS), items: counts, per: doc.items.perPage.allowed, pair: pairs, tsize: FLOORS, case: [false, true], align: [false, true], style: [false, true], frame: frames, psize: FLOORS, sw: ['tint', 'mid', 'deep'] as Swatch[], long: [false, true] };
    const names = Object.keys(dims) as (keyof typeof dims)[];
    const sizes = names.map((k) => dims[k].length);
    const rows = full ? cartesian(sizes) : pairwise(sizes, 7);
    for (const row of rows) {
      const v = Object.fromEntries(names.map((k, i) => [k, dims[k][row[i]]])) as Record<string, never>;
      const c: Combo = { kit: v.kit, items: v.items, per: v.per, pair: v.pair, tsize: v.tsize, upper: v.case, centre: v.align, bold: v.style, frame: v.frame, psize: v.psize, sw: v.sw, long: v.long };
      await kitStore.put(FAKE_KITS[c.kit as 'k1']);
      const verdict = drawCheck(doc, base, c);
      r.combos++;
      r.texts += verdict.texts;
      r.moved += verdict.moved;
      r.minPx = Math.min(r.minPx, verdict.minPx || 999);
      if (verdict.pass) r.pass++;
      else fails.push({ where: `${doc.id} ${JSON.stringify(c)}`, fails: verdict.fails });
    }
  }
  await kitStore.del();
  return { res, fails, ms: Math.round(performance.now() - t0) };
}

function cartesian(sizes: number[]): number[][] {
  let out: number[][] = [[]];
  for (const n of sizes) out = out.flatMap((r) => Array.from({ length: n }, (_, i) => [...r, i]));
  return out;
}
void TYPE_PAIRS;
(window as unknown as { creatorCheckDocs: typeof runDocs }).creatorCheckDocs = runDocs;

/** For eyeballing: one post drawn at 1/2 size as a PNG data URL. */
export function shot(id: string, c: Combo): string {
  const doc = DOCS.find((d) => d.id === id)!;
  kitStore.put(FAKE_KITS[c.kit as 'k1']);
  const base = compileDoc(doc);
  const out = document.createElement('canvas');
  const prev = canvas.width;
  void prev;
  scale.k = 0.7;
  try {
    drawCheck(doc, base, c);
  } finally {
    scale.k = 0.3;
  }
  out.width = canvas.width;
  out.height = canvas.height;
  out.getContext('2d')!.drawImage(canvas, 0, 0);
  return out.toDataURL('image/png');
}
(window as unknown as { creatorShot: typeof shot }).creatorShot = shot;

/** S1.6 perf: p95 of `n` redraws (editor-like: same input, a new frame each time) of the engine doc at 10 items vs today's single-item Restock. */
export async function perf(n = 60) {
  await loadCreatorFonts();
  await document.fonts.ready;
  const { TEMPLATES } = await import('../src/templates');
  await kitStore.put(FAKE_KITS.k1);
  const p95 = (xs: number[]) => xs.sort((a, b) => a - b)[Math.floor(xs.length * 0.95)];
  const time = (draw: () => void) => {
    draw(); // warm: first draw builds gradients and measures
    const xs: number[] = [];
    for (let i = 0; i < n; i++) {
      const t = performance.now();
      draw();
      xs.push(performance.now() - t);
    }
    return p95(xs);
  };
  const kit = FAKE_KITS.k1;
  const restock = TEMPLATES.find((t) => t.id === 'cr-restock')!;
  const look: Look = { style: 'elegant', size: 'M', frame: 'print', swatch: 'tint' };
  const cv = document.createElement('canvas');
  const old = time(() => {
    const raw = [photo(0, 2000)];
    cv.width = 360 * 0.5;
    cv.height = 640 * 0.5;
    renderFrame(cv, { template: restock, photos: raw, text: { word: '', sub: 'Back in stock', name: 'Truffle cake', price: '1,100' }, accent: restock.accents[0], watermark: false, creator: { kit, look, fmt: 'status916', sharp: [true] } }, STILL_TIME);
  });
  const doc = DOCS.find((d) => d.id === 'engine-grid-feed45')!;
  const base = compileDoc(doc);
  const out: Record<string, number> = { restock1: Math.round(old * 10) / 10 };
  for (const per of [1, 4]) {
    const tpl = withPerFrame(base, per);
    const seq = seqOfLength(base.seq!, 10);
    const raw = seq.map((_, i) => photo(i, 2000));
    const text: Record<string, string> = {};
    seq.forEach((s, i) => ((text[`${s.id}.name`] = NAMES.en[i]), (text[`${s.id}.price`] = '₹450'), (text[`${s.id}.note`] = NOTES.en[i % 2])));
    const pages = seqPages(tpl.seq!, seq, text);
    const t = time(() => {
      const { w, h } = designSize(tpl, undefined, pages);
      cv.width = w * 0.5;
      cv.height = h * 0.5;
      renderFrame(cv, { template: tpl, photos: raw, text, accent: tpl.accents[0], watermark: false, seq, creator: { kit, look, fmt: 'feed45', sharp: raw.map(() => true), perFrame: per } }, STILL_TIME);
    });
    out[`items10_perFrame${per}`] = Math.round(t * 10) / 10;
  }
  await kitStore.del();
  return out;
}
(window as unknown as { creatorPerf: typeof perf }).creatorPerf = perf;
