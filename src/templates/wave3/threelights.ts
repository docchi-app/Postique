/*
 * Three lights / तीन रोशनियाँ: a Republic Day carousel, 4 slides, 3 photos (season 1, D-061).
 * Concept: the tricolour without the flag. Saffron is the light of early morning on old stone, white is noon on a whitewashed
 * table, green is evening coming home. The cover is a triptych of the three photos (other crops of the same pictures); then each
 * light gets one slide: a photo of about 65% of the slide on a paper tinted to that hour, a Devanagari word, one sentence.
 * A hairline horizon runs the whole strip and changes colour from saffron to ivory to green, continuous across the seams.
 * Abstract only: no flag, chakra or emblem. Look: paper tones calibrated as one day passing (#F4E1CB, #EDEBE4, #D3DEC8).
 * Type: the serif role for the Devanagari words and the italic sentences (Instrument Serif; Devanagari falls to Anek, or to Tiro
 * Devanagari when a type style that carries it is on, which loads on demand), the mono role for the small labels.
 * Text never sits on a photo. Source: scout/2026-12 season-republic (approved 2026-12-18).
 *
 * Units: slide = 360 × 450 (saved at 3×); the mockup's px ÷ 3. Photo margin 16, text margin 20.
 */
import { cover, ellipsize, prog, spaced } from '../../engine/draw';
import { graphemes, hprog, paintText } from '../../engine/text';
import type { Img, Template } from '../../engine/types';
import { MONO, SERIF, f } from '../fonts';
import { SH, SW, accentOn, ascent, blend, fit, fitLines, onScreen, paintLines, rise, softShadow } from '../wave0/kit';

const N = 4;
const W = SW * N;
const PX = 16; // photo margin
const TX = 20; // text margin
const PY = 36; // photo top
const PH = 320; // photo height (slides 2 to 4); width SW - 2 PX = 328, so 64.8% of the slide
const HORIZON = 433.33;
const WORD_BASE = 391; // baseline of the three light words
const INK = '#2C2C2A';

type Light = { paper: string; ink: string; ring: string; shadow?: string };
const KESARI: Light = { paper: '#F4E1CB', ink: '#9A4A14', ring: 'rgba(154,74,20,0.22)' };
const SAFED: Light = { paper: '#EDEBE4', ink: INK, ring: '#B8B2A3', shadow: 'rgba(60,50,30,0.38)' };
const HARA: Light = { paper: '#D3DEC8', ink: '#2F4B2E', ring: '#A9BA9C' };
const HORIZON_SAFFRON = '#D9731E';
const HORIZON_MID = '#BDB6A8';
const HORIZON_GREEN = '#3E7A3A';

/**
 * The three lights, in order (slides 2 to 4, whose field keys end in 1 to 3): the paper and ink, and the crop of the photo
 * (zoom, and fy = how far down the photo the window sits): the arcade keeps its vanishing point low, the cup its table,
 * the backwater is cropped tight to the water and the boat.
 */
const LIGHTS: { look: Light; zoom: number; fy: number }[] = [
  { look: KESARI, zoom: 1.0, fy: 0.55 },
  { look: SAFED, zoom: 1.0, fy: 0.5 },
  { look: HARA, zoom: 1.28, fy: 0.92 },
];
/** The cover's three bands show other crops of the same photos: [zoom, fy]. */
const BAND_CROPS: [number, number][] = [
  [1.0, 0.5],
  [1.12, 0.45],
  [1.3, 0.8],
];
const COL_X = 140; // left edge of the sentence beside the word
const LABEL = 8.25; // mono label size: the right label of the cover then ends clear of the editor's "Sample photos" pill
const LABEL_SP = 0.6;
/** The first swatch is the design as approved; any other colour tints the small marks (the right-hand label and the swipe hint), never the horizon. */
const DEFAULT_ACCENT = '#9A4A14';
const mark = (accent: string, fallback: string, paper: string) => (accent === DEFAULT_ACCENT ? fallback : accentOn(accent, paper, 3.5));

/** A photo filling its box, clipped to it. `zoom` and `fy` choose the crop; a hairline ring (and a soft shadow on white) frames it. */
function plate(ctx: CanvasRenderingContext2D, img: Img | undefined, x: number, y: number, w: number, h: number, zoom: number, fy: number, ring: string, shadow?: string) {
  // The crops are tuned to the sample pictures; a person's own photo gets a neutral centre crop (faces are placed by the engine either way).
  if (!img?.sample) [zoom, fy] = [1, 0.45];
  if (shadow) softShadow(ctx, 'rect', x, y, w, h, 0, 11, 5, shadow);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  cover(ctx, img, x, y, w, h, zoom, fy);
  ctx.restore();
  ctx.strokeStyle = ring;
  ctx.lineWidth = 0.4;
  ctx.strokeRect(x - 0.2, y - 0.2, w + 0.4, h + 0.4);
}

/** The small mono label row at the top of a slide: left text, right text, caps, letter-spaced, on the 28 baseline. */
function labels(ctx: CanvasRenderingContext2D, x: number, left: string, right: string, col: string, rightCol = col) {
  ctx.textBaseline = 'alphabetic';
  const sp = LABEL_SP;
  const row = SW - TX * 2 - 14;
  ctx.font = f(400, LABEL, MONO);
  // The row is shared: the left label keeps up to 60% and the right one gets what is left; a label that still does not fit ends in "…".
  const l0 = left.toUpperCase();
  const r0 = right.toUpperCase();
  // ellipsize charges the spacing per UTF-16 unit, spaceWidth per grapheme gap: the slack makes the two agree.
  const slack = (str: string) => sp * (str.length - graphemes(str).length + 1) + 0.5;
  const lw = spaceWidth(ctx, l0, sp);
  const lMax = r0 ? Math.min(lw, Math.max(row * 0.4, row - spaceWidth(ctx, r0, sp))) : row;
  ctx.fillStyle = col;
  spaced(ctx, ellipsize(ctx, l0, lMax + slack(l0), sp), x + TX, 28, sp);
  ctx.fillStyle = rightCol;
  if (r0) spaced(ctx, ellipsize(ctx, r0, row - Math.min(lw, lMax) + slack(r0), sp), x + SW - TX, 28, sp, 'right');
}

function spaceWidth(ctx: CanvasRenderingContext2D, s: string, sp: number) {
  return ctx.measureText(s).width + sp * Math.max(0, graphemes(s).length - 1);
}

/**
 * The italic serif font as a function of its drawn size: a type style may scale the serif role (Tech draws it at 70%), which
 * would shrink a sentence to a tiny single line before it ever wraps; asking for size / scale keeps the drawn size as asked.
 */
function italicAt(ctx: CanvasRenderingContext2D) {
  ctx.font = f(400, 100, SERIF, true);
  const unit = parseFloat(/([\d.]+)px/.exec(ctx.font)?.[1] ?? '100') / 100 || 1;
  return (s: number) => f(400, s / unit, SERIF, true);
}

/**
 * Sets the font at `size` (shrinking by 1 to `min` while the text would not clear `limit`) and returns where its baseline goes:
 * from the real glyph height (Hindi marks reach high and low), below `top` and no higher than `minBase`, with its lowest mark above `limit`.
 */
function settle(ctx: CanvasRenderingContext2D, text: string, size: number, min: number, top: number, minBase: number, limit: number) {
  let s = size;
  for (;;) {
    ctx.font = f(400, s, SERIF);
    const base = Math.max(minBase, top + ascent(ctx, text));
    const desc = ctx.measureText(text || 'x').actualBoundingBoxDescent || s * 0.25;
    if (base + desc <= limit || s <= min) return { size: s, base, desc };
    s -= 1;
  }
}

/**
 * One light's slide: the label row, the photo, the Devanagari word under it at the left and the sentence beside it. The word is
 * placed from its real glyph height (Hindi marks reach high and low) so it clears the photo above and the horizon below.
 */
function lightSlide(ctx: CanvasRenderingContext2D, t: number, i: number, img: Img | undefined, text: Record<string, string>, accent: string) {
  const { look, zoom, fy } = LIGHTS[i - 1];
  const k = String(i);
  const x = i * SW;
  ctx.fillStyle = look.paper;
  ctx.fillRect(x, 0, SW, SH);
  labels(ctx, x, text['l' + k] || '', text['t' + k] || '', look.ink, mark(accent, look.ink, look.paper));
  plate(ctx, img, x + PX, PY, SW - PX * 2, PH, zoom, fy, look.ring, look.shadow);

  const word = text['w' + k] || '';
  const sentence = text['c' + k] || '';
  const photoBottom = PY + PH;
  ctx.fillStyle = look.ink;
  ctx.textAlign = 'left';
  // The word: up to 37 units, at most as wide as the gap before the sentence column.
  const wMax = COL_X - TX - 8;
  const fitted = fit(ctx, (s) => f(400, s, SERIF), word, wMax, 37.3, 22, 'three lights word');
  // One baseline for all three words (so the strip reads as one line); lower only if this word reaches higher.
  const { size: ws, base } = settle(ctx, word, fitted, 22, photoBottom + 10, WORD_BASE, HORIZON - 8);
  const wordShown = ellipsize(ctx, word, wMax);
  rise(ctx, hprog(prog(t, 0.15, 0.7)), 8, () => {
    ctx.font = f(400, ws, SERIF);
    paintText(ctx, wordShown, x + TX - 1.5, base, { t, start: 0.15 });
  });

  // The sentence: right of the word, top-aligned with the word's x-height zone, at most 3 lines in a 200-wide column.
  const colX = x + COL_X;
  const colW = SW - COL_X - TX;
  const sl = fitLines(ctx, italicAt(ctx), sentence, colW, 3, 13.4, 10.5, 1.15, 'three lights line');
  const first = photoBottom + 10 + ascent(ctx, 'x') + 6;
  // Keep the last line above the horizon.
  const lastBottom = first + (sl.lines.length - 1) * sl.lead + 4;
  const sBase = first - Math.max(0, lastBottom - (HORIZON - 4));
  rise(ctx, hprog(prog(t, 0.3, 0.7)), 6, () => paintLines(ctx, sl, colX, sBase, { t, start: 0.3 }));
}

/** The cover: the three photos as tall bands (other crops of the same pictures), the title, one line, the date and the occasion. */
function coverSlide(ctx: CanvasRenderingContext2D, t: number, photos: Img[], text: Record<string, string>, accent: string) {
  const g = ctx.createLinearGradient(0, 0, SW, 0);
  g.addColorStop(0, KESARI.paper);
  g.addColorStop(0.5, '#F7F5F0');
  g.addColorStop(1, '#DFE7D6');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SW, SH);
  labels(ctx, 0, text.date || '', text.occasion || '', INK, mark(accent, INK, '#F7F5F0'));

  // Three bands, 106.67 × 320 with 4 between: the photos fill 63% of the slide.
  const bw = 320 / 3;
  const gap = 4;
  for (let b = 0; b < 3; b++) {
    const p = prog(t, 0.05 + b * 0.08, 0.7);
    rise(ctx, p, 10, () => plate(ctx, photos[b], PX + b * (bw + gap), PY, bw, PH, BAND_CROPS[b][0], BAND_CROPS[b][1], 'rgba(0,0,0,0.12)'));
  }

  const title = text.title || '';
  ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  const fitted = fit(ctx, (s) => f(400, s, SERIF), title, SW - TX * 2, 34.7, 20, 'three lights title');
  const { size: ts, base: tBase, desc: tDesc } = settle(ctx, title, fitted, 20, PY + PH + 10, 0, HORIZON - 30);
  const titleShown = ellipsize(ctx, title, SW - TX * 2);
  rise(ctx, hprog(prog(t, 0.15, 0.7)), 8, () => {
    ctx.font = f(400, ts, SERIF);
    paintText(ctx, titleShown, TX - 1.5, tBase, { t, start: 0.15 });
  });

  // Under the title: the tagline at the left, the swipe hint at the right. The hint gets at most 30% of the row (and ends in "…"),
  // so the tagline always keeps the rest; the tagline itself shrinks, then ends in "…".
  const tag = text.tagline || '';
  const row = SW - TX * 2;
  ctx.font = f(400, LABEL, MONO);
  const swipe = ellipsize(ctx, (text.swipe || '').toUpperCase(), row * 0.3, LABEL_SP);
  const swW = swipe ? spaceWidth(ctx, swipe, LABEL_SP) + 12 : 0;
  const tl = fitLines(ctx, italicAt(ctx), tag, row - swW, 1, 14.7, 11, 1.15, 'three lights tagline');
  const tgBase = Math.min(HORIZON - 9, Math.max(tBase + tDesc + 14, HORIZON - 12));
  ctx.fillStyle = INK;
  rise(ctx, hprog(prog(t, 0.3, 0.7)), 6, () => paintLines(ctx, tl, TX, tgBase, { t, start: 0.3 }));
  if (swipe) {
    ctx.fillStyle = accent === DEFAULT_ACCENT ? blend(INK, '#EFEDE6', 0.6) : mark(accent, INK, '#EFEDE6');
    ctx.font = f(400, LABEL, MONO);
    spaced(ctx, swipe, SW - TX, tgBase, LABEL_SP, 'right');
  }
}

/** The hairline horizon: one line across the strip, saffron → ivory → green, so it runs unbroken over the seams. */
function horizon(ctx: CanvasRenderingContext2D) {
  const g = ctx.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, HORIZON_SAFFRON);
  g.addColorStop(0.33, HORIZON_SAFFRON);
  g.addColorStop(0.5, HORIZON_MID);
  g.addColorStop(0.67, HORIZON_MID);
  g.addColorStop(1, HORIZON_GREEN);
  ctx.fillStyle = g;
  ctx.fillRect(0, HORIZON - 0.33, W, 0.67);
}

export const threeLightsCopy = {
  hinglish: {
    date: '26 · 01 · 2027',
    occasion: '78th republic day',
    title: 'teen roshniyan',
    tagline: 'mera India, teen roshniyon mein.',
    swipe: 'swipe →',
    l1: 'i · subah',
    t1: '06:40',
    w1: 'kesari',
    c1: 'pehli roshni, purane patthar par jisne har subah dekhi hai.',
    l2: 'ii · dopahar',
    t2: '12:15',
    w2: 'safed',
    c2: 'dopahar, safed mez par. ek chai, koi jaldi nahi, chhutti.',
    l3: 'iii · shaam',
    t3: '17:50',
    w3: 'hara',
    c3: 'din ke end mein backwaters, dheere ghar ki taraf. yeh mera India hai. tumhara dikhao.',
  },
  hindi: {
    date: '26 · 01 · 2027',
    occasion: '78वाँ गणतंत्र दिवस',
    title: 'तीन रोशनियाँ',
    tagline: 'मेरा भारत, तीन रोशनियों में।',
    swipe: 'स्वाइप →',
    l1: 'i · सुबह',
    t1: '06:40',
    w1: 'केसरी',
    c1: 'पहली रोशनी, उस पुराने पत्थर पर जिसने हर सुबह देखी है।',
    l2: 'ii · दोपहर',
    t2: '12:15',
    w2: 'सफ़ेद',
    c2: 'सफ़ेद मेज़ पर दोपहर। एक चाय, कोई जल्दी नहीं, छुट्टी।',
    l3: 'iii · शाम',
    t3: '17:50',
    w3: 'हरा',
    c3: 'दिन के आख़िर में बैकवॉटर्स, धीरे घर की ओर। यह मेरा भारत है। अपना दिखाओ।',
  },
};

export const threeLightsTpl: Template = {
  id: 'w3-threelights',
  name: 'Three lights',
  nameHi: 'तीन रोशनियाँ',
  format: 'carousel',
  pages: N,
  categories: ['carousel', 'trending'],
  slots: 3,
  duration: 4,
  light: true,
  endLight: true,
  accents: [DEFAULT_ACCENT, '#B03A48', '#2F6B4F', '#27467A'],
  samples: ['jaipur-gate', 'cafe-window', 'kerala-backwater'],
  fields: [
    { key: 'date', label: 'Date', labelHi: 'तारीख़', value: '26 · 01 · 2027', group: ['Cover', 'कवर'] },
    { key: 'occasion', label: 'Occasion', labelHi: 'मौक़ा', value: '78th Republic Day' },
    { key: 'title', label: 'Title', labelHi: 'शीर्षक', value: 'तीन रोशनियाँ' },
    { key: 'tagline', label: 'Line under it', labelHi: 'नीचे की पंक्ति', value: 'my India, in three lights.' },
    { key: 'swipe', label: 'Swipe hint', labelHi: 'स्वाइप संकेत', value: 'swipe →' },
    { key: 'l1', label: 'Label', labelHi: 'लेबल', value: 'i · morning', group: ['Light 1: morning', 'रोशनी 1: सुबह'] },
    { key: 't1', label: 'Time', labelHi: 'समय', value: '06:40' },
    { key: 'w1', label: 'Word', labelHi: 'शब्द', value: 'केसरी' },
    { key: 'c1', label: 'Sentence', labelHi: 'वाक्य', value: 'the first light, on old stone that has seen every morning since.', multiline: true },
    { key: 'l2', label: 'Label', labelHi: 'लेबल', value: 'ii · noon', group: ['Light 2: noon', 'रोशनी 2: दोपहर'] },
    { key: 't2', label: 'Time', labelHi: 'समय', value: '12:15' },
    { key: 'w2', label: 'Word', labelHi: 'शब्द', value: 'सफ़ेद' },
    { key: 'c2', label: 'Sentence', labelHi: 'वाक्य', value: 'noon on a whitewashed table. one chai, no hurry, a holiday.', multiline: true },
    { key: 'l3', label: 'Label', labelHi: 'लेबल', value: 'iii · evening', group: ['Light 3: evening', 'रोशनी 3: शाम'] },
    { key: 't3', label: 'Time', labelHi: 'समय', value: '17:50' },
    { key: 'w3', label: 'Word', labelHi: 'शब्द', value: 'हरा' },
    { key: 'c3', label: 'Sentence', labelHi: 'वाक्य', value: 'the backwaters at day’s end, going home slow. this is my India. show me yours.', multiline: true },
  ],
  copy: { hinglish: threeLightsCopy.hinglish },
  draw({ ctx, t, photos, text, accent }) {
    if (onScreen(ctx, 0)) coverSlide(ctx, t, photos, text, accent);
    LIGHTS.forEach((_, n) => onScreen(ctx, n + 1) && lightSlide(ctx, t, n + 1, photos[n], text, accent));
    horizon(ctx);
  },
};
