import { forgetDerived } from './draw';
import { forgetLuma } from './luma';
import { repainted } from './repaint';
import { forget } from './resize';
import { scene } from './scenes';
import { SAMPLE_LIST, type SampleDef, type SampleId } from './samples.data';
import type { Img, SampleMark, SceneName } from './types';

/*
 * Sample photos: real, licensed pictures (public/samples, credits in CREDITS.md) shown in every slot until the
 * person adds their own. They are only ever shown, never saved: the Save sheet fills an empty spot from the
 * person's own photos (see neutral.ts).
 *
 * How a sample appears:
 *  1. `sampleImg(id, tier)` returns a picture at once. Its canvas holds the cartoon scene that stands in
 *     for the photo (`fallback`), cropped to the photo's shape, so a slot is never blank and nothing shifts.
 *     The canvas is made and painted when something first reads `el`: Home names the photos of every card as it
 *     starts, and most of them are far down the page.
 *  2. `loadSample(id, tier)` fetches the WebP (JPEG only if WebP cannot be decoded) and crossfades the canvas
 *     from the cartoon to the photo in about a quarter of a second. Offline, the cartoon just stays.
 *  3. Two tiers: `thumb` (about 480 px, Home cards) and `full` (about 1440 px, the editor preview). Each tier
 *     has its own canvas, so Home never holds big pictures and the editor lets its big ones go when it closes.
 * The picture object stays the same while its canvas changes; the caches keyed on the canvas are told.
 */

export type Tier = 'thumb' | 'full';
export type { SampleDef, SampleId };

export const SAMPLES: Record<string, SampleDef> = Object.fromEntries(SAMPLE_LIST.map((s) => [s.id, s]));

/** The crossfade from cartoon to photo. */
const FADE_MS = 250;
/** After a failed fetch (offline), look again only after this long, or when the browser says it is back online. */
const RETRY_MS = 20_000;

const LETTERS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** Unpacks a brightness grid from the registry: 8×8 characters, brightness ≈ (index ÷ 61)², stretched to 16×16. */
function decodeLuma(code: string): Float32Array {
  const out = new Float32Array(256);
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      const v = LETTERS.indexOf(code[(y >> 1) * 8 + (x >> 1)] ?? '0') / 61;
      out[y * 16 + x] = v * v;
    }
  return out;
}

type Entry = {
  def: SampleDef;
  tier: Tier;
  img: Img;
  /** The canvas behind `img.el`, once something has asked for it. */
  c?: HTMLCanvasElement;
  state: 'cartoon' | 'loading' | 'done' | 'failed';
  failedAt: number;
};

const marks = new Map<string, SampleMark>();
const entries = new Map<string, Entry>();
const key = (id: string, tier: Tier) => id + '|' + tier;

function markOf(def: SampleDef): SampleMark {
  let m = marks.get(def.id);
  if (!m) marks.set(def.id, (m = { id: def.id, focus: def.focus, luma: decodeLuma(def.luma) }));
  return m;
}

/** Pixel size of a tier of a photo. Both tiers keep the photo's shape. */
function tierSize(def: SampleDef, tier: Tier) {
  return tier === 'full' ? { w: def.w, h: def.h } : { w: def.tw, h: def.th };
}

/** Paints the cartoon scene, cropped to the canvas's shape, into a sample canvas. */
function paintCartoon(e: Entry) {
  const c = canvasOf(e);
  const g = c.getContext('2d');
  if (!g) return;
  const sc = scene(e.def.fallback as SceneName);
  const s = Math.max(c.width / sc.w, c.height / sc.h);
  const dw = sc.w * s;
  const dh = sc.h * s;
  g.imageSmoothingQuality = 'high';
  g.drawImage(sc.el, (c.width - dw) * e.def.focus.x, (c.height - dh) * e.def.focus.y, dw, dh);
  invalidate(c);
}

/** The canvas of a sample, made (empty) if there is none yet. */
function canvasOf(e: Entry) {
  if (!e.c) {
    e.c = document.createElement('canvas');
    e.c.width = e.img.w;
    e.c.height = e.img.h;
  }
  return e.c;
}

/**
 * Tells every cache that holds something made from this canvas that its pixels changed. `settled` false (a frame in the middle of the
 * crossfade): the copies that take a pass over every pixel or more (repaint.ts: toned prints and the like) are left as they are, and made
 * again once, when the photo is fully in.
 */
function invalidate(c: HTMLCanvasElement, settled = true) {
  forget({ el: c, w: c.width, h: c.height });
  forgetLuma(c);
  forgetDerived(c);
  if (settled) repainted(c);
}

/** The picture for a sample at a tier: the cartoon until the photo is loaded. Always the same object for the same id and tier. */
export function sampleImg(id: string, tier: Tier): Img {
  const k = key(id, tier);
  let e = entries.get(k);
  if (e) return e.img;
  const def = SAMPLES[id];
  if (!def) throw new Error('Unknown sample photo: ' + id);
  const { w, h } = tierSize(def, tier);
  const made: Entry = {
    def,
    tier,
    img: {
      get el() {
        if (!made.c) paintCartoon(made);
        return made.c!;
      },
      w,
      h,
      sample: markOf(def),
    },
    state: 'cartoon',
    failedAt: 0,
  };
  entries.set(k, made);
  return made.img;
}

/** One picture per id, in order. */
export const sampleImgs = (ids: readonly string[], tier: Tier) => ids.map((id) => sampleImg(id, tier));

/** After fonts load the cartoons are drawn again (the product bottle has text), for photos not loaded yet (one nobody has looked at is painted when it is needed). */
export function repaintCartoons() {
  for (const e of entries.values()) if (e.c && e.state !== 'done') paintCartoon(e);
}

/* ---- Change notices, so screens that copy a picture (filters, thumbnails) know to look again ---- */

let version = 0;
const listeners = new Set<() => void>();
/** Changes whenever a photo finishes loading. */
export const sampleVersion = () => version;
export function onSamples(fn: () => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}
function bump() {
  version++;
  for (const fn of listeners) fn();
}

/* ---- Loading ---- */

const reduced = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Where a file lives, relative to the page, so the site works at any address (GitHub Pages sub-path included). */
const urlOf = (tier: Tier, def: SampleDef, ext: 'webp' | 'jpg') => new URL(`samples/${tier}/${def.file}.${ext}`, document.baseURI).href;

async function decode(url: string): Promise<ImageBitmap | HTMLImageElement> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(String(res.status));
  const blob = await res.blob();
  try {
    return await createImageBitmap(blob);
  } catch {
    // Older Safari: only the <img> decoder knows the format.
    const u = URL.createObjectURL(blob);
    try {
      const im = new Image();
      im.src = u;
      await im.decode();
      return im;
    } finally {
      URL.revokeObjectURL(u);
    }
  }
}

/** WebP first. If the network fails, the JPEG is not tried (it would fail too); only an undecodable WebP falls back to it. */
async function fetchPhoto(def: SampleDef, tier: Tier) {
  const res = await fetch(urlOf(tier, def, 'webp'));
  if (!res.ok) throw new Error(String(res.status));
  const blob = await res.blob();
  try {
    return await createImageBitmap(blob);
  } catch {
    return decode(urlOf(tier, def, 'jpg'));
  }
}

function crossfade(e: Entry, photo: ImageBitmap | HTMLImageElement, instant: boolean): Promise<void> {
  // No canvas yet: nobody has seen the cartoon, so there is nothing to fade from. Swapped in at once, the photo covers it: it is not painted first.
  const swap = instant || !e.c || reduced() || document.hidden;
  const c = swap ? canvasOf(e) : (e.img.el as HTMLCanvasElement);
  const g = c.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  if (swap) {
    g.drawImage(photo, 0, 0, c.width, c.height);
    invalidate(c);
    return Promise.resolve();
  }
  // Keep the cartoon aside, then lay the photo over it with a growing opacity.
  const old = document.createElement('canvas');
  old.width = c.width;
  old.height = c.height;
  old.getContext('2d')!.drawImage(c, 0, 0);
  return new Promise((resolve) => {
    const t0 = performance.now();
    const step = (now: number) => {
      const a = Math.min(1, (now - t0) / FADE_MS);
      const k = a * a * (3 - 2 * a);
      g.globalAlpha = 1;
      g.drawImage(old, 0, 0);
      g.globalAlpha = k;
      g.drawImage(photo, 0, 0, c.width, c.height);
      g.globalAlpha = 1;
      invalidate(c, a === 1);
      if (a < 1) requestAnimationFrame(step);
      else {
        old.width = 0;
        resolve();
      }
    };
    requestAnimationFrame(step);
  });
}

const inflight = new Map<string, Promise<void>>();

/** Loads one sample photo at a tier and fades it in (or, with `instant`, swaps it in: for photos loaded before a screen is shown). Resolves when done or failed; never rejects. */
export function loadSample(id: string, tier: Tier, instant = false): Promise<void> {
  sampleImg(id, tier);
  const k = key(id, tier);
  const e = entries.get(k)!;
  if (e.state === 'done') return Promise.resolve();
  if (e.state === 'failed' && performance.now() - e.failedAt < RETRY_MS) return Promise.resolve();
  const hit = inflight.get(k);
  if (hit) return hit;
  e.state = 'loading';
  const run = fetchPhoto(e.def, tier)
    .then(async (photo) => {
      // The entry may have been released while the file was on its way.
      if (entries.get(k) !== e) return void ('close' in photo && photo.close());
      await crossfade(e, photo, instant);
      if ('close' in photo) photo.close();
      e.state = 'done';
      bump();
    })
    .catch(() => {
      // A released entry's late failure says nothing about the one that took its place.
      if (entries.get(k) !== e) return;
      e.state = 'failed';
      e.failedAt = performance.now();
      // With no tier of this photo loaded, the cartoon is what shows, so text colour must follow the cartoon.
      const m = markOf(e.def);
      const any = [...entries.values()].some((x) => x.def.id === e.def.id && x.state === 'done');
      if (!any && m.luma) {
        m.luma = null;
        for (const x of entries.values()) if (x.c && x.def.id === e.def.id) forgetLuma(x.c);
        bump();
      }
    })
    .finally(() => {
      if (inflight.get(k) === run) inflight.delete(k);
    });
  inflight.set(k, run);
  return run;
}

/** How many of these photos have loaded at a tier. A card compares it with the value at its last draw to see whether its own photos changed. */
export function samplesLoaded(ids: readonly string[], tier: Tier) {
  let n = 0;
  for (const id of ids) if (entries.get(key(id, tier))?.state === 'done') n++;
  return n;
}

export const loadSamples = (ids: readonly string[], tier: Tier, instant = false) => Promise.all(ids.map((id) => loadSample(id, tier, instant))).then(() => undefined);

/** Back online: photos that failed get another go, and the brightness hint comes back. */
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    for (const m of marks.values()) {
      const def = SAMPLES[m.id];
      if (def && !m.luma) m.luma = decodeLuma(def.luma);
    }
    const again = [...entries.values()].filter((e) => e.state === 'failed');
    for (const e of again) e.state = 'cartoon';
    bump();
    for (const e of again) void loadSample(e.def.id, e.tier);
  });
}

/** Lets go of a tier's pictures (the editor closing), so a phone does not keep big canvases. */
export function releaseSamples(tier: Tier, ids?: readonly string[]) {
  for (const [k, e] of [...entries]) {
    if (e.tier !== tier || (ids && !ids.includes(e.def.id))) continue;
    if (e.c) {
      invalidate(e.c);
      e.c.width = 0;
    }
    entries.delete(k);
    // A fetch still on its way belongs to the released entry and will be thrown away: the next load starts its own.
    inflight.delete(k);
  }
}

/* ---- Which tier each slot needs ---- */

/** A slot drawn wider than this many design units (of a 360-unit-wide frame) needs the full tier; a smaller one is sharp enough from the thumb. */
const FULL_FROM = 170;
/** The most full-size bytes one template's editor may fetch. */
export const FULL_BUDGET = 300 * 1024;

/**
 * Tier per slot. `drawn[i]` is how many saved-file pixels the longer side of slot i's photo is drawn at (a dry run
 * of the template). Big slots get `full`, biggest first, until the byte budget is spent; the rest use the thumb.
 */
export function planTiers(ids: readonly string[], drawn: readonly number[]): Tier[] {
  // A template that draws its photo without cover() (Glitch) leaves the dry run with nothing to measure: give its photos the full size, in order.
  if (!drawn.some((v) => v > 0)) drawn = ids.map((_, i) => 1e6 - i);
  const order = ids.map((_, i) => i).sort((a, b) => (drawn[b] ?? 0) - (drawn[a] ?? 0));
  const out: Tier[] = ids.map(() => 'thumb');
  let spent = 0;
  for (const i of order) {
    // The saved file is 6 pixels per design unit.
    if ((drawn[i] ?? 0) / 6 < FULL_FROM) break;
    const bytes = SAMPLES[ids[i]]?.kb ? SAMPLES[ids[i]].kb * 1024 : 0;
    if (spent + bytes > FULL_BUDGET) continue;
    spent += bytes;
    out[i] = 'full';
  }
  return out;
}
