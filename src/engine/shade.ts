/*
 * Which dragged words get a soft shadow (basic-editing spec, slice 3b): only fields the person placed, and only when their letters
 * have little contrast with the picture where they lie now. Decided once per field on a small settled frame, so every size, every
 * moment of a video and every file of the same draft agree. Drawn by moved.ts.
 */
import type { HomePiece, Shade } from './moved';
import { peek } from './moved';
import { contrast } from './luma';
import { creatorKey, forSlide, placeLayout, settled } from './placed';
import { renderFrame, STILL_TIME, type RenderInput } from './render';
import { SLIDE_W, type Img } from './types';

const W = 270;
const H = 480;
/** Letters below this contrast are hard to read. */
const NEED = 2.6;
/** Share of the letters that must be hard to read: less when the same draft in another photo size got a shadow, more when it got none. */
const SHARE = { had: 0.15, fresh: 0.25, none: 0.35 };

/** For the lab: how many times a frame was looked at. */
export const shadeStats = { looks: 0 };

const ids = new WeakMap<object, number>();
let seq = 0;
const idOf = (o: object) => ids.get(o) ?? (ids.set(o, ++seq), seq);
/** One photo, whatever size it was read at. */
const who = (p: Img | undefined) => p && [p.ph ? 'ph' : idOf(p.info ?? p.src ?? p.sample ?? (p.el as object)), p.bias ?? 'auto', p.pan, p.cut, p.covers?.join(), p.info?.state, p.info?.focus, p.info?.faces.length, p.info?.maybe?.length];

type Shades = Map<string, Shade>;
/** By the draft and the very pictures drawn. */
const exact = new Map<string, Shades>();
/** By the draft alone: the choice made for the same draft in another photo size, for words close to the limit. */
const twin = new Map<string, Shades>();
/** The latest choice for a template, layout and photos: what a drag keeps until the finger lifts. */
const latest = new Map<string, Shades>();
if (typeof document !== 'undefined') document.fonts?.addEventListener('loadingdone', () => exact.clear());
function put(m: Map<string, Shades>, k: string, v: Shades) {
  if (m.size > 80) m.clear();
  m.set(k, v);
}

let cv: HTMLCanvasElement | null = null;
const lin = Array.from({ length: 256 }, (_, i) => (i <= 10 ? i / 3294.6 : ((i / 255 + 0.055) / 1.055) ** 2.4));

const B = 6;
/** Looks at one field: `under` is the picture without the moved words, `ink` its letters alone, `before` the choice in another photo size (null: not made yet). */
function judge(under: Uint8ClampedArray, ink: Uint8ClampedArray, ownGround: boolean, before: Shade | undefined | null): Shade | undefined {
  let top = 0;
  for (let i = 3; i < ink.length; i += 4) if (ink[i] > top) top = ink[i];
  if (top < 26) return undefined;
  const cols = Math.ceil(W / B);
  // per small square: how many letter pixels and their light, the light around them, and the light under them
  const sq = new Float32Array(cols * Math.ceil(H / B) * 6);
  const all: number[] = [];
  for (let y = 0, i = 0; y < H; y++)
    for (let x = 0; x < W; x++, i += 4) {
      const a = ink[i + 3] / 255;
      const s = (Math.floor(y / B) * cols + Math.floor(x / B)) * 6;
      const l = (c: number) => lin[Math.round(ink[i + c] * a + under[i + c] * (1 - a))];
      const lum = 0.2126 * l(0) + 0.7152 * l(1) + 0.0722 * l(2);
      if (ink[i + 3] >= top * 0.85) {
        sq[s]++;
        sq[s + 1] += lum;
        sq[s + 4] += 0.2126 * lin[under[i]] + 0.7152 * lin[under[i + 1]] + 0.0722 * lin[under[i + 2]];
        all.push(lum);
      } else if (ink[i + 3] < top * 0.5) {
        sq[s + 2]++;
        sq[s + 3] += lum;
      }
    }
  if (!all.length) return undefined;
  if (ownGround) {
    // a label or an outline is letters on their own ground: fine when those two differ
    all.sort((a, b) => a - b);
    if (contrast(all[Math.floor(all.length * 0.08)], all[Math.floor(all.length * 0.92)]) >= NEED) return undefined;
  }
  let bad = 0;
  let sum = 0;
  let ground = 0;
  for (let s = 0; s < sq.length; s += 6) {
    const n = sq[s];
    if (!n) continue;
    const around = sq[s + 2] >= 4 ? sq[s + 3] / sq[s + 2] : sq[s + 4] / n;
    if (contrast(sq[s + 1] / n, around) < NEED) {
      bad += n;
      sum += sq[s + 1];
      ground += around * n;
    }
  }
  const share = bad / all.length;
  if (share < (before ? SHARE.had : before === null ? SHARE.fresh : SHARE.none)) return undefined;
  // light letters want a dark shadow; letters in between, the one that takes the picture further away from them
  const [l, g] = [sum / bad, ground / bad];
  return contrast(l, 0) * (l >= g ? 1.15 : 1) >= contrast(l, 1) ? 'dark' : 'light';
}

/** The shadows of the moved fields of `input` (as `renderFrame` prepared it), or null. `edit.live`: a drag is on, so nothing is decided anew. */
export function shadesOf(input: RenderInput, pieces: HomePiece[]): Shades | null {
  // each slide of a carousel is decided alone, whatever part of the strip is on screen
  const slides = [...new Set(pieces.map((p) => p.slide))];
  if (slides.length === 1) return shadesOn(input, pieces, slides[0]);
  const all = slides.flatMap((i) => [...(shadesOn(input, pieces.filter((p) => p.slide === i), i) ?? [])].map(([k, s]) => [k.includes('@') ? `${i}/${k}` : k, s] as const));
  return all.length ? new Map(all) : null;
}
function shadesOn(whole: RenderInput, pieces: HomePiece[], slide?: number): Shades | null {
  const input = settled(forSlide(whole, slide));
  const keys = [...new Set(pieces.flatMap((p) => (p.move?.key ? [p.move.key] : [])))];
  if (!keys.length) return null;
  const at = placeLayout(input);
  const same = [input.template.id, at, slide, input.seq, input.photos.map((p) => p && idOf(p.info ?? p.src ?? p.sample ?? (p.el as object)))];
  const last = JSON.stringify(same);
  if (input.edit!.live) return latest.get(last) ?? null;
  const draft = JSON.stringify([same, input.photos.map(who), input.text, input.grid, input.type, input.accent, creatorKey(input.creator), Object.entries(input.edit!.place[at]).filter(([k]) => slide === undefined || keys.includes(k)).sort()]);
  const id = draft + input.photos.map((p) => p && idOf(p.el as object)).join();
  let out = exact.get(id);
  if (!out) {
    out = look(input, keys, twin.get(draft), slide);
    put(exact, id, out);
    put(twin, draft, out);
  }
  latest.delete(last);
  put(latest, last, out);
  return out;
}

function look(input: RenderInput, keys: string[], before: Shades | undefined, slide?: number): Shades {
  shadeStats.looks++;
  const out: Shades = new Map();
  cv ??= Object.assign(document.createElement('canvas'), { width: W, height: H });
  cv.getContext('2d', { willReadFrequently: true });
  const effect = input.type?.effect;
  const prev = peek.take;
  peek.take = (g, later) => {
    const under = g.getImageData(0, 0, W, H).data;
    for (const key of keys) {
      g.save();
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, W, H);
      g.restore();
      for (const l of later) if (l.key === key) l.draw();
      const shade = judge(under, g.getImageData(0, 0, W, H).data, effect === 'label' || effect === 'outline', before ? before.get(key) : null);
      if (shade) out.set(key, shade);
    }
  };
  try {
    renderFrame(cv, { ...input, watermark: false, marks: undefined, guides: false, strip: undefined }, STILL_TIME, slide === undefined ? undefined : { x: slide * SLIDE_W, w: SLIDE_W, y: 0, h: (SLIDE_W * H) / W });
  } finally {
    peek.take = prev;
  }
  return out;
}
