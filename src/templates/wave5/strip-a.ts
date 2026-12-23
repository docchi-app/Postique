/*
 * Wave 5, photo-led carousels: one long strip cut into slides, written as data.
 *
 * A slide is a list of photos and a list of words, each with a place in the slide's own units (0…360 across, 0…450 down). A photo may run
 * past 360: it crosses the swipe line and the next slide makes room for it. Slides can be added and removed, so the slide after is not
 * always the one it was drawn against: `place` reads the slide before (`a.prev`, never anything drawn earlier) and moves the left edge
 * of whatever would be covered. In the default order nothing moves, so the positions in a design are the real ones.
 *
 * Rules for the data: a photo starts inside its own slide (x ≥ 0) and ends inside the next one (x + w ≤ 720), and its middle stays well
 * away from 360, so a face in the middle of a portrait never lands on the join.
 */
import { cover, prog, tape } from '../../engine/draw';
import { photoShape } from '../../engine/luma';
import { hprog, isDevanagari, paintText } from '../../engine/text';
import type { Field, Img, SeqSpec, Slide, SlideArgs } from '../../engine/types';
import { HAND, MONO, SANS, SERIF, f } from '../fonts';
import { SH, SW, contrast, fitLines, rise, softShadow } from './../wave0/kit';

type Ctx = CanvasRenderingContext2D;

export type Pic = {
  /** Which of the slide's photos. */
  p: number;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Corner radius. */
  r?: number;
  /** A border of this width and colour outside the photo's box. */
  edge?: number;
  edgeCol?: string;
  /** Soft shadow strength, 0…1. */
  sh?: number;
  /** Full-bleed strips: this photo starts exactly where the slide before stops. */
  flow?: boolean;
  /** Lies over the photo coming in from the slide before on purpose: never moved. */
  over?: boolean;
  /** Up and down position of the crop when no face is found. */
  fy?: number;
  zoom?: number;
  /** Tilt in degrees, about the middle. */
  rot?: number;
  /** Black and white. */
  bw?: boolean;
  /** Extra white under the photo, like an instant photo. */
  foot?: number;
  /** A small strip of paper tape holding the top edge. */
  tape?: string;
  /** Darkened by this much, for a photo used as a ground. */
  dim?: number;
  /** A dark fade up from the foot of the photo, this strong, for words lying on it. It stays under anything placed on the photo. */
  low?: number;
  /** With `flow`: white space kept after the photo before. */
  gut?: number;
};

export type Words = {
  k: string;
  x: number;
  /** Baseline of the first line, or of the last one with `up`. */
  y: number;
  w: number;
  font: (s: number) => string;
  size: number;
  min?: number;
  lines?: number;
  lead?: number;
  col: string | ((a: SlideArgs) => string);
  align?: 'left' | 'right' | 'center';
  up?: boolean;
  /** Over a photo: how dark the shade under it is. */
  shade?: number;
  over?: boolean;
  /** Moves clear of anything coming in, whatever its rows: words that belong to a photo which moved the same way. */
  tall?: boolean;
  start?: number;
  /** Hindi size against the Latin one (Anek stands taller than Instrument Serif and Anton). */
  hi?: number;
};

export const serif = (s: number) => f(400, s, SERIF);
export const serifIt = (s: number) => f(400, s, SERIF, true);
export const mono = (s: number) => f(400, s, MONO);
export const hand = (s: number) => f(500, s, HAND);
export const sans = (s: number) => f(600, s, SANS);

type Box = { x: number; y: number; w: number; h: number };
/** The photos each slide sends over its right edge, in the next slide's units. */
const spill = new WeakMap<Slide, Box[]>();

/** Where the photo coming in from the slide before ends, in this slide's units, for the rows y0…y1 (0 when nothing comes in). */
export const comesIn = (a: SlideArgs, y0: number, y1: number, pad = 0) =>
  Math.max(0, ...((a.prev && spill.get(a.prev)) ?? []).filter((b) => b.y < y1 + pad && b.y + b.h > y0 - pad).map((b) => b.x + b.w));

/** The room a photo takes with its border and tilt. */
function bounds(q: Pic): Box {
  const e = q.edge ?? 0;
  const w = q.w + e * 2;
  const h = q.h + e * 2 + (q.foot ?? 0);
  const r = (Math.abs(q.rot ?? 0) * Math.PI) / 180;
  const W = w * Math.cos(r) + h * Math.sin(r);
  const H = w * Math.sin(r) + h * Math.cos(r);
  return { x: q.x - e - (W - w) / 2, y: q.y - e - (H - h) / 2, w: W, h: H };
}

/** Moves the left edge of a box clear of the photo coming in; the right edge stays. */
function clear(a: SlideArgs, b: Box, gap: number, y0 = b.y, y1 = b.y + b.h): Box {
  const l = comesIn(a, y0, y1, gap * 0.5);
  if (!l || b.x >= l + gap - 1) return b;
  const x = l + gap;
  return { ...b, x, w: Math.max(b.x + b.w - x, 56) };
}

/** One photo, faded in with a small rise. `x` is the slide's left edge in the strip. */
export function pic(a: SlideArgs, img: Img | undefined, q: Pic, b: Box, start: number) {
  const { ctx, t, x } = a;
  const k = prog(t, start, 0.6);
  if (k <= 0) return;
  const bx = x + b.x;
  const r = q.r ?? 0;
  ctx.save();
  ctx.globalAlpha *= k;
  if (!q.flow) ctx.translate(0, (1 - k) * 12);
  if (q.rot) {
    ctx.translate(bx + b.w / 2, b.y + b.h / 2);
    ctx.rotate((q.rot * Math.PI) / 180);
    ctx.translate(-bx - b.w / 2, -b.y - b.h / 2);
  }
  const e = q.edge ?? 0;
  const foot = q.foot ?? 0;
  if (q.sh) {
    const m = ctx.getTransform();
    const S = Math.hypot(m.a, m.b) || 1;
    const kind = r ? 'rrect' : 'rect';
    // A wide soft shadow with a small tight one under the edge, the way a print lies on a table.
    softShadow(ctx, kind, bx - e, b.y - e, b.w + e * 2, b.h + e * 2 + foot, r, 20 * S, 9 * S, `rgba(24,20,16,${0.3 * q.sh})`);
    softShadow(ctx, kind, bx - e, b.y - e, b.w + e * 2, b.h + e * 2 + foot, r, 4 * S, 1.5 * S, `rgba(24,20,16,${0.26 * q.sh})`);
  }
  if (e) {
    ctx.fillStyle = q.edgeCol ?? '#FDFCF9';
    ctx.beginPath();
    ctx.roundRect(bx - e, b.y - e, b.w + e * 2, b.h + e * 2 + foot, r ? r + e : 0.8);
    ctx.fill();
  }
  ctx.save();
  ctx.beginPath();
  if (r) ctx.roundRect(bx, b.y, b.w, b.h, r);
  else ctx.rect(bx, b.y, b.w, b.h);
  ctx.clip();
  if (r) photoShape('round');
  cover(ctx, img, bx, b.y, b.w, b.h, (q.zoom ?? 1) * (1 + 0.05 * (1 - k)), q.fy ?? 0.35, 0.5, { rest: q.zoom ?? 1 });
  if (r) photoShape('rect');
  if (q.bw) {
    ctx.globalCompositeOperation = 'saturation';
    ctx.fillStyle = '#808080';
    ctx.fillRect(bx - 1, b.y - 1, b.w + 2, b.h + 2);
    ctx.globalCompositeOperation = 'source-over';
  }
  if (q.dim) {
    ctx.fillStyle = `rgba(10,10,12,${q.dim})`;
    ctx.fillRect(bx - 1, b.y - 1, b.w + 2, b.h + 2);
  }
  if (q.low) fade(ctx, bx, Math.min(b.h * 0.46, 210), q.low, false, b.w, b.y + b.h);
  ctx.restore();
  if (q.tape) tape(ctx, bx + b.w / 2, b.y - e, Math.min(64, b.w * 0.4), -0.04, q.tape);
  ctx.restore();
}

/** A block of words at its place, shrunk and wrapped to fit; nothing at all when the field is empty. Returns the baselines it used. */
export function words(a: SlideArgs, q: Words, gap = 14) {
  const { ctx, t, x } = a;
  const s = (a.text[q.k] ?? '').trim();
  if (!s) return null;
  // Hindi has marks above and below the line, so its lines never sit closer than their own size.
  const lead = isDevanagari(s) ? Math.max(q.lead ?? 1.15, 1.02) : (q.lead ?? 1.15);
  const max = q.lines ?? 2;
  const size = isDevanagari(s) ? Math.round(q.size * (q.hi ?? 1)) : q.size;
  // The Hindi face has no italic, and a slanted one reads badly.
  const font = q.font === serifIt && isDevanagari(s) ? serif : q.font;
  let left = q.align === 'right' ? q.x - q.w : q.align === 'center' ? q.x - q.w / 2 : q.x;
  let w = q.w;
  if (!q.over) {
    const y0 = q.up ? q.y - size * lead * max : q.y - size;
    const y1 = q.up ? q.y + size * 0.3 : q.y + size * lead * (max - 1);
    const c = clear(a, { x: left, y: y0, w, h: y1 - y0 }, gap, q.tall ? 0 : y0, q.tall ? SH : y1);
    left = c.x;
    w = c.w;
  }
  const l = fitLines(ctx, font, s, w, max, size, Math.min(size, q.min ?? size), lead, q.k);
  const y = q.up ? q.y - (l.lines.length - 1) * l.lead : q.y;
  ctx.fillStyle = typeof q.col === 'function' ? q.col(a) : q.col;
  ctx.textAlign = q.align ?? 'left';
  const ax = x + (q.align === 'right' ? left + w : q.align === 'center' ? left + w / 2 : left);
  const start = q.start ?? 0.45;
  rise(ctx, hprog(prog(t, start, 0.6)), 8, () =>
    l.lines.forEach((line, i) => paintText(ctx, line, ax, y + i * l.lead, { t, start, photo: q.shade !== undefined, shade: q.shade })),
  );
  ctx.textAlign = 'left';
  return { top: y, bottom: y + (l.lines.length - 1) * l.lead, size: l.size };
}

/** A soft dark fade up from the bottom (or down from the top) of one slide, for small light words over a photo. */
export function fade(ctx: Ctx, x: number, h: number, k: number, top = false, w = SW, foot = SH) {
  const g = top ? ctx.createLinearGradient(0, 0, 0, h) : ctx.createLinearGradient(0, foot, 0, foot - h);
  g.addColorStop(0, `rgba(12,12,14,${k})`);
  g.addColorStop(0.45, `rgba(12,12,14,${k * 0.62})`);
  g.addColorStop(1, 'rgba(12,12,14,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x, top ? 0 : foot - h, w, h);
}

export type SlideData = {
  pics: Pic[];
  /** The same photos placed for a slide with something coming in from the left. They must stay inside the rows and right edges `pics` spills over. */
  tight?: Pic[];
  words?: Words[];
  /** The same slide when nothing comes in from the left: it takes the room that leaves. Never past the right edge. */
  open?: { pics: Pic[]; words: Words[] };
  fields?: Field[];
  /** Under the photos, over them, and over the words. */
  under?: (a: SlideArgs) => void;
  mid?: (a: SlideArgs) => void;
  top?: (a: SlideArgs) => void;
  /** Space kept between things (default 14). */
  gap?: number;
  /** Cover and end slides: which shared photos. */
  fixed?: number[];
  samples?: Slide['samples'];
};

export function slide(d: SlideData): Slide {
  const gap = d.gap ?? 14;
  const n = d.pics.length ? Math.max(...d.pics.map((q) => q.p)) + 1 : 0;
  const s: Slide = {
    ...(d.fixed ? { fixed: d.fixed } : { slots: n }),
    fields: d.fields ?? [],
    ...(d.samples ? { samples: d.samples } : {}),
    draw(a) {
      d.under?.(a);
      const free = !comesIn(a, 0, SH);
      const o = free && d.open;
      (o ? o.pics : d.tight && !free ? d.tight : d.pics).forEach((q, j) => {
        let b: Box = { x: q.x, y: q.y, w: q.w, h: q.h };
        if (q.flow) {
          const c = comesIn(a, q.y + 1, q.y + q.h - 1);
          const l = c ? c + (q.gut ?? 0) : 0;
          b = { ...b, x: l, w: q.x + q.w - l };
        } else if (!q.over) b = clear(a, b, gap + (q.edge ?? 0));
        pic(a, a.photos[q.p], q, b, 0.05 + j * 0.1);
      });
      d.mid?.(a);
      (o ? o.words : d.words)?.forEach((q) => words(a, q, gap));
      d.top?.(a);
    },
  };
  spill.set(
    s,
    d.pics.map(bounds).filter((b) => b.x + b.w > SW).map((b) => ({ ...b, x: b.x - SW })),
  );
  return s;
}

/** The body caption field every design here uses. */
export const note: Field = { key: 'note', label: 'Caption', labelHi: 'कैप्शन', value: '' };

/** Ink on a paper colour: the dark one or the light one, whichever reads. */
export const inkOn = (paper: string, dark = '#1D1C1A', light = '#FBF9F4') => (contrast(paper, dark) >= contrast(paper, light) ? dark : light);

/** Paints the whole strip one colour (the grounds must be under every photo, or a slide would cover what its neighbour sent over). */
export const plain = (ctx: Ctx, w: number, h: number, col: string) => {
  ctx.fillStyle = col;
  ctx.fillRect(0, 0, w, h);
};

/** Neutral captions: they fit a birthday, a trip or an ordinary week. [English, Hinglish, Hindi] */
const LINES: [string, string, string][] = [
  ['Where it started', 'Jahan se shuru hua', 'जहाँ से शुरू हुआ'],
  ['Everyone in one place', 'Sab ek hi jagah', 'सब एक ही जगह'],
  ['We stayed a little longer', 'Thodi der aur ruke', 'थोड़ी देर और रुके'],
  ['Before the light went', 'Roshni jaane se pehle', 'रोशनी जाने से पहले'],
  ['That smile', 'Woh muskaan', 'वो मुस्कान'],
  ['Nobody checked the time', 'Kisi ne ghadi nahi dekhi', 'किसी ने घड़ी नहीं देखी'],
  ['The long way back', 'Wapsi ka lamba raasta', 'वापसी का लंबा रास्ता'],
  ['Keep this one', 'Yeh wali sambhal ke rakhna', 'यह वाली सँभालकर रखना'],
  ['A slow morning', 'Aaram wali subah', 'आराम वाली सुबह'],
  ['Same people, new place', 'Wahi log, nayi jagah', 'वही लोग, नई जगह'],
  ['Talking about nothing', 'Idhar udhar ki baatein', 'इधर-उधर की बातें'],
  ['My favourite hour', 'Mera favourite waqt', 'मेरा पसंदीदा वक़्त'],
  ['Almost all of us', 'Lagbhag sab', 'लगभग सब'],
  ['A quiet corner', 'Ek shaant kona', 'एक शांत कोना'],
  ['Just before we left', 'Nikalne se theek pehle', 'निकलने से ठीक पहले'],
  ['Still my favourite', 'Ab bhi favourite', 'अब भी सबसे पसंदीदा'],
  ['The walk after lunch', 'Lunch ke baad ki walk', 'खाने के बाद की सैर'],
  ['Late afternoon', 'Shaam hone ko thi', 'शाम होने को थी'],
  ['One more, for luck', 'Ek aur, bas aise hi', 'एक और, बस यूँ ही'],
  ['Nowhere to be', 'Kahin jaana nahi tha', 'कहीं जाना नहीं था'],
  ['The part I remember', 'Jo mujhe yaad hai', 'जो मुझे याद है'],
];

/** Eight captions for a design's body slides, starting at `from` in the list, in the shape `SeqSpec.bank` takes. */
export function captions(from: number, n = 8): SeqSpec['bank'] {
  const pick = (c: 0 | 1 | 2) => Array.from({ length: n }, (_, i) => ({ note: LINES[(from + i) % LINES.length][c] }));
  return { en: pick(0), hinglish: pick(1), hindi: pick(2) };
}

/** The cover's title and the end slide's line, as fields. */
export const titleField = (value: string): Field => ({ key: 'title', label: 'Title', labelHi: 'टाइटल', value, group: ['Cover', 'कवर'] });
export const subField = (value: string): Field => ({ key: 'sub', label: 'Small line', labelHi: 'छोटी लाइन', value });
export const endField = (value: string): Field => ({ key: 'end', label: 'Last line', labelHi: 'आख़िरी लाइन', value, group: ['Last slide', 'आख़िरी स्लाइड'] });

export const UNIT: SeqSpec['unit'] = { en: ['Page', 'Pages'], hi: ['पेज', 'पेज'] };
export const BADGE = (min: number, max: number): SeqSpec['badge'] => ({ en: `${min + 2}–${max + 2} slides`, hi: `${min + 2}–${max + 2} स्लाइड` });
