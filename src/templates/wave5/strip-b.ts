/*
 * Paper and collage carousels: the shared part (wave 5, family B).
 *
 * A design here is mostly DATA. Each slide lists its photos and words with their place on the slide (0…360 × 0…450); a photo may
 * run past 360 into the next slide, which is how a post reads as one long picture. The rules that make that safe live here once:
 *
 *   the ground is painted for the whole strip first (`SeqSpec.before`), so a photo that crosses a join is never painted over by paper;
 *   photos only run over the RIGHT edge of their slide, so the next slide draws on top of them, the same alone and in the strip;
 *   words look at the slide before (`a.prev`) and step aside when one of its photos reaches under them, in any order of slides.
 */
import { cover, easeOut, prog } from '../../engine/draw';
import { hprog, isDevanagari } from '../../engine/text';
import type { Field, Img, SeqSpec, Slide, SlideArgs } from '../../engine/types';
import type { SampleId } from '../../engine/samples.data';
import type { Near } from '../../engine/design/place';
import { byDate, type DateCopy } from '../datecopy';
import { HAND, MONO, SANS, SERIF, f } from '../fonts';
import { SH, SW, TAU, fitLines, paintLines, rise, seeded, softShadow, type ShadowTrace } from './../wave0/kit';

export type Box = { x: number; y: number; w: number; h: number; rot?: number };
/** A photo spot: `s` is the photo's number on this slide. The rest is up to the design's skin. */
export type Spot = Box & { s: number; seed?: number; zoom?: number; /** The up-and-down crop when no face is known (`fy` of cover). */ fy?: number; /** Printed in black and white (a warm grey). */ bw?: boolean; /** Darkened by this much (0…1), for a photo that is the ground under a print. */ dim?: number; /** A photo that is the ground: it fades in where it is, and words may lie on it. */ still?: boolean; /** Faces stay left of this x of the slide: what is right of it lies under another photo. */ to?: number; /** A design's photo: what lies round it (engine/design/place.ts). */ near?: Near };
export type Word = {
  /** The height of the print's white foot, when the words are written in it. */
  foot?: number;
  key: string;
  x: number;
  /** First baseline; with `up`, the last one (a long text grows upwards). */
  y: number;
  up?: boolean;
  w: number;
  size: number;
  min: number;
  lines: number;
  face: 'hand' | 'serif' | 'sans' | 'mono';
  weight?: number;
  italic?: boolean;
  lead?: number;
  col: string;
  align?: 'left' | 'right' | 'center';
  rot?: number;
  /** Stays where it is even over the slide before's photo (it has its own paper under it). */
  stay?: boolean;
};
export type Page<S extends Spot = Spot> = {
  photos: S[];
  words: Word[];
  fields: Field[];
  fixed?: number[];
  /** Where a line that runs through the post leaves this slide (a height at the right edge). */
  out?: number;
  /** Painted before the photos, and after them (before the words). */
  under?: (a: SlideArgs) => void;
  over?: (a: SlideArgs) => void;
};
export type Skin<S extends Spot = Spot> = (ctx: CanvasRenderingContext2D, img: Img | undefined, p: S, a: SlideArgs) => void;

const pages = new WeakMap<Slide, Page>();
/** The page before this one, as data. */
export const prevPage = (a: SlideArgs) => (a.prev ? pages.get(a.prev) : undefined);

const FACE = { hand: HAND, serif: SERIF, sans: SANS, mono: MONO };
/** Hindi in a hand or serif face falls back to a taller, heavier face: it starts smaller, for the same weight on the page. */
const scaled = (w: Word, s: string, n: number) => ((w.face === 'hand' || w.face === 'serif') && isDevanagari(s) ? Math.max(9, Math.round(n * 0.78)) : n);

const leadOf = (w: Word) => w.lead ?? (w.face === 'serif' ? 0.98 : w.face === 'hand' ? 0.92 : 1.4);
/** How far a text has to move right to clear the photos of the slide before. */
function aside(a: SlideArgs, w: Word) {
  const s = (a.text[w.key] ?? '').trim();
  if (!s || w.stay || w.rot) return 0;
  const tall = w.lines * w.size * leadOf(w);
  const top = w.up ? w.y - tall : w.y - w.size;
  const left = w.align === 'right' ? w.x - w.w : w.align === 'center' ? w.x - w.w / 2 : w.x;
  let by = 0;
  for (const p of prevPage(a)?.photos ?? []) {
    if (p.still) continue;
    const reach = p.x + p.w - SW + 14;
    if (reach > left && p.y < top + tall && p.y + p.h > top) by = Math.max(by, reach - left);
  }
  return Math.min(by, Math.max(0, w.w - 72));
}

/** Paints one text of the page. Returns the lines, for a mark that hangs on them. */
export function word(a: SlideArgs, w: Word, start: number, shift?: number) {
  const s = (a.text[w.key] ?? '').trim();
  if (!s) return;
  const { ctx, t } = a;
  const make = (n: number) => f(w.weight ?? (w.face === 'serif' || w.face === 'mono' ? 400 : 500), n, FACE[w.face], w.italic);
  let x = w.x;
  let maxW = w.w;
  const lead = leadOf(w);
  let size = scaled(w, s, w.size);
  // two typed lines in the white foot of a print: both have to fit on the paper
  const typed = w.foot && s.includes('\n') ? s.split('\n').length : 1;
  if (typed > 1) size = Math.min(size, Math.max(9, Math.floor(w.foot! / (typed * 1.05))));
  const by = shift ?? aside(a, w);
  if (by) {
    maxW -= by;
    if (w.align === 'center') x += by / 2;
    else if (w.align !== 'right') x += by;
  }
  const l = fitLines(ctx, make, s, maxW, w.lines, size, Math.min(size, scaled(w, s, w.min)), lead, 'w5 ' + w.key);
  const y = w.up ? w.y - (l.lines.length - 1) * l.lead : typed > 1 ? w.y - ((l.lines.length - 1) * l.lead) / 2 : w.y;
  ctx.save();
  ctx.fillStyle = w.col;
  ctx.textAlign = w.align ?? 'left';
  ctx.translate(a.x + x, y);
  if (w.rot) ctx.rotate(w.rot);
  rise(ctx, hprog(prog(t, start, 0.6)), 8, () => paintLines(ctx, l, 0, 0, { t, start }, w.up));
  ctx.restore();
}

/** Makes a slide from its page: under, photos (each settles in from a little below), over, words. */
export function page<S extends Spot>(skin: Skin<S>, p: Page<S>, samples?: SampleId[]): Slide {
  const n = p.photos.reduce((m, q) => Math.max(m, q.s + 1), 0);
  const s: Slide = {
    ...(p.fixed ? { fixed: p.fixed } : { slots: n, samples }),
    fields: p.fields,
    draw(a) {
      const { ctx, t } = a;
      p.under?.(a);
      p.photos.forEach((q, j) => {
        const k = prog(t, 0.08 + j * 0.14, 0.7, easeOut);
        if (k <= 0) return;
        ctx.save();
        ctx.globalAlpha *= Math.min(1, k * 1.4);
        ctx.translate(a.x + q.x + q.w / 2, q.y + q.h / 2 + (q.still ? 0 : (1 - k) * 14));
        if (q.rot) ctx.rotate(q.rot);
        skin(ctx, a.photos[q.s], q, a);
        ctx.restore();
      });
      p.over?.(a);
      // Words that share a left edge move together.
      const by = p.words.map((w) => aside(a, w));
      p.words.forEach((w, j) => word(a, w, 0.35 + j * 0.15, Math.max(...p.words.map((q, i) => (Math.abs(q.x - w.x) < 6 && !w.stay && !w.rot ? by[i] : 0)))));
    },
  };
  pages.set(s, p as unknown as Page);
  return s;
}

/** The photo itself, filling its spot (origin at the centre), inside whatever clip is set. `grow` widens it under a ragged edge, which may eat `rag` into the spot. */
export function fill(ctx: CanvasRenderingContext2D, img: Img | undefined, p: Spot, grow = 0, rag = 0) {
  const [x, y, w, h] = [-p.w / 2 - grow, -p.h / 2 - grow, p.w + grow * 2, p.h + grow * 2];
  cover(ctx, img, x, y, w, h, p.zoom ?? 1, p.fy, undefined, p.to === undefined && !grow && !p.near ? undefined : { to: p.to === undefined ? undefined : p.to - p.x - p.w / 2, inset: grow + rag, near: p.near });
  if (img?.ph) return;
  ctx.save();
  if (p.bw) {
    // Blending, not a canvas filter: iPhones have no canvas filters.
    ctx.globalCompositeOperation = 'color';
    ctx.fillStyle = '#8A867F';
    ctx.fillRect(x, y, w, h);
  }
  if (p.dim) {
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = `rgba(14,12,10,${p.dim})`;
    ctx.fillRect(x, y, w, h);
  }
  ctx.restore();
}

/** A quiet darkening at the foot of a photo (origin at its centre), for light words that lie on it. */
export function footShade(ctx: CanvasRenderingContext2D, w: number, h: number, deep = 190) {
  const g = ctx.createLinearGradient(0, h / 2 - deep, 0, h / 2);
  for (const [at, k] of [[0, 0], [0.4, 0.55], [1, 0.78]]) g.addColorStop(at, `rgba(12,10,8,${k})`);
  ctx.fillStyle = g;
  ctx.fillRect(-w / 2, h / 2 - deep, w, deep);
}
/** A print: white paper `b` wide round the photo (`bb` at the foot), with a soft shadow. */
export type Print = Spot & { b?: number; bb?: number };
export function print(ctx: CanvasRenderingContext2D, img: Img | undefined, p: Print, col = '#FDFCF8', dark = 0.24) {
  const { w, h } = p;
  const b = p.b ?? 8;
  const bb = p.bb ?? b;
  shadow(ctx, 'rect', w, h, 10, 3.5, `rgba(50,38,20,${dark})`);
  shadow(ctx, 'rect', w, h, 2, 0.8, 'rgba(50,38,20,0.22)');
  ctx.fillStyle = col;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(-w / 2 + b, -h / 2 + b, w - b * 2, h - b - bb);
  ctx.clip();
  ctx.translate(0, (b - bb) / 2);
  fill(ctx, img, { ...p, w: w - b * 2, h: h - b - bb });
  ctx.restore();
  ctx.strokeStyle = 'rgba(90,75,50,0.16)';
  ctx.lineWidth = 0.5;
  ctx.strokeRect(-w / 2 + 0.25, -h / 2 + 0.25, w - 0.5, h - 0.5);
}
/** A caption written in the white foot of a print, at the print's own angle. */
export function onPrint(p: Print, o: Partial<Word> = {}): Word {
  const r = p.rot ?? 0;
  const size = o.size ?? 16;
  const d = p.h / 2 - (p.bb ?? 8) / 2 + size * 0.28;
  return { key: 'note', x: p.x + p.w / 2 - Math.sin(r) * d, y: p.y + p.h / 2 + Math.cos(r) * d, w: p.w - 18, size, min: 10, lines: 1, face: 'hand', col: '#35322E', align: 'center', rot: r, stay: true, foot: p.bb ?? 8, ...o };
}

/* ── Paper ─────────────────────────────────────────────────────────────────────────────────────────────── */

type Tile = { c: HTMLCanvasElement; /** What is left to paint; undefined once the tile is finished. */ todo?: Generator<void> };
const tiles = new Map<string, Tile>();
const tileOf = (base: string, ink: string, strength: number) => {
  const key = base + ink + strength;
  let t = tiles.get(key);
  if (!t) {
    const c = document.createElement('canvas');
    tiles.set(key, (t = { c, todo: paintTile(c, base, ink, strength) }));
  }
  return t;
};
/** A sheet of paper: soft mottling and short fibres on `base`, made once. The tile is not a slide wide, so it never repeats at a join. */
function paperTile(base: string, ink: string, strength: number) {
  const t = tileOf(base, ink, strength);
  while (t.todo && !t.todo.next().done);
  t.todo = undefined;
  return t.c;
}
/** Paints a tile in about 30 steps: always the same marks in the same order, however the steps are spread over time. */
function* paintTile(c: HTMLCanvasElement, base: string, ink: string, strength: number): Generator<void> {
  c.width = 1240;
  c.height = 900;
  const g = c.getContext('2d')!;
  g.fillStyle = base;
  g.fillRect(0, 0, c.width, c.height);
  const r = seeded(77);
  for (let i = 0; i < 70; i++) {
    const x = r() * c.width;
    const y = r() * c.height;
    const rad = 60 + r() * 160;
    const light = r() > 0.5;
    for (const dx of [-c.width, 0, c.width]) {
      const q = g.createRadialGradient(x + dx, y, 0, x + dx, y, rad);
      const col = light ? '255,255,255' : ink;
      q.addColorStop(0, `rgba(${col},${0.05 * strength})`);
      q.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = q;
      g.fillRect(x + dx - rad, y - rad, rad * 2, rad * 2);
    }
    if (i % 5 === 4) yield;
  }
  g.lineWidth = 1;
  for (let i = 0; i < 1500; i++) {
    const x = r() * c.width;
    const y = r() * c.height;
    const a = r() * TAU;
    const n = 4 + r() * 12;
    g.strokeStyle = r() > 0.45 ? `rgba(255,255,255,${0.22 * strength})` : `rgba(${ink},${0.07 * strength})`;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a) * n * 0.5 + r() * 3, y + Math.sin(a) * n * 0.5, x + Math.cos(a) * n, y + Math.sin(a) * n);
    g.stroke();
    if (i % 150 === 149) yield;
  }
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = r() > 0.5 ? `rgba(255,255,255,${0.16 * strength})` : `rgba(${ink},${0.06 * strength})`;
    g.fillRect(r() * c.width, r() * c.height, 1.4, 1.4);
    if (i % 1500 === 1499) yield;
  }
}
const soon: [base: string, ink: string, strength: number][] = [];
/** Names a paper that Home should have ready before its card comes into view. */
export const paperSoon = (base: string, ink = '90,70,45', strength = 1) => void soon.push([base, ink, strength]);
/**
 * Paints the named papers a small step at a time, so the first card that uses one does not stop the scroll for as long as a whole
 * tile takes (several hundred ms on a phone). `busy` puts it off (the page is scrolling). Returns the way to stop.
 */
export function warmPapers(busy: () => boolean): () => void {
  let timer = 0;
  // The design with the most papers first: its first picture would wait the longest.
  const list = [...soon].reverse();
  const step = () => {
    const t0 = performance.now();
    while (!busy() && performance.now() - t0 < 10) {
      const t = list.map((k) => tileOf(...k)).find((q) => q.todo);
      if (!t) return;
      if (t.todo!.next().done) t.todo = undefined;
      // Canvas drawing is put off until the picture is needed: asking for a pattern paints this step now, not all of them at the end.
      t.c.getContext('2d')?.createPattern(t.c, 'repeat');
    }
    timer = window.setTimeout(step, busy() ? 100 : 8);
  };
  timer = window.setTimeout(step, 200);
  return () => clearTimeout(timer);
}
/** Paper as a fill, fixed to the strip (a slide saved alone has the same fibres as in the strip). */
export function paperFill(ctx: CanvasRenderingContext2D, base: string, ink = '90,70,45', strength = 1): CanvasPattern | string {
  const pat = ctx.createPattern(paperTile(base, ink, strength), 'repeat');
  if (!pat) return base;
  pat.setTransform(new DOMMatrix([0.5, 0, 0, 0.5, 0, 0]));
  return pat;
}
export function sheet(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, base: string, ink?: string, strength?: number) {
  ctx.fillStyle = paperFill(ctx, base, ink, strength);
  ctx.fillRect(x, y, w, h);
}

/* ── Torn edges ────────────────────────────────────────────────────────────────────────────────────────── */

/** Smooth noise along a line, -1…1. */
export function wave(seed: number) {
  const r = seeded(seed * 7919 + 13);
  const v = Array.from({ length: 256 }, () => r() * 2 - 1);
  return (s: number) => {
    const i = Math.floor(s);
    const u = s - i;
    const k = u * u * (3 - 2 * u);
    const at = (n: number) => v[((n % 256) + 256) % 256];
    return at(i) * (1 - k) + at(i + 1) * k;
  };
}
type Pt = [number, number];
export type Torn = { photo: Pt[]; paper: Pt[]; trace: ShadowTrace };
/**
 * A box (centred on 0,0) with some of its edges torn: the photo's own ragged line, and a wider one for the white core of the paper
 * that shows along a tear. `sides` names the torn ones out of "trbl"; `amp` is how far a tear wanders, `core` how wide the white is.
 */
export function torn(w: number, h: number, sides: string, seed: number, amp = 7, core = 7): Torn {
  const photo: Pt[] = [];
  const paper: Pt[] = [];
  const edge = (x0: number, y0: number, x1: number, y1: number, nx: number, ny: number, side: string, sd: number) => {
    if (!sides.includes(side)) {
      photo.push([x0, y0], [x1, y1]);
      paper.push([x0, y0], [x1, y1]);
      return;
    }
    const len = Math.hypot(x1 - x0, y1 - y0);
    const big = wave(sd);
    const mid = wave(sd + 1);
    const fine = wave(sd + 2);
    const wide = wave(sd + 3);
    const n = Math.max(2, Math.round(len / 1.6));
    for (let i = 0; i <= n; i++) {
      const s = (i / n) * len;
      const d = big(s / 74) * amp * 0.8 + mid(s / 17) * amp * 0.26 + fine(s / 3.1) * 0.75;
      const c = core * (0.16 + 0.5 * Math.max(0, wide(s / 58) + 0.5) + 0.4 * Math.abs(wide(s / 19 + 60)) + 0.3 * Math.max(0, mid(s / 9 + 40))) + fine(s / 2.2 + 90) * 0.5;
      const px = x0 + ((x1 - x0) * i) / n;
      const py = y0 + ((y1 - y0) * i) / n;
      photo.push([px + nx * d, py + ny * d]);
      paper.push([px + nx * (d + Math.max(0.5, c)), py + ny * (d + Math.max(0.5, c))]);
    }
  };
  const [a, b] = [w / 2, h / 2];
  edge(-a, -b, a, -b, 0, -1, 't', seed * 11 + 1);
  edge(a, -b, a, b, 1, 0, 'r', seed * 11 + 5);
  edge(a, b, -a, b, 0, 1, 'b', seed * 11 + 9);
  edge(-a, b, -a, -b, -1, 0, 'l', seed * 11 + 13);
  return { photo, paper, trace: (g) => trace(g, paper) };
}
export function trace(g: CanvasRenderingContext2D, p: Pt[]) {
  p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
}
/** The light of the design being drawn: where shadows fall and how soft they are. None: straight down, as drawn. */
let lamp: { dx: number; dy: number; soft: number } | undefined;
export function underLight(l: typeof lamp, draw: () => void) {
  const had = lamp;
  lamp = l;
  try {
    draw();
  } finally {
    lamp = had;
  }
}
/** Blur and drop of a shadow in design units (softShadow takes device pixels), so a saved slide and a small preview look alike. */
export function shadow(ctx: CanvasRenderingContext2D, shape: 'rect' | 'rrect' | 'circle' | ShadowTrace, w: number, h: number, blur: number, dy: number, col: string, radius = 0) {
  const m = ctx.getTransform();
  const s = Math.hypot(m.a, m.b) || 1;
  if (!lamp) return softShadow(ctx, shape, -w / 2, -h / 2, w, h, radius, blur * s, dy * s, col);
  // On the screen, not along the print: a turned print's shadow falls where the others do.
  ctx.save();
  ctx.setTransform(m.a, m.b, m.c, m.d, m.e + (dy * s * lamp.dx) / 3, m.f);
  softShadow(ctx, shape, -w / 2, -h / 2, w, h, radius, blur * s * lamp.soft, (dy * s * lamp.dy) / 3, col);
  ctx.restore();
}

/** A strip of paper tape, centred on (0,0): see-through, a little uneven, cut with a toothed edge at both ends. */
export function paperTape(ctx: CanvasRenderingContext2D, w: number, h: number, col: string, seed = 1) {
  const r = seeded(seed * 313 + 5);
  ctx.beginPath();
  const teeth = 6;
  ctx.moveTo(-w / 2, -h / 2);
  ctx.lineTo(w / 2, -h / 2);
  for (let i = 1; i <= teeth; i++) ctx.lineTo(w / 2 - (i % 2 ? 1.6 : 0), -h / 2 + (h * i) / teeth);
  ctx.lineTo(-w / 2, h / 2);
  for (let i = teeth - 1; i >= 0; i--) ctx.lineTo(-w / 2 + (i % 2 ? 1.6 : 0), -h / 2 + (h * i) / teeth);
  ctx.closePath();
  ctx.save();
  shadow(ctx, 'rect', w - 3, h, 2.5, 0.8, 'rgba(60,45,20,0.18)');
  ctx.fillStyle = col;
  ctx.fill();
  ctx.clip();
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(110,85,40,0.06)';
    ctx.fillRect(-w / 2 + r() * w, -h / 2, 0.6 + r() * 3.5, h);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(-w / 2, -h / 2, w, 0.8);
  ctx.restore();
}

/* ── Words and the spec ────────────────────────────────────────────────────────────────────────────────── */

export const TITLE: Field = { key: 'title', label: 'Title', labelHi: 'टाइटल', value: '', group: ['Cover', 'कवर'] };
export const DATE: Field = { key: 'date', label: 'Date or place', labelHi: 'तारीख़ या जगह', value: '' };
export const NOTE: Field = { key: 'note', label: 'Caption', labelHi: 'कैप्शन', value: '' };
export const CLOSE: Field = { key: 'close', label: 'Last words', labelHi: 'आख़िरी शब्द', value: '', group: ['Last slide', 'आख़िरी स्लाइड'] };
export const SIGN: Field = { key: 'sign', label: 'Small line', labelHi: 'छोटी लाइन', value: '' };

type Three = { en: string; hinglish: string; hindi: string };
type Words = Record<string, Three | ((c: DateCopy) => Three)>;
/** The month and year of the recap, "December 2026" / "दिसंबर 2026". */
export const monthYear = (c: DateCopy): Three => {
  const m = c.recap.monthName;
  const en = `${m[0]}${m.slice(1).toLowerCase()} ${c.recap.year}`;
  return { en, hinglish: en, hindi: `${c.recap.monthHi} ${c.recap.year}` };
};

/**
 * Cover and end words that can follow the date: `en()` gives a page's fields their values, `copy` the Hinglish and Hindi sets.
 * Use `dated(slide, words)` on the cover and end slides.
 */
export function wordsOf(words: Words) {
  const snap = byDate((c) => {
    const o = { en: {} as Record<string, string>, hinglish: {} as Record<string, string>, hindi: {} as Record<string, string> };
    for (const [k, v] of Object.entries(words)) {
      const w = typeof v === 'function' ? v(c) : v;
      o.en[k] = w.en;
      o.hinglish[k] = w.hinglish;
      o.hindi[k] = w.hindi;
    }
    return o;
  });
  return {
    dated(s: Slide): Slide {
      const base = s.fields;
      Object.defineProperty(s, 'fields', { get: () => base.map((q) => ({ ...q, value: snap().en[q.key] ?? q.value })), enumerable: true });
      return s;
    },
    copy: {
      get hinglish() {
        return snap().hinglish;
      },
      get hindi() {
        return snap().hindi;
      },
    },
  };
}
/** A caption bank from rows of [English, Hinglish, Hindi]. */
export const bankOf = (rows: [string, string, string][], key = 'note'): SeqSpec['bank'] => ({
  en: rows.map((r) => ({ [key]: r[0] })),
  hinglish: rows.map((r) => ({ [key]: r[1] })),
  hindi: rows.map((r) => ({ [key]: r[2] })),
});
export const UNIT: SeqSpec['unit'] = { en: ['Page', 'Pages'], hi: ['पेज', 'पेज'] };
export { SH, SW };
