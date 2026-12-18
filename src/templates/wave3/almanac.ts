/*
 * "Almanac Light": the look the two Wrapped templates (w3-wrapped12 carousel, w3-wrapped12-reel) share (season 1, D-061).
 * The year is a photobook: bone paper, each photo in a mat window with a fine bevel, a folio numeral and the month
 * (English + Devanagari) beside it like a catalogue entry. Design source: scout/2026-12 docs/team/mockups/scout-2026-12-r5
 * (wrapped-carousel.html, wrapped-reel.html). The mockups are 1080 px wide; one design unit is 3 mockup px (`px()`).
 *
 * What lives here (both templates import it): the palette, the mat + bevel, month names, the folio chip, letter-spaced
 * runs, copy helpers, and `panoPlace` / `panoCover`, the seam-safe crop of a photo that runs across two slides.
 * Type (Q1, season-1.md): the app's own faces. Instrument Serif stands in for Cormorant (numerals, italic captions; it is
 * heavier than Cormorant Light, so numerals read a little bolder than the mockup), Space Mono for the DM Mono labels,
 * Anek Devanagari (the stack's fallback) for Hindi, or Tiro when the person's type style loads it.
 */
import { fitted, ladder } from '../../engine/resize';
import { noteCover } from '../../engine/luma';
import { noteSize, probe } from '../../engine/probe';
import { drawPlaceholder } from '../../engine/placeholder';
import { ellipsize, photoIn, spaced } from '../../engine/draw';
import { graphemes, isDevanagari, words } from '../../engine/text';
import type { Img } from '../../engine/types';

export const BONE = '#F1ECE3';
export const INK = '#1C1916';
export const GREY = '#8A8178';
/** Caption ink: between INK and GREY, for the small italic lines. */
export const CAPTION = '#4A443E';
export const SINDOOR = '#9E2B1C';
export const BEVEL = '#FBF8F2';

/** Mockup pixels (1080 wide) to design units (360 wide). */
export const px = (n: number) => n / 3;

export const pad2 = (n: number) => String(n).padStart(2, '0');

export const MONTH_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const MONTH_HI = ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
export const MONTH_SHORT_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** Hindi months are short already; the index chip uses the full word. */
export const MONTH_SHORT_HI = MONTH_HI;

/** Small fixed labels, in the language of the cover line (Devanagari there gives Hindi labels, anything else English). */
export function labels(hi: boolean) {
  return hi
    ? { vol: 'खंड', panorama: 'पैनोरमा', index: 'सूची', of: '/ 12' }
    : { vol: 'Vol.', panorama: 'Panorama', index: 'Index', of: '/ 12' };
}

/* ── Type ─────────────────────────────────────────────────────────────────────────────────────────────────────── */

/** Width of a letter-spaced line, the way `spaced()` lays it out (Hindi spaces words, not letters). */
export function trackedWidth(ctx: CanvasRenderingContext2D, s: string, sp: number) {
  const dev = isDevanagari(s);
  const parts = dev ? words(s).map((w) => w.trimEnd()) : graphemes(s);
  const gap = dev ? ctx.measureText(' ').width : 0;
  return parts.reduce((a, c) => a + ctx.measureText(c).width, 0) + (sp + gap) * Math.max(0, parts.length - 1);
}

export type Run = { t: string; col: string; font: string };

/**
 * A letter-spaced line made of runs in different colours or weights ("VOL. 2026 · 00/12" with the 00 in the accent), left,
 * right or centre aligned on x. Latin runs are upper-cased by the caller; the space between runs is kept inside the text.
 */
export function runs(ctx: CanvasRenderingContext2D, list: Run[], x: number, y: number, align: 'left' | 'right', sp: number, maxW = Infinity) {
  const width = (r: Run) => {
    ctx.font = r.font;
    return trackedWidth(ctx, r.t, sp);
  };
  let ws = list.map(width);
  // Runs touch (a trailing space is part of the earlier run's width), with one letter gap between them.
  let total = ws.reduce((a, b) => a + b, 0) + sp * (list.length - 1);
  // Too long (a long caption typed in): cut from the end with an ellipsis, so the line stops before its neighbour starts.
  while (total > maxW && list.length) {
    const last = list[list.length - 1];
    ctx.font = last.font;
    const avail = maxW - (total - ws[ws.length - 1] + sp);
    if (avail > ctx.measureText('…').width * 2) list = [...list.slice(0, -1), { ...last, t: ellipsize(ctx, last.t, avail, sp) }];
    else list = list.slice(0, -1);
    ws = list.map(width);
    total = ws.reduce((a, b) => a + b, 0) + sp * Math.max(0, list.length - 1);
    if (avail > 0 && list.length && list[list.length - 1].t.endsWith('…')) break;
  }
  let cx = align === 'left' ? x : x - total;
  list.forEach((r, i) => {
    ctx.font = r.font;
    ctx.fillStyle = r.col;
    spaced(ctx, r.t, cx, y, sp, 'left');
    cx += ws[i] + sp;
  });
  ctx.textAlign = 'left';
  return total;
}

/**
 * One line that must fit `maxW`: shrunk from `size` toward `min`, then cut with an ellipsis. Sets ctx.font to the size it
 * used and returns the text to draw. `make` builds the font for a size.
 */
export function oneLine(ctx: CanvasRenderingContext2D, make: (s: number) => string, text: string, maxW: number, size: number, min: number, onShrink?: (from: number, to: number) => void) {
  let s = size;
  ctx.font = make(s);
  while (s - 1 >= min && ctx.measureText(text).width > maxW) {
    s -= 1;
    ctx.font = make(s);
  }
  if (s < size) onShrink?.(size, s);
  return ctx.measureText(text).width > maxW ? ellipsize(ctx, text, maxW) : text;
}

/** "Upper-case" for a mono label: Latin goes to capitals, Devanagari (no case) stays. */
export const caps = (s: string) => (isDevanagari(s) ? s : s.toUpperCase());

/** Splits a label so its last two words can be drawn in ink and the rest grey ("A year in | twelve frames"). One or two words: all ink. */
export function tail2(s: string): [string, string] {
  const w = s.trim().split(/\s+/);
  if (w.length <= 2) return ['', s.trim()];
  return [w.slice(0, -2).join(' ') + ' ', w.slice(-2).join(' ')];
}

/** The last word of a title ("2026, filed.") apart, for the accent. */
export function lastWord(s: string): [string, string] {
  const i = s.trimEnd().lastIndexOf(' ');
  return i < 0 ? ['', s] : [s.slice(0, i + 1), s.slice(i + 1)];
}

/* ── Paper, mat, chips ────────────────────────────────────────────────────────────────────────────────────────── */

export const BEVEL_W = px(5);
export const RING_W = px(1);

/** The bevel (5 px) and a faint outer line around a window at (x, y, w, h). Paint the photo into the window after it. */
export function frame(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, b = BEVEL_W) {
  if (b <= 0) return;
  ctx.fillStyle = 'rgba(28,25,22,0.18)';
  ctx.fillRect(x - b - RING_W, y - b - RING_W, w + 2 * (b + RING_W), h + 2 * (b + RING_W));
  ctx.fillStyle = BEVEL;
  ctx.fillRect(x - b, y - b, w + 2 * b, h + 2 * b);
}

/** The mat: the bevelled window, then the photo clipped to it. */
export function mat(ctx: CanvasRenderingContext2D, img: Img | undefined, x: number, y: number, w: number, h: number, o: { bevel?: number; zoom?: number } = {}) {
  frame(ctx, x, y, w, h, o.bevel ?? BEVEL_W);
  photoIn(ctx, img, () => (ctx.beginPath(), ctx.rect(x, y, w, h)), x, y, w, h, o.zoom ?? 1);
  insetShade(ctx, x, y, w, h);
}

/** The window's inner top edge, a thin shade (the mockup's `inset 0 1px 3px`). */
export function insetShade(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const g = ctx.createLinearGradient(0, y, 0, y + px(4));
  g.addColorStop(0, 'rgba(0,0,0,0.22)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, px(4));
  const g2 = ctx.createLinearGradient(x, 0, x + px(3), 0);
  g2.addColorStop(0, 'rgba(0,0,0,0.12)');
  g2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g2;
  ctx.fillRect(x, y, px(3), h);
}

/** The bone paper of one slide at x (strip units). */
export function paper(ctx: CanvasRenderingContext2D, x: number, w: number, h: number) {
  ctx.fillStyle = BONE;
  ctx.fillRect(x, 0, w, h);
}

/**
 * A frame-number chip on the top-left corner of a plate (the index's contact-sheet look): bone, opaque, so the number never sits on the photo.
 * `name` adds the month after the number. Returns the chip width.
 */
export function chip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  n: number,
  o: { size: number; col: string; font: (s: number, italic?: boolean) => string; name?: string; nameHi?: boolean; nameCol?: string },
) {
  const numeral = pad2(n);
  ctx.font = o.font(o.size);
  const nw = ctx.measureText(numeral).width;
  const padL = px(6);
  const padR = px(12);
  const padY = px(3);
  let w = padL + nw + padR;
  let nameW = 0;
  const nameSize = o.size * 0.62;
  if (o.name) {
    ctx.font = o.font(nameSize, !o.nameHi);
    nameW = ctx.measureText(o.name).width;
    w += px(10) + nameW;
  }
  const h = o.size * 1.0 + padY * 2;
  ctx.fillStyle = BONE;
  ctx.fillRect(x - px(1), y - px(1), w, h);
  ctx.textAlign = 'left';
  ctx.fillStyle = o.col;
  ctx.font = o.font(o.size);
  const base = y - px(1) + padY + o.size * 0.76;
  ctx.fillText(numeral, x - px(1) + padL, base);
  if (o.name) {
    ctx.font = o.font(nameSize, !o.nameHi);
    ctx.fillStyle = o.nameCol ?? INK;
    ctx.fillText(o.name, x - px(1) + padL + nw + px(10), base);
  }
  return w;
}

/* ── The seam-safe panorama crop (MUST 5) ─────────────────────────────────────────────────────────────────────── */

/** How far (of the window's width) a face or the point of interest stays from the seam. */
export const SEAM_CLEAR = 0.15;
/** Where the slide aims (a little beyond the minimum, so a face is not left right on the line). */
const SEAM_AIM = 0.17;

export type PanoPlace = {
  /** Zoom on top of the cover fit (1 = the photo just covers the window). */
  zoom: number;
  /** Where the window sits on the photo: 0..1 of the overflow, left→right and top→bottom (as `cover()` takes them). */
  fx: number;
  fy: number;
  /** Distance of the subject from the seam, in window widths (≥ SEAM_CLEAR when the crop could be made safe). */
  clear: number;
  /** The subject lies whole inside the window (not cut by its left or right edge). */
  inside: boolean;
  /** The subject (face or focus) as found, in 0..1 of the photo; null when nothing was found. */
  subject: { a: number; b: number } | null;
};

type Subj = { a: number; b: number; ya: number; yb: number };

/** What we know to keep in frame, for the photo: all faces, the biggest face alone, or a focus point. */
function subjectsOf(img: Img): Subj[] {
  const info = img.info;
  const ready = !!info && info.state !== 'pending';
  if (ready && info!.faces.length) {
    const fs = info!.faces;
    const box = (list: typeof fs): Subj => ({
      a: Math.max(0, Math.min(...list.map((f) => f.x))),
      b: Math.min(1, Math.max(...list.map((f) => f.x + f.w))),
      ya: Math.max(0, Math.min(...list.map((f) => f.y - f.h * 0.5))),
      yb: Math.min(1, Math.max(...list.map((f) => f.y + f.h * 1.2))),
    });
    const big = [...fs].sort((p, q) => q.w * q.h - p.w * p.h)[0];
    return fs.length > 1 ? [box(fs), box([big])] : [box(fs)];
  }
  const pt = ready && info!.kind === 'saliency' ? info!.focus : !info ? img.sample?.focus : null;
  if (pt) return [{ a: Math.max(0, pt.x - 0.03), b: Math.min(1, pt.x + 0.03), ya: Math.max(0, pt.y - 0.16), yb: Math.min(1, pt.y + 0.16) }];
  return [];
}

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const ZOOMS = Array.from({ length: 30 }, (_, i) => 1 + i * 0.05); // 1 to 2.45 in steps of 0.05

/**
 * Where a photo goes in the panorama window (w × h, the seam in its middle). The window is the shortest move that keeps the
 * subject in frame; if that leaves a face or the focus within SEAM_CLEAR of the seam, the photo is zoomed (the least that
 * works, up to 2.45×) and slid so the subject sits in the left or right third. A portrait photo ends up as a band of itself:
 * that is the design (the slot hint says "wide photo"). A face too big to clear the seam by SEAM_CLEAR is placed whole in one half
 * (up to 1.6× zoom, else the left half with more crop); a face wider than a half goes as far from the seam as it can. A person's own top / centre / bottom pick still sets the up-and-down position. Pure: same
 * inputs, same answer, in the preview and in a saved file.
 */
export function panoPlace(img: Img, w: number, h: number, fy0 = 0.5): PanoPlace {
  const s0 = Math.max(w / img.w, h / img.h);
  const sets = subjectsOf(img);
  const bias = img.bias && img.bias !== 'auto' ? { top: 0, centre: 0.5, bottom: 1, auto: 0.5 }[img.bias] : null;

  const finish = (z: number, L: number, subj: Subj | null): PanoPlace => {
    const dw = img.w * s0 * z;
    const dh = img.h * s0 * z;
    const winx = w / dw;
    const winy = h / dh;
    const spanX = 1 - winx;
    const spanY = 1 - winy;
    // Up and down: the template's own spot, moved the shortest way to keep the subject in view.
    let T = bias ?? fy0;
    let top = T * spanY;
    if (bias === null && subj && spanY > 1e-4) {
      const lo = subj.yb - winy;
      const hi = subj.ya;
      top = lo <= hi ? clamp(top, lo, hi) : (subj.ya + subj.yb) / 2 - winy / 2;
      top = clamp(top, 0, spanY);
      T = top / spanY;
    }
    const pa = subj ? (subj.a - L) / winx : 0.5;
    const pb = subj ? (subj.b - L) / winx : 0.5;
    const clear = !subj ? 1 : pb <= 0.5 ? 0.5 - pb : pa >= 0.5 ? pa - 0.5 : 0;
    const inside = !subj || (pa >= 0.01 && pb <= 0.99);
    return { zoom: z, fx: spanX > 1e-4 ? L / spanX : 0.5, fy: spanY > 1e-4 ? T : fy0, clear, inside, subject: subj ? { a: subj.a, b: subj.b } : null };
  };

  if (!sets.length) return finish(1, (1 - w / (img.w * s0)) / 2, null);

  let best = null as { score: number; z: number; L: number; s: Subj } | null;
  for (const s of sets) {
    for (const z of ZOOMS) {
      const dw = img.w * s0 * z;
      const winx = w / dw;
      const spanX = 1 - winx;
      const L0 = spanX / 2;
      // The plain placement first (the shortest move that keeps the subject in view), then sliding left or right of the seam.
      const plain = clamp(L0, Math.max(0, s.b - winx), Math.min(spanX, s.a));
      const aim = (pb: number) => clamp(s.b - pb * winx, 0, spanX); // the window that puts the subject's right edge at pb
      const aimR = (pa: number) => clamp(s.a - pa * winx, 0, spanX); // ... or its left edge at pa
      // Slides that clear the seam by SEAM_AIM, whole-in-one-half slides (just off the seam), and the two extremes (the subject at the window's left or right end).
      const cands = [plain, aim(0.5 - SEAM_AIM), aimR(0.5 + SEAM_AIM), aim(0.48), aimR(0.52), aimR(0.02), aim(0.98)];
      for (const L of cands) {
        const pa = (s.a - L) / winx;
        const pb = (s.b - L) / winx;
        const inside = pa >= 0.01 && pb <= 0.99;
        const clear = pb <= 0.5 ? 0.5 - pb : pa >= 0.5 ? pa - 0.5 : 0;
        // Tiers, best first. 1: clear of the seam by SEAM_CLEAR (the smallest zoom, then the smallest slide). 2: a face too big for that sits whole in
        // one half (zoom up to 1.6, the smaller the better). 3: whole in the left half at more zoom (more crop). 4: no way to keep a face off the
        // seam (wider than a half): the face centre as far from it as it will go.
        let score: number;
        if (inside && clear >= SEAM_CLEAR - 1e-6) score = 10 - z - Math.abs(L - plain) * 0.01;
        else if (inside && clear >= 0.02 && z <= 1.6) score = 6 - z;
        else if (inside && pb <= 0.5 - 0.02) score = 4 - z;
        else score = Math.abs(((s.a + s.b) / 2 - L) / winx - 0.5) - (inside ? 0 : 1) - z * 0.001;
        if (!best || score > best.score) best = { score, z, L, s };
      }
    }
    if (best && best.score > 5) break; // the first subject set (all faces) that can be made safe decides
  }
  return finish(best!.z, best!.L, best!.s);
}

/**
 * Draws a photo across the panorama window (x, y, w, h in strip units, the seam in its middle), placed by `panoPlace`. Does
 * what `cover()` does for taps, the soft-photo hint and the render ladder (it is the same bookkeeping), but the placement is ours.
 */
export function panoCover(ctx: CanvasRenderingContext2D, img: Img | undefined, x: number, y: number, w: number, h: number, fy0 = 0.5) {
  if (!img) {
    ctx.fillStyle = '#2A2A2E';
    ctx.fillRect(x, y, w, h);
    return;
  }
  if (img.ph) {
    noteCover(img, ctx.getTransform(), x, y, w, h);
    drawPlaceholder(ctx, x, y, w, h);
    return;
  }
  const p = panoPlace(img, w, h, fy0);
  const s = Math.max(w / img.w, h / img.h) * p.zoom;
  const dw = img.w * s;
  const dh = img.h * s;
  const m = ctx.getTransform();
  if (probe.on) {
    noteSize(img, m, dw, dh, h);
    return;
  }
  const scale = Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d));
  const pic = fitted(img, Math.max(dw, dh) * scale);
  if (ladder.rec) return;
  const dx = x + (w - dw) * p.fx;
  const dy = y + (h - dh) * p.fy;
  noteCover(img, m, dx, dy, dw, dh, x, y, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.drawImage(pic.el, dx, dy, dw, dh);
  ctx.restore();
}
