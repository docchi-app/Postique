/*
 * Twelve frames, one year (wave 3, season 1): the year as a photobook that ticks past on the beat (a beat Reel).
 * Concept: a folio odometer rolls 2025 → 2026 → 01 … 12 while each month's plate wipes up into a bevelled gallery mat, a 12-segment year bar
 * fills one segment per month and a dot pulses on every beat; then the stack deals itself out into a 3×4 index: "2026, filed."
 * Timing: the plan has no photo cuts (`noCuts`) and an end card; the template schedules its own months from the plan's beat frames
 * (wrapped12reel.plan.ts: all 12 months always show, the cover takes the spare beats). The deal-out is the end card, the one transition point.
 * Look ("Almanac Light", approved mockup scout-2026-12-r5): bone paper, ink, one drop of sindoor for the numerals and the bar.
 * Type: Instrument Serif (numerals, month names, captions: the mockup's Cormorant is a download we do not ship), Space Mono (small labels).
 * Scale (design units of 360×640): plate 340×408 · numerals 62 · month 22 · caption 13 · mono 8.5. Text sits between the Reels bands (y 77 to 499),
 * left of the Reels button strip; the plate runs under the top band, so the row of numerals and words is smaller than the mockup's (which reached
 * into the bottom band). Slots: 0–11 = Jan–Dec, 12 = the cover (the same order as the carousel).
 */
import { clamp, cover, easeInOut, easeOut, ellipsize, fitFont, grain, spaced } from '../../engine/draw';
import { FPS } from '../../engine/beat/types';
import { cropFor } from '../../engine/crop';
import { probe } from '../../engine/probe';
import { fitted, ladder } from '../../engine/resize';
import { graphemes, isDevanagari, paintText } from '../../engine/text';
import type { DrawArgs, Img, Template } from '../../engine/types';
import { SERIF, MONO, f } from '../fonts';
import { accentOn, fitLines, paintLines, rise } from '../wave0/kit';
import { BEVEL, BONE, CAPTION, GREY, INK, MONTH_EN, MONTH_HI, pad2 } from './almanac';
import { PLAN_SPEC, monthAt, monthSwap, schedule } from './wrapped12reel.plan';

/** The plate (the mat window) and the index grid, in design units. */
const PL = { x: 10, y: 12, w: 340, h: 408 };
const GRID = { x: 10, y: 12, w: 340, h: 416, gut: 4 / 3 };
const cell = (i: number) => {
  const cw = (GRID.w - 2 * GRID.gut) / 3;
  const ch = (GRID.h - 3 * GRID.gut) / 4;
  return { x: GRID.x + (i % 3) * (cw + GRID.gut), y: GRID.y + Math.floor(i / 3) * (ch + GRID.gut), w: cw, h: ch };
};
type Rect = { x: number; y: number; w: number; h: number };
const CELLS = Array.from({ length: 12 }, (_, i) => cell(i));
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const lerpRect = (a: Rect, b: Rect, p: number): Rect => ({ x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p), w: lerp(a.w, b.w, p), h: lerp(a.h, b.h, p) });

const expo = (p: number) => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp(p)));

/** Row of text under the plate (baselines, design units). */
const NUM_BASE = 482;
const NUM_FS = 62;
const COL_R = 298;
const BAR_Y = 426.5;
const BAR_GAP = 8 / 3;
const BAR_H = 4 / 3;

/** Width of the widest digit in a font (the odometer's cell), remembered per font string. */
const digitW = new Map<string, number>();
// digits measured before their font arrived must be measured again
if (typeof document !== 'undefined') document.fonts?.addEventListener('loadingdone', () => digitW.clear());
function cellWidth(ctx: CanvasRenderingContext2D) {
  const key = ctx.font;
  let w = digitW.get(key);
  if (w === undefined) {
    w = 0;
    for (let d = 0; d < 10; d++) w = Math.max(w, ctx.measureText(String(d)).width);
    if (digitW.size > 40) digitW.clear();
    digitW.set(key, w);
  }
  return w;
}

/** Only ASCII digits roll and share a cell width; Devanagari digits, letters and marks are text (a cell is a grapheme, so a vowel sign stays with its letter). */
const isDigit = (c: string) => c.length === 1 && c >= '0' && c <= '9';

/** A cell's width: digits share the widest digit's width, anything else is its own. Measured in the font set on ctx. */
const charW = (ctx: CanvasRenderingContext2D, c: string, dw: number) => (c === '' ? 0 : isDigit(c) ? dw : ctx.measureText(c).width);

/** The width of one cell's character at a size. */
function cellAt(ctx: CanvasRenderingContext2D, c: string, fs: number) {
  ctx.font = f400(fs);
  return charW(ctx, c, cellWidth(ctx));
}

/**
 * The year as it is shown: shrunk to fit the left column (128 units), or cut with an ellipsis at a whole letter when even 30 is too big.
 * Only the year is fitted this way: the month numerals 01 to 12 keep their own size (NUM_FS).
 */
function fitYear(ctx: CanvasRenderingContext2D, raw: string) {
  const width = (s: string, size: number) => graphemes(s).reduce((w, c) => w + cellAt(ctx, c, size), 0);
  let year = raw;
  let w = width(year, NUM_FS);
  if (w <= 128) return { year, fs: NUM_FS, yw: w };
  const fs = Math.max(30, Math.floor((NUM_FS * 128) / w));
  w = width(year, fs);
  if (w > 128) {
    const letters = graphemes(year).slice();
    while (letters.length > 1 && width(letters.join('') + '…', fs) > 128) letters.pop();
    year = letters.join('') + '…';
    w = width(year, fs);
  }
  return { year, fs, yw: w };
}

/** "2025" for "2026" when the year is a plain number (ASCII digits) that keeps its length; otherwise null (the year does not roll). */
function lastYear(year: string) {
  if (!/^[0-9]{1,6}$/.test(year)) return null;
  const prev = String(Number(year) - 1).padStart(year.length, '0');
  return prev.length === year.length && prev !== year ? prev : null;
}

type State = { str: string; at: number; col: string; fs: number };

/**
 * The odometer at frame `f`: drawn from the cells of the two states around it. Cells that keep their character stay; the others
 * roll like a drum (the old character out of the top, the new one up from the bottom) while their width follows. A cell that holds
 * anything but an ASCII digit does not roll: its character fades out and the new one in, in place.
 */
function odometer(ctx: CanvasRenderingContext2D, states: State[], f: number, endFrame: number, x0: number, swap: (at: number, next: number) => number) {
  let k = 0;
  for (let j = 0; j < states.length; j++) if (f >= states[j].at) k = j;
  const cur = states[k];
  const prev = k > 0 ? states[k - 1] : cur;
  // The roll lasts 0.34 s, or most of what its state lasts when that is shorter.
  const next = states[k + 1]?.at ?? endFrame;
  const p = k > 0 ? easeInOut(clamp((f - cur.at) / swap(cur.at, next))) : 1;
  const a = graphemes(prev.str);
  const b = graphemes(cur.str);
  const n = Math.max(a.length, b.length);
  const big = Math.max(prev.fs, cur.fs);
  const h = big * 1.02;
  const top = NUM_BASE - big * 0.84;
  ctx.save();
  let x = x0;
  for (let i = 0; i < n; i++) {
    // Strings of different length (a 4-cell year turning into 2 digits): the cells line up from the left, as in the mockup.
    const ca = a[i] ?? '';
    const cb = b[i] ?? '';
    const same = ca === cb && prev.fs === cur.fs;
    const wa = cellAt(ctx, ca, prev.fs);
    const wb = cellAt(ctx, cb, cur.fs);
    const w = same ? wb : wa + (wb - wa) * p;
    if (w > 0.01) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x - 1, top - 2, w + 2, h + 4);
      ctx.clip();
      // A digit is centred in its cell (a 1 is narrower than a 0), anything else sits at the cell's left.
      const put = (c: string, fs: number, y: number) => {
        const mid = isDigit(c);
        ctx.font = f400(fs);
        ctx.textAlign = mid ? 'center' : 'left';
        ctx.fillText(c, mid ? x + w / 2 : x, y);
      };
      if (same) {
        ctx.fillStyle = cur.col;
        put(cb, cur.fs, NUM_BASE);
      } else {
        const drum = (!ca || isDigit(ca)) && (!cb || isDigit(cb));
        if (ca && p < 0.87) {
          ctx.save();
          ctx.globalAlpha *= 1 - clamp(p * 1.15);
          ctx.fillStyle = prev.col;
          put(ca, prev.fs, drum ? NUM_BASE - p * h : NUM_BASE);
          ctx.restore();
        }
        if (cb && p > 0.1) {
          ctx.save();
          ctx.globalAlpha *= clamp((p - 0.1) * 1.2);
          ctx.fillStyle = cur.col;
          put(cb, cur.fs, drum ? NUM_BASE + (1 - p) * h : NUM_BASE);
          ctx.restore();
        }
      }
      ctx.restore();
    }
    x += w;
  }
  ctx.restore();
}

const f400 = (size: number) => f(400, size, SERIF);

/** The mat: a bevelled frame around a window (outside the rect, so it never covers the photo). */
function bevel(ctx: CanvasRenderingContext2D, r: Rect, q = 1) {
  const b = 2 * q;
  ctx.save();
  ctx.fillStyle = BEVEL;
  ctx.beginPath();
  ctx.rect(r.x - b, r.y - b, r.w + 2 * b, r.h + 2 * b);
  ctx.rect(r.x, r.y, r.w, r.h);
  ctx.fill('evenodd');
  ctx.strokeStyle = `rgba(28,25,22,${0.2 * q})`;
  ctx.lineWidth = 0.33;
  ctx.strokeRect(r.x - b - 0.17, r.y - b - 0.17, r.w + 2 * b + 0.33, r.h + 2 * b + 0.33);
  // The window's inner edge: a soft shade along the top, like a cut mat.
  const g = ctx.createLinearGradient(0, r.y, 0, r.y + 2.2);
  g.addColorStop(0, `rgba(0,0,0,${0.26 * q})`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(r.x, r.y, r.w, 2.2);
  ctx.restore();
}

const PLATE_BG = '#2A2622';

/** Device pixels per design unit of the canvas as drawn now (a preview, or a saved frame). */
function pxScale(ctx: CanvasRenderingContext2D) {
  const m = ctx.getTransform();
  return Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d));
}

/** A photo in the plate at a zoom and a lift: the lift never opens a gap (the zoom always covers it). */
function plate(ctx: CanvasRenderingContext2D, img: Img | undefined, r: Rect, zoom: number, lift: number, clipTop = r.y) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(r.x, clipTop, r.w, r.y + r.h - clipTop);
  ctx.clip();
  ctx.fillStyle = PLATE_BG;
  ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.translate(0, lift);
  cover(ctx, img, r.x, r.y, r.w, r.h, zoom, 0.4);
  ctx.restore();
}

/** Asks for the copy of a photo that a cell of the index will draw from (cover() asks the same at rest), so it is ready by the end card. */
function warm(ctx: CanvasRenderingContext2D, img: Img | undefined, c: Rect) {
  if (!img || img.ph || probe.on) return;
  fitted(img, Math.max(img.w, img.h) * Math.max(c.w / img.w, c.h / img.h) * pxScale(ctx));
}

/** A plate in flight to its cell: like plate(), but from one fixed copy of the photo (the one the full-size plate used), so a frame never makes a new one. */
function fly(ctx: CanvasRenderingContext2D, img: Img | undefined, r: Rect, zoom: number, lift: number) {
  if (!img || img.ph || probe.on) return plate(ctx, img, r, zoom, lift);
  const s = Math.max(r.w / img.w, r.h / img.h) * zoom;
  const dw = img.w * s;
  const dh = img.h * s;
  const pic = fitted(img, Math.max(img.w, img.h) * Math.max(PL.w / img.w, PL.h / img.h) * SETTLE_ZOOM * pxScale(ctx));
  if (ladder.rec) return;
  const c = cropFor(img, dw, dh, r.w, r.h, 0.4);
  ctx.save();
  ctx.beginPath();
  ctx.rect(r.x, r.y, r.w, r.h);
  ctx.clip();
  ctx.fillStyle = PLATE_BG;
  ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.translate(0, lift);
  ctx.drawImage(pic.el, r.x + (r.w - dw) * c.fx, r.y + (r.h - dh) * c.fy, dw, dh);
  ctx.restore();
}

/** A plate lands 8% zoomed in (and lifted) and settles to 1. */
const SETTLE_ZOOM = 1.08;

/** Settle of a plate that landed `u` seconds ago: scale 1.08 → 1 and a rise, over 0.6 s (or what the month lasts). */
function settle(u: number) {
  const z = easeOut(u / 0.6);
  return { zoom: SETTLE_ZOOM - (SETTLE_ZOOM - 1) * z, lift: (1 - z) * 13.3 * 0.85 };
}

/** How far (design units) a line of text rises while it fades in. */
const RISE = 5.3;

const plain = { keep: true, plain: true } as const;

export const wrapped12ReelTpl: Template = {
  id: 'w3-wrapped12-reel',
  name: 'Twelve frames, one year',
  nameHi: 'बारह तस्वीरें, एक रील',
  categories: ['recap', 'trending', 'friends'],
  light: true,
  slots: 13,
  // The Short plan with no music (6 bars of 1.6 s). The video's real length comes from `beat` (engine/beat).
  duration: 9.6,
  // No photo cuts: the months come from the plan's beats (wrapped12reel.plan.ts); the end card is the deal-out into the index.
  beat: { ...PLAN_SPEC, stillBeat: 12 },
  accents: ['#9E2B1C', '#2F5D4A', '#2B3A67', '#B8741A'],
  // Jan to Dec, then the cover.
  samples: [
    'kulhad-chai',
    'dupatta-turned',
    'holi-colour',
    'golden-field',
    'sunrise-road',
    'monsoon-rain',
    'kerala-backwater',
    'friends-roadtrip',
    'cafe-window',
    'jaipur-gate',
    'diya-diwali',
    'friends-sunset-backs',
    'sunset-tall',
  ],
  fields: [
    { key: 'year', label: 'Year', labelHi: 'साल', value: '2026', group: ['Cover', 'कवर'] },
    { key: 'title', label: 'Cover line', labelHi: 'कवर लाइन', value: 'The year, in twelve frames.' },
    { key: 'titleHi', label: 'Small line', labelHi: 'छोटी लाइन', value: 'बारह तस्वीरें, एक साल' },
    { key: 'c1', label: 'January', labelHi: 'जनवरी', value: 'Started slow, stayed warm.', group: ['Month captions', 'महीनों के कैप्शन'] },
    { key: 'c2', label: 'February', labelHi: 'फ़रवरी', value: 'Three weddings, one dupatta.' },
    { key: 'c3', label: 'March', labelHi: 'मार्च', value: 'Still finding the pink.' },
    { key: 'c4', label: 'April', labelHi: 'अप्रैल', value: 'Gold, everywhere we looked.' },
    { key: 'c5', label: 'May', labelHi: 'मई', value: 'The road north.' },
    { key: 'c6', label: 'June', labelHi: 'जून', value: 'First rain. Nobody ran.' },
    { key: 'c7', label: 'July', labelHi: 'जुलाई', value: 'Slow water, slower days.' },
    { key: 'c8', label: 'August', labelHi: 'अगस्त', value: 'The long drive home.' },
    { key: 'c9', label: 'September', labelHi: 'सितंबर', value: 'A window seat, finally.' },
    { key: 'c10', label: 'October', labelHi: 'अक्टूबर', value: 'Lost in pink stone.' },
    { key: 'c11', label: 'November', labelHi: 'नवंबर', value: 'Lights, and home.' },
    { key: 'c12', label: 'December', labelHi: 'दिसंबर', value: 'And us, at the end of it.' },
    { key: 'end', label: 'Last frame', labelHi: 'आख़िरी फ़्रेम', value: 'filed.', group: ['Last frame', 'आख़िरी फ़्रेम'] },
    { key: 'endHi', label: 'Small line', labelHi: 'छोटी लाइन', value: 'अलविदा' },
    { key: 'ask', label: 'Ask', labelHi: 'सवाल', value: 'Which month was yours?' },
    { key: 'askB', label: 'Ask, bold', labelHi: 'सवाल, गहरा', value: 'Tell me below' },
  ],
  copy: {
    hinglish: {
      year: '2026',
      title: 'Saal bhar ka hisaab, bas 12 photos mein.',
      titleHi: 'baarah tasveerein, ek saal',
      c1: 'Dheere shuru, garam rahe.',
      c2: 'Teen shaadiyan, ek dupatta.',
      c3: 'Gulaabi abhi bhi dhoondh rahe.',
      c4: 'Sunehri khet, jahan dekha.',
      c5: 'Sadak uttar ki taraf.',
      c6: 'Pehli baarish. Koi nahi bhaaga.',
      c7: 'Dheema paani, dheere din.',
      c8: 'Ghar ki lambi drive.',
      c9: 'Aakhir mili window seat.',
      c10: 'Gulaabi pathar mein kho gaye.',
      c11: 'Roshni, aur ghar.',
      c12: 'Aur hum, saal ke aakhir mein.',
      end: 'tu yaad rahega.',
      endHi: 'alvida',
      ask: 'Is saal ka best mahina?',
      askB: 'Comment karo',
    },
  },
  draw({ ctx, photos, text, accent, beat }: DrawArgs) {
    ctx.fillStyle = BONE;
    ctx.fillRect(0, 0, 360, 640);
    if (!beat) return;
    const tm = beat.timing;
    const sc = schedule(tm);
    const fr = beat.f;
    const sec = (frames: number) => frames / FPS;
    const ink = INK;
    // The accent as a colour of its own on the paper (a dark pick is nudged only if it would vanish).
    const col = accentOn(accent, BONE, 3);
    const mi = monthAt(sc, fr);
    const cvImg = photos[12];

    // The odometer's size: the year's cells fit the left column, whatever the face. A year too long even at 30 is cut at a whole letter.
    const { year, fs, yw } = fitYear(ctx, (text.year ?? '').trim());
    const x0 = PL.x;
    // The month numerals keep NUM_FS whatever the year looks like: two of their cells set where the words beside them start.
    ctx.font = f400(NUM_FS);
    const dw = cellWidth(ctx);
    // Right column: from after two cells (or the year, on the cover) to the Reels strip.
    const colL = x0 + dw * 2 + 12;

    // ── States of the odometer: last year (if the year is a number), the year, then 01 … 12.
    const prevYear = lastYear(year);
    const states: State[] = [];
    if (prevYear) states.push({ str: prevYear, at: -1e9, col: ink, fs }, { str: year, at: sc.rollFrame, col: ink, fs });
    else states.push({ str: year, at: -1e9, col: ink, fs });
    for (let j = 0; j < 12; j++) states.push({ str: pad2(j + 1), at: sc.starts[j], col, fs: NUM_FS });
    /** The one clock of a month's change: plate wipe, number roll and the words swap all take this long from the month's start. */
    const swapSec = (j: number) => sec(monthSwap(sc.starts[j + 1] - sc.starts[j]));

    if (!beat.outro) {
      // ── Plates.
      // The cover (before the first month) pushes out from 1.06 over its first second.
      const coverZoom = 1.06 - 0.06 * easeOut(sec(fr));
      if (mi < 0) plate(ctx, cvImg, PL, coverZoom, 0);
      else {
        const u = sec(fr - sc.starts[mi]);
        // While a month shows, make this photo's small copy (the one its index cell will use) ahead of the end card, one photo a month,
        // instead of twelve at once in the deal-out. Only a cache: nothing is drawn from it here.
        warm(ctx, photos[mi], CELLS[mi]);
        // The wipe snaps shut once less than 15% is left, so the plate below never shows as a sliver.
        let v = 1 - easeOut(u / swapSec(mi));
        if (v < 0.15) v = 0;
        // The plate below (the cover, or the month before, still settling where it left off) shows only while the wipe is open.
        if (v > 0) {
          if (mi === 0) plate(ctx, cvImg, PL, coverZoom, 0);
          else {
            const below = settle(sec(fr - sc.starts[mi - 1]));
            plate(ctx, photos[mi - 1], PL, below.zoom, below.lift);
          }
        }
        const s = settle(u);
        plate(ctx, photos[mi], PL, s.zoom, s.lift, PL.y + v * PL.h);
      }
      bevel(ctx, PL);

      // ── Year bar: 12 segments, one fills per month.
      const bw = (PL.w - 11 * BAR_GAP) / 12;
      ctx.fillStyle = 'rgba(28,25,22,0.14)';
      ctx.beginPath();
      for (let j = 0; j < 12; j++) ctx.rect(PL.x + j * (bw + BAR_GAP), BAR_Y, bw, BAR_H);
      ctx.fill();
      ctx.fillStyle = col;
      for (let j = 0; j <= mi; j++) ctx.fillRect(PL.x + j * (bw + BAR_GAP), BAR_Y, bw * expo(sec(fr - sc.starts[j]) / Math.max(0.2, swapSec(j))), BAR_H);
      // The beat dot: a silent metronome at the end of the bar row.
      const bl = Math.max(1, (tm.beatFrames[Math.min(tm.beatFrames.length - 1, beat.beatIdx + 1)] - tm.beatFrames[beat.beatIdx]) / FPS);
      const bp = clamp(beat.sinceBeat / bl);
      ctx.save();
      ctx.globalAlpha = 0.25 + 0.75 * Math.pow(1 - bp, 3);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(PL.x + PL.w - 3, 437.5, 2.1 * (1 + 0.6 * Math.pow(1 - bp, 4)), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // ── Numerals. After the last month the odometer is gone with the stack (the end card).
      odometer(ctx, states, fr, sc.starts[12], x0, (at, next) => monthSwap(next - at));

      // ── Words beside the numerals.
      if (mi < 0) {
        // The cover line, right-aligned, appears over the first 0.3 s and goes as the roll to 01 starts.
        const fade = 1 - clamp((fr - (sc.starts[0] - 3)) / 4);
        const colW = COL_R - (x0 + yw + 14);
        // Devanagari lines are taller (lineScale), so its lead is scaled back to the same step: two lines end on the same baseline either way.
        const title = text.title || '';
        const lines = fitLines(ctx, (s) => f(400, s, SERIF, true), title, Math.max(90, colW), 2, 22, 14, isDevanagari(title) ? 0.83 : 1.04, 'reel title');
        const lastBase = 472;
        const firstBase = lastBase - (lines.lines.length - 1) * lines.lead;
        ctx.save();
        ctx.globalAlpha *= fade;
        rise(ctx, easeOut(sec(fr) / 0.3), RISE, () => {
          ctx.fillStyle = ink;
          ctx.textAlign = 'right';
          paintLines(ctx, lines, COL_R, firstBase, plain);
          const hi = text.titleHi || '';
          if (hi) {
            ctx.fillStyle = GREY;
            fitFont(ctx, (s) => f(400, s, SERIF), hi, Math.max(90, colW), 14, 10);
            paintText(ctx, hi, COL_R, 490, plain);
          }
          ctx.textAlign = 'left';
        });
        ctx.restore();
      } else {
        const label = (j: number, a: number, lift: number) =>
          rise(ctx, a, lift, () => {
          // Month name (English, italic) at the column's left, its Devanagari name at the right edge.
          const w = COL_R - colL;
          ctx.fillStyle = ink;
          ctx.textAlign = 'left';
          const hiN = MONTH_HI[j];
          ctx.font = f(400, 15, SERIF);
          const hiW = ctx.measureText(hiN).width;
          fitFont(ctx, (s) => f(400, s, SERIF, true), MONTH_EN[j], Math.max(60, w - hiW - 10), 22, 14);
          paintText(ctx, MONTH_EN[j], colL, 455, plain);
          ctx.fillStyle = GREY;
          ctx.textAlign = 'right';
          ctx.font = f(400, 15, SERIF);
          paintText(ctx, hiN, COL_R, 455, plain);
          // Caption, up to two lines, its last line on one baseline.
          const cap = text['c' + (j + 1)] || '';
          if (cap) {
            const l = fitLines(ctx, (s) => f(400, s, SERIF, true), cap, w, 2, 13, 10, 1.06, 'reel caption');
            ctx.fillStyle = CAPTION;
            ctx.textAlign = 'left';
            paintLines(ctx, l, colL, 486 - (l.lines.length - 1) * l.lead, plain);
          }
          });
        const u = sec(fr - sc.starts[mi]);
        // Words and number change with the photo, on the same clock (never a delay of their own): the old words fade out and the new rise in
        // over the same swap window as the plate wipe and the number roll.
        const a = easeOut(u / swapSec(mi));
        if (mi > 0) label(mi - 1, 1 - clamp(u / swapSec(mi)), 0);
        label(mi, a, RISE);
      }
    } else {
      // ── The end card: the stack deals out into the index; the bevel, bar and numerals go with it.
      const L = sec(tm.frames - tm.outroFrame);
      const k = clamp(L / 1.4, 0.55, 1);
      const t = beat.outroT / k;
      const sFinal = settle(sec(tm.outroFrame - sc.starts[11]));
      // Plates in order, December on top: each flies to its cell, 20 ms after the one above it.
      const qOf = (j: number) => easeOut((t - (11 - j) * 0.01) / 0.42);
      for (let j = 0; j < 12; j++) {
        const q = qOf(j);
        // A plate still under the stack (the one above it has not left) is hidden: not drawn.
        if (j < 11 && qOf(j + 1) <= 0) continue;
        const r = lerpRect(PL, CELLS[j], q);
        if (q > 0) {
          ctx.fillStyle = BEVEL;
          ctx.fillRect(r.x - q, r.y - q, r.w + 2 * q, r.h + 2 * q);
        }
        // The month on top is still settling at the moment the end card starts; the others are at rest.
        const z = j === 11 ? sFinal : { zoom: 1, lift: 0 };
        const zoom = lerp(z.zoom, 1, q);
        const lift = z.lift * (1 - q);
        // In flight a plate is drawn from the copy its full-size plate used (one size for the whole flight, no new shrunk copy per frame);
        // once in its cell the normal path picks the cell-sized copy, made once.
        if (q > 0 && q < 1) fly(ctx, photos[j], r, zoom, lift);
        else plate(ctx, photos[j], r, zoom, lift);
      }
      // The bevel fades over the first 0.15 s.
      const bq = 1 - clamp(t / 0.15);
      if (bq > 0.01) bevel(ctx, PL, bq);
      // The index's own text.
      const ta = easeOut((t - 0.3) / 0.4);
      rise(ctx, easeOut(ta), RISE, () => {
        ctx.textAlign = 'left';
        const head = year ? `${year}, ` : '';
        // The small Devanagari line at the right: shrinks, then is cut at a whole letter, so the title always has room.
        let hi = text.endHi ? `${text.endHi}${year ? ', ' + year : ''}` : '';
        let hiSize = 15;
        let hiW = 0;
        if (hi) {
          hiSize = fitFont(ctx, (z) => f(400, z, SERIF), hi, 110, 15, 10);
          hi = ellipsize(ctx, hi, 110);
          hiW = ctx.measureText(hi).width;
        }
        const room = COL_R - PL.x - (hiW ? hiW + 12 : 0);
        const make = (z: number) => f(400, z, SERIF, true);
        // The title shrinks to 24, then its last words are cut with an ellipsis.
        fitFont(ctx, make, head + (text.end || ''), room, 40, 24);
        const headW = ctx.measureText(head).width;
        const tail = ellipsize(ctx, text.end || '', Math.max(20, room - headW));
        ctx.fillStyle = ink;
        paintText(ctx, head, PL.x, 470, plain);
        ctx.fillStyle = col;
        paintText(ctx, tail, PL.x + headW, 470, plain);
        if (hi) {
          ctx.fillStyle = GREY;
          ctx.textAlign = 'right';
          ctx.font = f(400, hiSize, SERIF);
          paintText(ctx, hi, COL_R, 470, plain);
          ctx.textAlign = 'left';
        }
        // The ask: a grey question, a bold answer-line after it; together they fit the width, the bold part is cut first.
        const SP = 1.1;
        const W = COL_R - PL.x;
        let a1 = (text.ask || '').toUpperCase();
        let b1 = (text.askB || '').toUpperCase();
        const fa = f(400, 8.5, MONO);
        const fb = f(700, 8.5, MONO);
        const wid = (str: string, font: string) => {
          ctx.font = font;
          return ctx.measureText(str).width + str.length * SP;
        };
        const cut = (str: string, font: string, max: number) => {
          ctx.font = font;
          return ellipsize(ctx, str, max, SP);
        };
        if (a1 && b1 && wid(a1, fa) + 6 + wid(b1, fb) > W) {
          b1 = cut(b1, fb, Math.max(40, W - 6 - wid(a1, fa)));
          if (wid(a1, fa) + 6 + wid(b1, fb) > W) {
            a1 = cut(a1, fa, Math.max(40, W * 0.6));
            b1 = cut(b1, fb, Math.max(20, W - 6 - wid(a1, fa)));
          }
        } else if (!(a1 && b1)) {
          a1 = cut(a1, fa, W);
          b1 = cut(b1, fb, W);
        }
        ctx.font = fa;
        ctx.fillStyle = GREY;
        const wa = a1 ? spaced(ctx, a1, PL.x, 491, SP) + 6 : 0;
        if (b1) {
          ctx.fillStyle = ink;
          ctx.font = fb;
          spaced(ctx, b1, PL.x + wa, 491, SP);
        }
      });
    }
    grain(ctx, 0.04);
  },
};

/** Example copy for the QA harness: the Hinglish set is the template's own, the Hindi set is Devanagari (kept for the QA sheets; the UI's Hindi mode is separate). */
export const wrapped12ReelCopy = {
  hinglish: wrapped12ReelTpl.copy!.hinglish!,
  hindi: {
    year: '2026',
    title: 'बारह तस्वीरें, एक साल।',
    titleHi: 'साल भर की झलक',
    c1: 'धीमी शुरुआत, गर्मजोशी बरक़रार।',
    c2: 'तीन शादियाँ, एक दुपट्टा।',
    c3: 'गुलाबी रंग ढूँढते रहे।',
    c4: 'सुनहरे खेत, जहाँ नज़र गई।',
    c5: 'उत्तर की ओर सड़क।',
    c6: 'पहली बारिश। कोई नहीं भागा।',
    c7: 'धीमा पानी, धीमे दिन।',
    c8: 'घर की लंबी ड्राइव।',
    c9: 'आख़िर खिड़की वाली सीट।',
    c10: 'गुलाबी पत्थर में खो गए।',
    c11: 'रोशनी, और घर।',
    c12: 'और हम, साल के आख़िर में।',
    end: 'सहेज लिया।',
    endHi: 'अलविदा',
    ask: 'आपका महीना कौन-सा था?',
    askB: 'नीचे बताइए',
  },
};
