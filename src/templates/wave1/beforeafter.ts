/*
 * Before / after: 2 photos, and its 3-pair variant (wave 1 draft, Creator).
 * Concept: a transformation, told straight. A bold hook on top, the pair side by side at the same size (an honest
 * comparison), BEFORE / AFTER on chips at the photos' top corners, an arrow between them, and the job at the foot:
 * "DM to book". The pair is the repeatable unit: the 3-pair variant is a hook slide, a middle pair with its own label,
 * and a last pair that carries the call to action.
 * Look: Wrapped pack, Chrome + black: near-black ground, chrome (silver) BEFORE chip, the creator's colour on AFTER
 * and on the arrow. Labels are editable (BEFORE / AFTER, THEN / NOW, PEHLE / BAAD).
 * Type: Anton (hook, chips, pair labels) + Inter Tight (kicker, call to action): two faces.
 * Scale: 11 kicker · 14 call to action · 16 chips · 32 pair label · 40 hook.
 * No text on photos: the chips are opaque.
 */
import { easeBack, grain, photoIn, prog, rrect } from '../../engine/draw';
import type { Layout } from '../../engine/layout';
import { hprog, isDevanagari, paintText } from '../../engine/text';
import type { Img, Template } from '../../engine/types';
import { ANTON, SANS, f } from '../fonts';
import { cellsFrom } from '../seam';
import { M, SH, SW, TAU, ascent, fitLines, ground, header, onColour, onScreen, paintLines, rise, wordCuts } from '../wave0/kit';

const INK = '#0B0B0C';
const WHITE = '#F5F5F5';
/** Anton has no Devanagari; its fallback (Anek Devanagari) needs a heavier weight to stand next to Anton. */
const antonFor = (text: string) => (s: number) => f(isDevanagari(text) ? 700 : 400, s, ANTON);
const label = f(700, 11, SANS);
const up = (s: string) => (isDevanagari(s) ? s : s.toUpperCase());

/** A chrome gradient (for the BEFORE chip). */
function chrome(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const g = ctx.createLinearGradient(x, y, x + w * 0.4, y + h * 2);
  g.addColorStop(0, '#F4F5F7');
  g.addColorStop(0.45, '#A9AEB8');
  g.addColorStop(0.55, '#D9DCE1');
  g.addColorStop(1, '#8D939E');
  return g;
}

/** An Anton chip on a photo's corner. `fill` may be a gradient. Returns nothing; the chip is opaque. */
function chip(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, fill: string | CanvasGradient, fg: string, tag: string) {
  const a = antonFor(s);
  const l = fitLines(ctx, a, up(s), 120, 1, 16, 12, 1, tag);
  ctx.font = a(l.size);
  const w = ctx.measureText(l.lines[0] ?? '').width + 20;
  const h = 28;
  ctx.fillStyle = fill;
  rrect(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.fillStyle = fg;
  paintText(ctx, l.lines[0] ?? '', x + 10, y + h / 2 + ascent(ctx, l.lines[0] ?? '') / 2, { keep: true, plain: true });
}

type PairOpts = {
  i: number;
  n: number;
  kicker: string;
  /** The hook (cover) or the pair's own label (body). */
  head: string;
  big: boolean;
  foot: string;
  footIsCta: boolean;
  lb: string;
  la: string;
  view: View;
};

/** How a pair is shown: side by side, one over the other, or one picture split down the middle. */
type View = 'side' | 'top' | 'split';

/** One pair slide: kicker + counter, a hook or label, the two photos with chips and an arrow, and a foot line. */
function pair(ctx: CanvasRenderingContext2D, x: number, t: number, before: Img | undefined, after: Img | undefined, accent: string, o: PairOpts) {
  ground(ctx, x, INK);
  if (up(o.kicker).length > 34) wordCuts.n++;
  header(ctx, x, up(o.kicker).slice(0, 34), o.i, o.n, 'rgba(245,245,245,0.6)', label);
  // Hook (cover) or the pair's label (body).
  ctx.fillStyle = WHITE;
  const top = o.view === 'top';
  const hs = o.big && !top ? 40 : 32;
  const hl = fitLines(ctx, antonFor(o.head), up(o.head), SW - M * 2, 2, isDevanagari(o.head) ? hs - 8 : hs, 24, 0.92, 'ba head ' + o.i);
  const hBase = (top ? (hl.lines.length > 1 ? 120 : 108) : 128) - (hl.lines.length - 1) * hl.lead;
  rise(ctx, hprog(prog(t, 0.1, 0.5)), 6, () => paintLines(ctx, hl, x + M, hBase, { t, start: 0.1 }));
  // The pair: same size in every view.
  const split = o.view === 'split';
  const py = top ? 134 : 160;
  const ph = top ? 129 : 232;
  const pw = top || split ? SW - M * 2 : (SW - M * 2 - 8) / 2;
  const ax = top || split ? x + M : x + M + pw + 8;
  const ay = top ? py + ph + 8 : py;
  const mid = x + SW / 2;
  const kb = prog(t, 0.2, 0.5);
  const ka = prog(t, 0.6, 0.5);
  ctx.save();
  ctx.globalAlpha *= kb;
  photoIn(ctx, before, () => rrect(ctx, x + M, py, pw, ph, 6), x + M, py, pw, ph);
  ctx.restore();
  ctx.save();
  ctx.globalAlpha *= ka;
  if (split) {
    ctx.beginPath();
    ctx.rect(mid, py, pw / 2, ph);
    ctx.clip();
  }
  photoIn(ctx, after, () => rrect(ctx, ax, ay, pw, ph, 6), ax + (split ? 0 : (1 - ka) * 12), ay, pw, ph);
  ctx.restore();
  if (split && ka > 0) {
    ctx.save();
    ctx.globalAlpha *= ka;
    ctx.fillStyle = WHITE;
    ctx.fillRect(mid - 1, py, 2, ph);
    ctx.restore();
  }
  if (kb > 0) chip(ctx, o.lb, x + M + 8, py + 8, chrome(ctx, x + M + 8, py + 8, 80, 28), INK, 'ba before');
  if (ka > 0) chip(ctx, o.la, (split ? mid : ax) + 8, ay + 8, accent, onColour(accent, INK, WHITE), 'ba after');
  // The arrow between them, on a round badge across the gap.
  const ak = prog(t, 0.9, 0.4, easeBack);
  if (ak > 0) {
    ctx.save();
    ctx.translate(mid, top ? py + ph + 4 : py + ph / 2);
    if (top) ctx.rotate(Math.PI / 2);
    ctx.scale(ak, ak);
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, TAU);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = onColour(accent, INK, WHITE);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-7, 0);
    ctx.lineTo(7, 0);
    ctx.moveTo(2, -5);
    ctx.lineTo(7, 0);
    ctx.lineTo(2, 5);
    ctx.stroke();
    ctx.restore();
  }
  // Foot: the call to action (on an accent underline) or a quiet swipe line.
  if (o.foot) {
    const fy = 424;
    ctx.fillStyle = o.footIsCta ? WHITE : 'rgba(245,245,245,0.6)';
    const fl = fitLines(ctx, (s) => f(o.footIsCta ? 700 : 600, s, SANS), o.foot, SW - M * 2, 1, 14, 12, 1, 'ba foot ' + o.i);
    paintLines(ctx, fl, x + M, fy, { t, start: 1 });
    if (o.footIsCta) {
      ctx.font = f(700, fl.size, SANS);
      const w = ctx.measureText(fl.lines[0] ?? '').width;
      ctx.fillStyle = accent;
      ctx.fillRect(x + M, fy + 6, w * prog(t, 1.1, 0.5), 2);
    }
  }
}

/** Example copy (both looks in one set) for the owner's review: Hinglish from the brief's bank [41], Hindi in Devanagari. */
export const beforeAfterCopy = {
  hinglish: {
    kicker: 'custom cake · 4 ghante',
    head: 'pehle vs baad: farak khud dekh lo',
    lb: 'pehle',
    la: 'baad',
    cta: 'apna cake order karne ke liye DM karo',
    p2: 'kone wali table',
    p3: 'darwaza',
    swipe: 'agla dekho →',
  },
  hindi: {
    kicker: 'कस्टम केक · 4 घंटे',
    head: 'पहले और बाद: फ़र्क़ ख़ुद देख लो',
    lb: 'पहले',
    la: 'बाद',
    cta: 'केक ऑर्डर करने के लिए DM करो',
    p2: 'कोने वाली टेबल',
    p3: 'दरवाज़ा',
    swipe: 'अगला देखो →',
  },
};

/** The pair is the unit: 1 pair (default) or 3 pairs. Cells are only for the look chips' thumbnails. */
const pairCells = (x: number) => [
  [x + M, 160, 156, 232],
  [x + M + 164, 160, 156, 232],
];
const topCells = (x: number) => [
  [x + M, 134, 320, 129],
  [x + M, 271, 320, 129],
];
const splitCells = (x: number) => [
  [x + M, 160, 160, 232],
  [x + M + 160, 160, 160, 232],
];
const ONE: Layout = { id: 'ba-1', name: '1 pair', nameHi: '1 जोड़ी', pages: 1, cells: cellsFrom(SW, pairCells(0)) };
const ONE_TOP: Layout = { id: 'ba-1-top', name: 'Top and bottom', nameHi: 'ऊपर-नीचे', pages: 1, cells: cellsFrom(SW, topCells(0)) };
const ONE_SPLIT: Layout = { id: 'ba-1-split', name: 'Split in half', nameHi: 'आधा-आधा', pages: 1, cells: cellsFrom(SW, splitCells(0)) };
const THREE: Layout = {
  id: 'ba-3',
  name: '3 pairs',
  nameHi: '3 जोड़ी',
  pages: 3,
  cells: cellsFrom(SW * 3, [...pairCells(0), ...pairCells(SW), ...pairCells(SW * 2)]),
  // The 3-pair look's own line under the cover (the 1-pair look's is about one job); the editor swaps it in with the look.
  text: { kicker: 'one week · three glow-ups' },
  hinglish: { kicker: 'ek hafta · teen glow-ups' },
};
const THREE_TOP: Layout = { ...THREE, id: 'ba-3-top', name: '3 pairs, top and bottom', nameHi: '3 जोड़ी, ऊपर-नीचे', cells: cellsFrom(SW * 3, [0, 1, 2].flatMap((i) => topCells(SW * i))) };
const viewOf = (id?: string): View => (id?.endsWith('-top') ? 'top' : id?.endsWith('-split') ? 'split' : 'side');

export const beforeAfterTpl: Template = {
  id: 'w1-beforeafter',
  name: 'Before / after',
  nameHi: 'पहले / बाद',
  format: 'carousel',
  pages: 1,
  categories: ['carousel', 'shops'],
  light: false,
  slots: 6,
  duration: 4,
  accents: ['#D7FF3D', '#FF5FA2', '#FF8A3D', '#F5F5F5'],
  samples: ['cake-before', 'cake-after', 'cafe-window', 'coffee-view', 'delhi-lane', 'jaipur-gate'],
  layouts: [ONE, ONE_TOP, ONE_SPLIT, THREE, THREE_TOP],
  noAuto: true,
  gridOptions: { spacing: false, corners: false, bg: false },
  fields: [
    { key: 'kicker', label: 'What it is', labelHi: 'यह क्या है', value: 'custom cake · 4 hours', group: ['The post', 'पोस्ट'] },
    { key: 'head', label: 'Hook', labelHi: 'हुक', value: 'before vs after. no filter.' },
    { key: 'lb', label: 'Left label', labelHi: 'बायाँ लेबल', value: 'before' },
    { key: 'la', label: 'Right label', labelHi: 'दायाँ लेबल', value: 'after' },
    { key: 'cta', label: 'Call to action', labelHi: 'कॉल टू ऐक्शन', value: 'DM “CAKE” to order yours' },
    { key: 'p2', label: 'Pair 2 label', labelHi: 'जोड़ी 2 का लेबल', value: 'the corner table', group: ['Pairs 2 and 3 (3-pair look)', 'जोड़ी 2 और 3 (3 जोड़ी)'] },
    { key: 'p3', label: 'Pair 3 label', labelHi: 'जोड़ी 3 का लेबल', value: 'the doorway' },
    { key: 'swipe', label: 'Swipe line', labelHi: 'स्वाइप लाइन', value: 'swipe for the next one →' },
  ],
  copy: { hinglish: beforeAfterCopy.hinglish },
  draw({ ctx, t, photos, text, accent, grid }) {
    const three = grid?.layout.pages === 3;
    const N = three ? 3 : 1;
    const base = { view: viewOf(grid?.layout.id), n: N, kicker: text.kicker || '', lb: text.lb || '', la: text.la || '' };
    if (onScreen(ctx, 0))
      pair(ctx, 0, t, photos[0], photos[1], accent, {
        ...base,
        i: 1,
        head: text.head || '',
        big: true,
        foot: three ? text.swipe || '' : text.cta || '',
        footIsCta: !three,
      });
    if (three) {
      if (onScreen(ctx, 1)) pair(ctx, SW, t, photos[2], photos[3], accent, { ...base, i: 2, head: text.p2 || '', big: false, foot: text.swipe || '', footIsCta: false });
      if (onScreen(ctx, 2)) pair(ctx, SW * 2, t, photos[4], photos[5], accent, { ...base, i: 3, head: text.p3 || '', big: false, foot: text.cta || '', footIsCta: true });
    }
    grain(ctx, 0.08, SW * N, SH);
  },
};
