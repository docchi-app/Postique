import { behind, colourLuma, contrast, lumaBehind } from './luma';
import { currentStyle, motionOverride } from './typestyle';
import { logText, textLog } from './textlog';
import { intercept, moving } from './moved';
import { multi } from './lines';

export { fontPx, reachDown, reachUp } from './textlog';

/*
 * Text that works in English, Hindi and Hinglish.
 *
 * Devanagari letters join up: a consonant, a virama and the next consonant make one conjunct, and
 * vowel signs (matras) sit around their consonant. Drawing such text one code point at a time
 * pulls the pieces apart, so the helpers here never split a Devanagari word for drawing.
 */

const DEVA = /[ऀ-ॿ꣠-ꣿ]/;

/** True when the text has any Devanagari in it. */
export const isDevanagari = (s: string) => DEVA.test(s);

/** Devanagari stacks marks above and below the line, so its lines need more room. */
export const DEVA_LINE = 1.25;
/** Line-height multiplier for text: 1.25 when it has Devanagari, otherwise 1 (so English is unchanged). */
export const lineScale = (s: string) => (DEVA.test(s) ? DEVA_LINE : 1);

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
const easeBack = (x: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const v = clamp01(x);
  return 1 + c3 * Math.pow(v - 1, 3) + c1 * Math.pow(v - 1, 2);
};

// -------------------------------------------------------------------------------------------
// Segmentation

type Segmenter = { segment(s: string): Iterable<{ segment: string }> };
const seg: Segmenter | null =
  typeof Intl !== 'undefined' && 'Segmenter' in Intl ? new (Intl as unknown as { Segmenter: new (l?: string, o?: object) => Segmenter }).Segmenter(undefined, { granularity: 'grapheme' }) : null;

const MARK = /^[\p{M}‌‍️]/u;

/** Fallback when Intl.Segmenter is missing: a letter plus its marks, and conjunct links (virama + consonant). */
function fallbackClusters(s: string): string[] {
  const out: string[] = [];
  let joins = false;
  for (const ch of s) {
    if (out.length && (MARK.test(ch) || joins)) out[out.length - 1] += ch;
    else out.push(ch);
    // After a virama or a joiner, the next letter belongs to the same cluster.
    joins = ch === '्' || ch === '‍';
  }
  return out;
}

const cache = new Map<string, string[]>();
const wordCache = new Map<string, string[]>();
const cap = (m: Map<string, unknown>) => m.size > 400 && m.clear();

/** Grapheme clusters of a string: user-perceived characters, safe to cut between. Cached. */
export function graphemes(s: string): string[] {
  let hit = cache.get(s);
  if (hit) return hit;
  cap(cache);
  hit = seg ? Array.from(seg.segment(s), (x) => x.segment) : fallbackClusters(s);
  cache.set(s, hit);
  return hit;
}

/** Words, keeping the spaces: ["दोस्ती ", "हमेशा"]. Cached. */
export function words(s: string): string[] {
  let hit = wordCache.get(s);
  if (hit) return hit;
  cap(wordCache);
  hit = s.match(/\S+\s*|\s+/g) ?? [];
  wordCache.set(s, hit);
  return hit;
}

/**
 * The pieces a per-letter animation may move on their own: graphemes for Latin, whole words for
 * Devanagari (where a lone cluster can lose its half-forms).
 */
export function animUnits(s: string): string[] {
  return DEVA.test(s) ? words(s) : graphemes(s);
}

/** Cuts a string to at most `n` clusters, never in the middle of one. */
export function cutClusters(s: string, n: number) {
  return n >= s.length ? s : graphemes(s).slice(0, Math.max(0, n)).join('');
}

// -------------------------------------------------------------------------------------------
// Measuring, cached per font and string

const widths = new Map<string, number>();
export function measure(ctx: CanvasRenderingContext2D, s: string): number {
  const key = ctx.font + '|' + s;
  let w = widths.get(key);
  if (w === undefined) {
    if (widths.size > 1500) widths.clear();
    w = ctx.measureText(s).width;
    widths.set(key, w);
  }
  return w;
}

const sizes = new Map<string, number>();
/** Font size in px from a CSS font string. */
function fontSize(font: string) {
  let v = sizes.get(font);
  if (v === undefined) {
    v = parseFloat(/([\d.]+)px/.exec(font)?.[1] ?? '16');
    if (sizes.size > 200) sizes.clear();
    sizes.set(font, v);
  }
  return v;
}

// -------------------------------------------------------------------------------------------
// paintText

export type PaintOpts = {
  /** Width of a round line in the letters' own colour, drawn round them (a design's `thicken`). */
  thick?: number;
  /** Letters wiped into fogged glass: a soft edge, and a thin line of water under each. Only with `thick`. */
  wet?: boolean;
  /** Seconds into the animation, and when this text's intro starts. Used by the non-original text animations. */
  t?: number;
  start?: number;
  /** The text sits over a photo: Auto colour looks at the picture behind it. */
  photo?: boolean;
  /** Darkening already painted between the photo and the text (0–1), such as a bottom gradient. */
  shade?: number;
  /** Do not recolour this text, whatever colour the user picked (text on a coloured shape). */
  keep?: boolean;
  /** Skip effects and animation (small print). Colour rules still apply unless `keep`. */
  plain?: boolean;
};

const INK = '#0B0B0C';
const lumaOfInk = colourLuma(INK);

/** Scale of design units to device pixels: shadows and blurs ignore the canvas transform. */
const pxScale = (m: DOMMatrix) => Math.hypot(m.a, m.b) || 1;

type Look = {
  fill: string | CanvasGradient | CanvasPattern;
  /** Outline / opposite colour. */
  edge: string;
  glow: string;
  scrim: boolean;
  scrimLight: boolean;
};
const look: Look = { fill: '#fff', edge: '#000', glow: '#fff', scrim: false, scrimLight: false };

/** Works out the text colour: the user's pick, or the template's own unless it cannot be read. */
function chooseLook(ctx: CanvasRenderingContext2D, o: PaintOpts, x0: number, y0: number, x1: number, y1: number, m: DOMMatrix) {
  const st = currentStyle();
  const tplFill = ctx.fillStyle;
  let fill: string | CanvasGradient | CanvasPattern = tplFill;
  const fillL = typeof tplFill === 'string' ? colourLuma(tplFill) : -1;
  let L = fillL;
  look.scrim = false;
  if (!o.keep && st.colour !== 'auto') {
    fill = st.colour === 'white' ? '#FFFFFF' : st.colour === 'black' ? INK : st.accent;
    L = st.colour === 'white' ? 1 : st.colour === 'black' ? lumaOfInk : colourLuma(st.accent);
    // The colour stays the person's choice, but if it would vanish into the photo it gets the same
    // soft shadow or halo Auto uses.
    if (o.photo && L >= 0) {
      lumaBehind(m, x0, y0, x1, y1);
      if (behind.found) {
        const k = Math.pow(1 - (o.shade ?? 0), 2.2);
        const bg = behind.mean * k;
        const sd = behind.sd * k;
        const worst = L >= bg ? Math.min(1, bg + 0.6 * sd) : Math.max(0, bg - 0.6 * sd);
        if (contrast(L, worst) < 2) {
          look.scrim = true;
          look.scrimLight = L <= 0.4;
        }
      }
    }
  } else if (!o.keep && o.photo && L >= 0) {
    lumaBehind(m, x0, y0, x1, y1);
    if (behind.found) {
      // `shade` is the alpha of a black layer painted over the photo; light drops by about its 2.2 power.
      const k = Math.pow(1 - (o.shade ?? 0), 2.2);
      const bg = behind.mean * k;
      const sd = behind.sd * k;
      // Against a busy picture, judge against its worst part for this colour: the lighter parts for
      // light text, the darker parts for dark text.
      const worst = (l: number) => (l >= bg ? Math.min(1, bg + 0.6 * sd) : Math.max(0, bg - 0.6 * sd));
      // Big type stays readable at a lower contrast.
      const px = fontSize(ctx.font);
      const need = px >= 64 ? 1.8 : px >= 40 ? 2.2 : 3;
      if (contrast(L, worst(L)) < need) {
        const cw = contrast(1, worst(1));
        const cb = contrast(lumaOfInk, worst(lumaOfInk));
        const white = cw >= cb;
        fill = white ? '#FFFFFF' : INK;
        L = white ? 1 : lumaOfInk;
        // Still hard to read (busy mid-tones): a soft shadow or halo behind it.
        if (Math.max(cw, cb) < 3.4) {
          look.scrim = true;
          look.scrimLight = !white;
        }
      }
    }
  }
  look.fill = fill;
  const light = L < 0 ? true : L > 0.4;
  look.edge = light ? 'rgba(0,0,0,0.85)' : 'rgba(255,255,255,0.9)';
  const accL = colourLuma(st.accent);
  look.glow = accL >= 0 && Math.abs(accL - L) > 0.2 ? st.accent : light ? 'rgba(0,0,0,0.75)' : 'rgba(255,255,255,0.85)';
  return L;
}

/** Draws the letters (not the label box) of `s`, left-aligned at (x, y), with the effect. */
function glyphs(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, k: number, effect: string) {
  const fill = look.fill;
  if (effect === 'outline') {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;
    ctx.lineWidth = Math.max(1.2, size * 0.16);
    ctx.strokeStyle = look.edge;
    ctx.strokeText(s, x, y);
    ctx.restore();
    ctx.fillStyle = fill;
    ctx.fillText(s, x, y);
  } else if (effect === 'shadow') {
    ctx.save();
    ctx.shadowColor = look.scrim && look.scrimLight ? 'rgba(255,255,255,0.75)' : 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = size * 0.12 * k;
    ctx.shadowOffsetX = size * 0.035 * k;
    ctx.shadowOffsetY = size * 0.07 * k;
    ctx.fillStyle = fill;
    ctx.fillText(s, x, y);
    ctx.restore();
  } else if (effect === 'glow') {
    ctx.save();
    ctx.shadowColor = look.glow;
    ctx.shadowBlur = size * 0.45 * k;
    ctx.fillStyle = fill;
    ctx.fillText(s, x, y);
    ctx.shadowBlur = size * 0.16 * k;
    ctx.fillText(s, x, y);
    ctx.restore();
  } else if (look.scrim) {
    ctx.save();
    ctx.shadowColor = look.scrimLight ? 'rgba(255,255,255,0.55)' : 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = size * 0.22 * k;
    ctx.fillStyle = fill;
    ctx.fillText(s, x, y);
    ctx.restore();
  } else {
    ctx.fillStyle = fill;
    ctx.fillText(s, x, y);
  }
}

function labelBox(ctx: CanvasRenderingContext2D, left: number, y: number, w: number, size: number, str: string, accent: string, alpha: number) {
  const m = ctx.measureText(str);
  const asc = Math.max(m.actualBoundingBoxAscent || 0, size * 0.74);
  const desc = Math.max(m.actualBoundingBoxDescent || 0, size * 0.22);
  const px = size * 0.3;
  const py = size * 0.14;
  const h = asc + desc + py * 2;
  const bx = left - px;
  const by = y - asc - py;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = accent;
  const r = Math.min(h / 2, size * 0.28);
  const bw = w + px * 2;
  ctx.beginPath();
  ctx.moveTo(bx + r, by);
  ctx.arcTo(bx + bw, by, bx + bw, by + h, r);
  ctx.arcTo(bx + bw, by + h, bx, by + h, r);
  ctx.arcTo(bx, by + h, bx, by, r);
  ctx.arcTo(bx, by, bx + bw, by, r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

type Prep = { left: number; w: number; size: number; k: number; effect: string; mo: string; boxed: boolean; boxFill: string };
const S: Prep = { left: 0, w: 0, size: 0, k: 1, effect: 'none', mo: 'original', boxed: false, boxFill: '#fff' };

/** True when the text style changes nothing about this headline, so plain `fillText` is exact. */
function isNeutral(o: PaintOpts) {
  const st = currentStyle();
  if (o.plain) return st.colour === 'auto' || !!o.keep;
  return st.effect === 'none' && st.motion === 'original' && (!!o.keep || (st.colour === 'auto' && !o.photo));
}

/** Works out colour, effect and label for a headline of width `w` starting at `left`. */
function prepare(ctx: CanvasRenderingContext2D, o: PaintOpts, left: number, y: number, w: number) {
  const st = currentStyle();
  const size = fontSize(ctx.font);
  const m = ctx.getTransform();
  S.left = left;
  S.w = w;
  S.size = size;
  S.k = pxScale(m);
  S.effect = o.plain ? 'none' : st.effect;
  S.mo = o.plain ? 'original' : st.motion;
  chooseLook(ctx, o, left, y - size * 0.8, left + w, y + size * 0.25, m);
  S.boxed = false;
  S.boxFill = st.accent;
  if (S.effect === 'label') {
    // The label draws its own box, so the letters pick whichever of white or ink reads on it.
    S.boxed = true;
    S.effect = 'none';
    const al = colourLuma(st.accent);
    const darkText = al >= 0 && contrast(al, lumaOfInk) >= contrast(al, 1);
    if (!o.keep && st.colour === 'white') look.fill = '#FFFFFF';
    else if (!o.keep && st.colour === 'black') look.fill = INK;
    else if (!o.keep && st.colour === 'accent') {
      // Accent letters on an accent box would vanish: swap to an ink or white box.
      S.boxFill = darkText ? INK : '#FFFFFF';
      look.fill = st.accent;
    } else look.fill = darkText ? INK : '#FFFFFF';
    look.scrim = false;
    // A picked colour that would vanish into the accent box gets a neutral box instead.
    const fl = typeof look.fill === 'string' ? colourLuma(look.fill) : -1;
    const bl = colourLuma(S.boxFill);
    if (fl >= 0 && bl >= 0 && contrast(fl, bl) < 2) S.boxFill = fl > 0.4 ? INK : '#FFFFFF';
  }
}

/** Draws a whole string with the chosen animation (anything but the template's own). */
function animated(ctx: CanvasRenderingContext2D, str: string, y: number, o: PaintOpts) {
  const { left, w, size, k, effect, mo, boxed, boxFill } = S;
  const el = (o.t ?? 1e9) - (o.start ?? 0);
  if (mo !== 'original' && el < 0) return;
  if (mo === 'original' || el >= 2.4 || o.t === undefined) {
    if (boxed) labelBox(ctx, left, y, w, size, str, boxFill, 1);
    glyphs(ctx, str, left, y, size, k, effect);
    return;
  }
  const baseA = ctx.globalAlpha;
  if (mo === 'typewriter') {
    const parts = graphemes(str);
    const n = parts.length;
    const per = Math.min(0.07, Math.max(0.03, 1.1 / n));
    const shown = Math.min(n, Math.floor(el / per) + 1);
    if (boxed) labelBox(ctx, left, y, w, size, str, boxFill, easeOut(el / 0.25));
    glyphs(ctx, shown >= n ? str : parts.slice(0, shown).join(''), left, y, size, k, effect);
  } else if (mo === 'rise') {
    const ws = words(str);
    const gap = Math.min(0.1, 0.55 / Math.max(1, ws.length));
    if (boxed) labelBox(ctx, left, y, w, size, str, boxFill, easeOut(el / 0.35));
    let acc = '';
    for (let i = 0; i < ws.length; i++) {
      const p = easeOut((el - i * gap) / 0.6);
      if (p > 0) {
        ctx.globalAlpha = baseA * p;
        glyphs(ctx, ws[i], left + (acc ? measure(ctx, acc) : 0), y + (1 - p) * size * 0.6, size, k, effect);
      }
      acc += ws[i];
    }
  } else if (mo === 'pop') {
    const p = easeBack(el / 0.7);
    const cx = left + w / 2;
    const cy = y - size * 0.3;
    const sc = 0.35 + 0.65 * p;
    ctx.globalAlpha = baseA * clamp01(el / 0.3);
    ctx.translate(cx, cy);
    ctx.scale(sc, sc);
    ctx.translate(-cx, -cy);
    if (boxed) labelBox(ctx, left, y, w, size, str, boxFill, 1);
    glyphs(ctx, str, left, y, size, k * sc, effect);
  } else if (mo === 'fade') {
    ctx.globalAlpha = baseA * easeOut(el / 0.9);
    if (boxed) labelBox(ctx, left, y, w, size, str, boxFill, 1);
    glyphs(ctx, str, left, y, size, k, effect);
  } else {
    // slide
    const p = easeOut(el / 0.8);
    ctx.globalAlpha = baseA * p;
    ctx.translate(-(1 - p) * size * 1.1, 0);
    if (boxed) labelBox(ctx, left, y, w, size, str, boxFill, 1);
    glyphs(ctx, str, left, y, size, k, effect);
  }
}

const alignLeft = (align: CanvasTextAlign, x: number, w: number) => (align === 'center' ? x - w / 2 : align === 'right' || align === 'end' ? x - w : x);

/** Every letter `paint` fills also gets a round line of the same colour, `thick` wide, so it grows by half of that on each side. */
function thickly(ctx: CanvasRenderingContext2D, thick: number, paint: () => void) {
  const own = Object.getOwnPropertyDescriptor(ctx, 'fillText');
  const fill = ctx.fillText;
  ctx.fillText = function (this: CanvasRenderingContext2D, ...at: Parameters<CanvasRenderingContext2D['fillText']>) {
    this.save();
    this.lineJoin = this.lineCap = 'round';
    this.lineWidth = thick;
    this.strokeStyle = this.fillStyle;
    this.strokeText(...at);
    this.restore();
    fill.apply(this, at);
  };
  try {
    paint();
  } finally {
    if (own) Object.defineProperty(ctx, 'fillText', own);
    else delete (ctx as { fillText?: unknown }).fillText;
  }
}

/**
 * Draws a headline in the current text style, at (x, y) with the font, colour and alignment set on
 * ctx. With the default style (no effect, Auto colour, original animation) it is plain `fillText`.
 */
export function paintText(ctx: CanvasRenderingContext2D, str: string, x: number, y: number, o: PaintOpts = {}) {
  if (!str) return;
  if (str.includes('\n')) {
    multi(ctx, str, x, y, ctx.textAlign, (l) => measure(ctx, l), (l, ly) => paintText(ctx, l, x, ly, o));
    return;
  }
  if (moving(ctx)) {
    const w = measure(ctx, str);
    const same = { ...o };
    intercept(ctx, str, alignLeft(ctx.textAlign, x, w), y, w, () => paintText(ctx, str, x, y, same));
    return;
  }
  if (textLog.on) {
    const w = measure(ctx, str);
    logText(ctx, str, alignLeft(ctx.textAlign, x, w), y, w, fontSize(ctx.font), isDevanagari(str));
    return;
  }
  if (o.thick) {
    const { thick, wet, ...rest } = o;
    if (wet) {
      const own = ctx.fillStyle;
      ctx.fillStyle = 'rgba(250,253,255,0.8)';
      thickly(ctx, thick, () => paintText(ctx, str, x, y + 1.5, rest));
      const was = ctx.globalAlpha;
      ctx.fillStyle = own;
      ctx.globalAlpha = was * 0.4;
      thickly(ctx, thick + 1.6, () => paintText(ctx, str, x, y, rest));
      ctx.globalAlpha = was;
    }
    thickly(ctx, thick, () => paintText(ctx, str, x, y, rest));
    return;
  }
  if (isNeutral(o)) {
    ctx.fillText(str, x, y);
    return;
  }
  const w = measure(ctx, str);
  ctx.save();
  const left = alignLeft(ctx.textAlign, x, w);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  prepare(ctx, o, left, y, w);
  animated(ctx, str, y, o);
  ctx.restore();
}

/** How one piece of a per-letter animation sits: lift, sideways shift, opacity. */
export type Place = { dx: number; dy: number; a: number };

/**
 * Like paintText, for a headline whose template animates it piece by piece: each letter for Latin,
 * each word for Hindi (where a lone letter cluster could lose its joins). `place` says where each
 * piece goes; it is used while the template's own animation is selected. Any other text animation
 * replaces it and plays on the whole headline.
 */
export function paintUnits(ctx: CanvasRenderingContext2D, str: string, x: number, y: number, o: PaintOpts, place: (i: number, out: Place) => void) {
  if (!str) return;
  if (str.includes('\n')) {
    // one animation clock for all lines: the pieces of line 2 count on from line 1 (the break takes a space's place)
    let n = 0;
    multi(ctx, str, x, y, ctx.textAlign, (l) => animUnits(l).reduce((a, u) => a + measure(ctx, u), 0), (l, ly) => {
      const from = n;
      n += animUnits(l).length + 1;
      paintUnits(ctx, l, x, ly, o, (i, out) => place(from + i, out));
    });
    return;
  }
  const units = animUnits(str);
  const ws = units.map((u) => measure(ctx, u));
  const total = ws.reduce((a, b) => a + b, 0);
  if (moving(ctx)) {
    // the pieces' places are asked for now: `place` may read what the template changes later
    const at = units.map((_, i) => {
      const p = { dx: 0, dy: 0, a: 1 };
      place(i, p);
      return p;
    });
    const same = { ...o };
    intercept(ctx, str, alignLeft(ctx.textAlign, x, total), y, total, () => paintUnits(ctx, str, x, y, same, (i, out) => void Object.assign(out, at[i])));
    return;
  }
  if (textLog.on) {
    logText(ctx, str, alignLeft(ctx.textAlign, x, total), y, total, fontSize(ctx.font), isDevanagari(str));
    return;
  }
  const neutral = isNeutral(o);
  ctx.save();
  const left = alignLeft(ctx.textAlign, x, total);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  if (!neutral) prepare(ctx, o, left, y, total);
  if (!neutral && S.mo !== 'original') {
    animated(ctx, str, y, o);
    ctx.restore();
    return;
  }
  const baseA = ctx.globalAlpha;
  if (!neutral && S.boxed) labelBox(ctx, left, y, total, S.size, str, S.boxFill, 1);
  let cx = left;
  for (let i = 0; i < units.length; i++) {
    PLACE.dx = 0;
    PLACE.dy = 0;
    PLACE.a = 1;
    place(i, PLACE);
    ctx.globalAlpha = baseA * PLACE.a;
    if (neutral) {
      ctx.fillText(units[i], cx + PLACE.dx, y + PLACE.dy);
    } else glyphs(ctx, units[i], cx + PLACE.dx, y + PLACE.dy, S.size, S.k, S.effect);
    cx += ws[i];
  }
  ctx.restore();
}
const PLACE: Place = { dx: 0, dy: 0, a: 1 };

/**
 * Text set around a circle, like the spinning badge on Cover story. Latin goes letter by letter;
 * Hindi goes word by word so no letter is pulled off its marks. Draws around the origin, with the
 * top of the ring at -radius. Rotate the canvas first to spin it.
 */
export function ringText(ctx: CanvasRenderingContext2D, label: string, radius: number) {
  if (!isDevanagari(label)) {
    const step = (Math.PI * 2) / label.length;
    for (const [i, c] of [...label].entries()) {
      ctx.save();
      ctx.rotate(i * step);
      ctx.fillText(c, -3, -radius);
      ctx.restore();
    }
    return;
  }
  const ws = words(label).map((w) => w.trimEnd()).filter(Boolean);
  const gap = ctx.measureText('  ').width;
  const widths = ws.map((w) => ctx.measureText(w).width);
  const total = widths.reduce((a, b) => a + b, 0) + gap * ws.length;
  let at = 0;
  ctx.save();
  ctx.textAlign = 'center';
  ws.forEach((w, i) => {
    const mid = at + widths[i] / 2;
    ctx.save();
    ctx.rotate((mid / total) * Math.PI * 2);
    ctx.fillText(w, 0, -radius);
    ctx.restore();
    at += widths[i] + gap;
  });
  ctx.restore();
}

/**
 * The headline's own intro progress: the template's usual `prog(...)` normally, and 1 while a
 * text animation is chosen (paintText then plays the animation instead).
 */
export function hprog(p: number) {
  return motionOverride() ? 1 : p;
}
