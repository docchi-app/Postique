/*
 * The layer interpreter (S1.2): draws one PAGE of a compiled doc in post px. Compile once, lay out once per input change (fit results are memoised,
 * so a redraw measures nothing new), draw per frame. No eval, no URLs; behaviour JSON cannot say is a plugin (src/templates/plugins).
 */
import { PX, type Kit, type Look, type Theme, type FrameId, type CreatorDraw } from '../../creator/contract';
import { breakLines, fitText, type FitResult } from '../../creator/fit';
import { markFit } from '../../creator/marks';
import { PAPER } from '../../creator/oklch';
import { INK, face, isHi } from '../../templates/creator/paint';
import { isDevanagari } from '../text';
import { addMark, monthName, statusCta, fill, frame, ink2, makeCx, onAcc, paperGrain, post, pricePill, priceWidth, pill, txt, wordmark, type Cx } from '../../templates/creator/kitdraw';
import type { Img } from '../types';
import type { BeatClock } from '../beat/types';
import { kenBurns, moPart, shakeOf, type MoClock } from './motion';
import { FLOOR, fontOf, leadOf, trackOf, optsOf, type DocRole, type TextOpts } from './typeopts';
import { STYLES } from './styles';
import { boxFor, cellsOf, DEFAULT_AREA, SQUARE } from './itemlayout';
import { fxImg } from './photofx';
import { wallOf } from './chatlines';
import { gradedColour } from '../frames/creator';
import { PAIR_REEL_AREA, pairFills, pairLayersOf, pickPairLayout, soloPairs } from './pairLayouts';
import { drawSweep, headScrim } from './pairSweep';
import { chatLayersOf, pickChatLayout } from './chatLayouts';
import { endLayers } from './endslots';
import { REELS_BOTTOM } from '../beat/safe';
import { layersOf, needsFlat, pickLayout, skipOf, slotsOf } from './layouts';
import { autoFrameDoc } from './frames';
import { getPlugin } from '../../templates/plugins';
import type { ColRole, Layer, PBox, TemplateDoc } from './types';

export type PageItem = { id: string; name: string; price: string; note: string; photo?: Img; sharp: boolean; /** `items.photo: 2`: the second photo of the pair (the after). */ photo2?: Img; sharp2?: boolean; /** Customer love: the one-line caption and the first name. */ line?: string; who?: string };
export type PageData = { kind: 'head' | 'body' | 'tail'; index: number; count: number; items: PageItem[]; /** The post's first item with its photo, and how many items there are: for a tail page that recaps the post (New in's "How to order"). */ recap?: { first: PageItem; n: number }; /** Every body page's items (words only), for a list that sizes by the densest page. */ pages?: PageItem[][]; shared: Record<string, string>; /** A cut Reel: this item was on screen before (its own reveal does not play again). */ again?: boolean; /** The post's own photos (`items.fixed`), not items. */ fixed?: { photo?: Img; sharp: boolean }[] };
/** Time of this frame (seconds) and, for a Reel, where it is in the beat plan: plugins animate from these. */
export type Clock = { t: number; beat?: BeatClock; /** A cut reel inside a transition: only the photos, or only the words. */ part?: 'photo' | 'words'; /** The transition's zoom, inside the photo's frame. */ punch?: number };
export type Rt = { t: number; beat?: BeatClock; /** M1: the clip clock while a motion video frame is painted (absent = the settle pose = the still). */ mo?: MoClock; /** Ken Burns multiplier on photo zoom (1 at rest). */ kb: number;  cx: Cx; doc: TemplateDoc; page: PageData; opt: TextOpts; show: Record<string, boolean>; look: Look; kit: Kit; th: Theme; W: number; H: number; hi: boolean; c: CreatorDraw };

const PHOTO_SCALE = { S: 0.8, M: 0.9, L: 1 } as const;

/* ------------------------------------------------------------------ fit memo (layout once per input change) */

const fits = new Map<string, FitResult>();
// words fitted before their font arrived must be fitted again
if (typeof document !== 'undefined') document.fonts?.addEventListener('loadingdone', () => fits.clear());
function fitMemo(ctx: CanvasRenderingContext2D, s: string, w: number, h: number, lines: number, max: number, min: number, lh: number, font: (px: number) => string, track: number): FitResult {
  const key = `${font(max)}|${s}|${w}|${h}|${lines}|${max}|${min}|${lh}`;
  let r = fits.get(key);
  if (!r) {
    r = fitText(ctx, s, { w, h }, { lines, size: max, min, lh, font, spacing: track || undefined });
    if (fits.size > 400) fits.clear();
    fits.set(key, r);
  }
  return r;
}

const colOf = (rt: Rt, c: ColRole | undefined, dflt: ColRole = 'ink') => {
  switch (c ?? dflt) {
    case 'ink2': return ink2(rt.th);
    case 'paper': return PAPER;
    case 'acc': return rt.th.acc;
    case 'onAcc': return onAcc(rt.th);
    default: return rt.th.ink;
  }
};

/* ------------------------------------------------------------------ words */

/** A shared field's or an item's word, honouring `show` (an optional line switched off reads as empty). */
export const wordOf = (rt: Rt, field: string, item?: number): string => {
  if (rt.show[field] === false) return '';
  const v = item === undefined ? rt.page.shared[field] : rt.page.items[item]?.[field as 'name' | 'price' | 'note' | 'line' | 'who'];
  return (v ?? '').trim();
};

export type TextArgs = { role: DocRole; box: PBox; max: number; min: number; lines: number; col: string; weight?: number; pill?: boolean; loud?: boolean; tag: string; placeholder?: string; /** One line only: sit at the foot of the box. */ sink?: boolean; /** An optional line that does not fit at its floor is left off the post (never overflows, never fails the checker). */ dropLong?: boolean };

/** Fits and draws a word in a box with the post's text options; returns the ink extent (post px) or null when nothing was drawn. */
/** CSS `text-wrap: balance` for a display title (N9: D-A4 breaks "राजस्थानी / दुल्हन मेहंदी", not "राजस्थानी दुल्हन / मेहंदी"): the narrowest width that keeps the line count. */
function balanced(ctx: CanvasRenderingContext2D, s: string, w: number, r: FitResult, font: string): string[] {
  const n = r.lines.length;
  if (n < 2 || s.includes('\n')) return r.lines;
  ctx.font = font;
  let lo = 0;
  let hi = w;
  for (let i = 0; i < 14; i++) {
    const mid = (lo + hi) / 2;
    const b = breakLines(ctx, s, mid);
    if (!b.wide && b.lines.length <= n) hi = mid;
    else lo = mid;
  }
  const b = breakLines(ctx, s, hi);
  return b.lines.length === n ? b.lines : r.lines;
}

export function drawWord(rt: Rt, value: string, a: TextArgs) {
  const { cx, opt } = rt;
  const { ctx } = cx;
  const empty = !value;
  const raw = empty ? (rt.c.preview ? (a.placeholder ?? '') : '') : value;
  if (!raw) return null;
  const hi = isDevanagari(raw);
  const s = opt.upper && !hi ? raw.toUpperCase() : raw;
  const max = Math.max(FLOOR, Math.round(a.max * opt.scale));
  const min = Math.min(max, Math.max(FLOOR, a.min));
  const lh = leadOf(opt.pair, a.role, hi);
  const track = trackOf(opt.pair, a.role, hi);
  // `weight` (a text layer's 600) replaces the pair's own weight for this word; the fit measures the same face
  const font = (px: number) => (a.weight ? fontOf(opt.pair, a.role, px, hi).replace(/^\d+/, String(a.weight)) : fontOf(opt.pair, a.role, px, hi));
  const r = fitMemo(ctx, s, a.box.w, a.box.h, a.lines, max, min, lh, font, track);
  if (a.dropLong && r.state === 'long') return null;
  if (!empty) markFit(r, a.tag, s);
  const centre = opt.centre;
  const x = centre ? a.box.x + a.box.w / 2 : a.box.x;
  const topOf = (n: number) => (a.sink && n === 1 ? a.box.y + Math.max(0, a.box.h - lh * r.size) : a.box.y);
  if (empty) {
    // a placeholder looks like a placeholder: dimmed and italic, never logged (preview only, X2)
    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.font = 'italic ' + font(r.size);
    ctx.fillStyle = a.col;
    ctx.textAlign = centre ? 'center' : 'left';
    ctx.textBaseline = 'alphabetic';
    const y0 = topOf(r.lines.length); // where the typed word will sit: the grey word, the tap and the real one agree
    r.lines.forEach((ln, i) => ctx.fillText(ln, x, y0 + i * lh * r.size + r.size * 0.85));
    ctx.restore();
    return { x0: a.box.x, x1: a.box.x + a.box.w, y0, y1: y0 + r.lines.length * lh * r.size, lh: lh * r.size, n: r.lines.length, empty: true };
  }
  const lines = a.role === 'display' && !track ? balanced(ctx, s, a.box.w, r, font(r.size)) : r.lines;
  const y = topOf(lines.length);
  const e = txt(cx, '', x, y, { role: 'body', font: font(r.size), size: r.size, lines, col: a.col, align: centre ? 'center' : 'left', lead: lh, pill: a.pill, loud: a.loud, tag: a.tag, hi, track: track ? track : undefined });
  return { ...e, empty: false };
}

/* ------------------------------------------------------------------ one item cell */

function drawItem(rt: Rt, i: number, cell: ReturnType<typeof cellsOf>[number], loud: 'price' | 'name' | false, layout: string) {
  const { cx, th, look, kit } = rt;
  const it = rt.page.items[i];
  const st = STYLES[look.style];
  const list = layout === 'list';
  if (!list) {
    const af = autoFrameDoc(rt.doc, look.frame, it.sharp, kit);
    const sc = PHOTO_SCALE[look.size];
    const pb = { x: cell.photo.x + (cell.photo.w * (1 - sc)) / 2, y: cell.photo.y + (cell.photo.h * (1 - sc)) / 2, w: cell.photo.w * sc, h: cell.photo.h * sc };
    const sub: Cx = { ...cx, photo: it.photo, sharp: it.sharp };
    frame(sub, af.frame, boxFor(af.frame, pb), look.size, { zoom: 1.06 * rt.kb, seed: 7 + i });
  }
  const t = cell.text;
  const col = th.ink;
  const nameLines = rt.page.items.length >= 3 && !cell.wide ? 2 : cell.wide && !list ? 3 : 2;
  const nameBox = list ? { x: t.x, y: t.y + (t.h - 40) / 2, w: t.w * 0.64, h: 80 } : { x: t.x, y: t.y, w: t.w, h: Math.min(t.h * 0.5, 150) };
  const nm = drawWord(rt, wordOf(rt, 'name', i), { role: 'display', box: nameBox, max: list ? 40 : rt.page.items.length === 1 ? 64 : 48, min: FLOOR, lines: list ? 1 : nameLines, col, tag: 'item name', loud: loud === 'name' && i === 0, placeholder: 'Name' });
  let y = (nm ? nm.y1 + 14 : t.y) ;
  const price = wordOf(rt, 'price', i);
  if (list) {
    if (price) pricePill(cx, price, { x: t.x + t.w, y: t.y + (t.h - 56) / 2, h: 56, size: 30, anchor: 'right', bg: 'transparent', border: th.ink, col: th.ink, loud: loud === 'price' && i === 0 });
    return;
  }
  if (price) {
    const px = rt.opt.centre ? t.x + t.w / 2 : t.x;
    const bg = st.pillSolid ? th.acc : 'transparent';
    pricePill(cx, price, { x: px, y, h: 56, size: 30, anchor: rt.opt.centre ? 'center' : 'left', bg, border: st.pillSolid ? undefined : th.ink, col: st.pillSolid ? onAcc(th) : th.ink, loud: loud === 'price' && i === 0 });
    y += 68;
  }
  const note = wordOf(rt, 'note', i);
  if (note && y + 40 <= t.y + t.h) drawWord(rt, note, { role: 'body', box: { x: t.x, y, w: t.w, h: t.y + t.h - y }, max: 32, min: FLOOR, lines: 2, col: ink2(th), tag: 'item note', dropLong: true });
}

/* ------------------------------------------------------------------ layers */

/** a round frame in a slot too small for it: the post draws the print frame instead (the doc offers it as the safe one) */
const flatOf = (rt: Rt, slots: ReturnType<typeof slotsOf>) => ((rt.look.frame === 'roundel' && needsFlat(slots)) || (rt.look.frame === 'tag' && needsFlat(slots, 300)) ? ('print' as const) : undefined);
/** The layout id this page draws (`hero` for one item = the doc's own hero look). */
export const layoutIdOf = (rt: Rt) => pickLayout(layoutSel(rt), rt.page.items.length, rt.H > 1500, noFullOf(rt));
/**
 * The slots of the page's layout as layers, for a plugin that draws the items itself (the Offer ticket). `xm` maps the table's x (72..1008) onto a narrower band
 * (the Reel keeps clear of the right rail): x' = x0 + (x - 72) * s, widths scaled too.
 */
export function slotPlan(rt: Rt, L: Extract<Layer, { k: 'items' }>, area: PBox, xm?: { x0: number; s: number }) {
  const tall = rt.H > 1500;
  const n = rt.page.items.length;
  const id = layoutIdOf(rt);
  const slots = slotsOf(id, n, tall, area, true);
  const flat = flatOf(rt, slots);
  const mx = (x: number) => (xm ? xm.x0 + (x - 72) * xm.s : x);
  const ms = (w: number) => (xm ? w * xm.s : w);
  const layers = slots.map((sl, i) => {
    const raw = layersOf(sl, i, tall, flat, L.loud === undefined ? 'price' : L.loud);
    // a one-line slot (4-up grid): the photo gives 30 px so the name takes 3 lines (long names at the 26 px floor); in a narrowed band (the Reel) the name also stays clear of its right-anchored price pill (about 180 px wide)
    const sq = sl.mode === 'line' ? 30 : 0;
    const pill = xm ? raw.find((l) => l.k === 'sticker' && l.at?.anchor === 'right') : undefined;
    return raw.map((l): Layer => {
      if (sq && l.k === 'photo' && typeof l.box === 'object') return { ...l, box: { ...l.box, x: mx(l.box.x), w: ms(l.box.w), h: l.box.h - sq } };
      if (sq && l.k === 'sticker' && l.at) return { ...l, at: { ...l.at, x: mx(l.at.x), y: l.at.y - sq } };
      if (sq && l.k === 'text' && typeof l.box === 'object') return { ...l, box: { x: mx(l.box.x), y: l.box.y - sq, w: pill && pill.k === 'sticker' && pill.at ? Math.max(120, Math.min(ms(l.box.w), mx(pill.at.x) - 184 - mx(l.box.x))) : ms(l.box.w), h: 96 }, fit: l.fit ? { ...l.fit, lines: 3 } : l.fit };
      if (l.k === 'photo' && typeof l.box === 'object') return { ...l, box: { ...l.box, x: mx(l.box.x), w: ms(l.box.w) } };
      if (l.k === 'text' && typeof l.box === 'object') return { ...l, box: { ...l.box, x: mx(l.box.x), w: ms(l.box.w) } };
      if (l.k === 'sticker' && l.at) return { ...l, at: { ...l.at, x: mx(l.at.x) } };
      return l;
    });
  });
  return { id, slots, layers };
}
export const drawSlotLayers = (rt: Rt, ls: Layer[]) => ls.forEach((l) => drawLayerAt(rt, l, { on: false }));

/** The draft's layout picks, only for a doc whose items layer takes them. */
export const noFullOf = (rt: Rt): string[] => {
  const l = rt.doc.body.find((x) => x.k === 'items' && x.layouts);
  return l && l.k === 'items' ? skipOf(l) : [];
};
const layoutSel = (rt: Rt) => (rt.doc.body.some((l) => l.k === 'items' && l.layouts) ? rt.c.layout : undefined);

function holds(rt: Rt, w: NonNullable<Layer['when']>): boolean {
  if (typeof w === 'string') {
    const neg = w.startsWith('!');
    const key = neg ? w.slice(1) : w;
    return (!!wordOf(rt, key) || !!wordOf(rt, key, 0)) !== neg;
  }
  // a one-item page draws the doc's own hero layers while its layout is `hero`; any other layout is the items layer's (R1 fix-3)
  if (w.items && (w.items === '1') !== (rt.page.items.length === 1 && pickLayout(layoutSel(rt), 1, rt.H > 1500, noFullOf(rt)) === 'hero')) return false;
  if (w.kit === 'wa' && !rt.kit.wa?.number?.trim()) return false;
  if (w.date && !wordOf(rt, 'date')) return false;
  if (w.frame) {
    const neg = w.frame.startsWith('!');
    const want = neg ? w.frame.slice(1) : w.frame;
    const it = rt.page.items[0] ?? rt.page.fixed?.[0];
    const got = autoFrameDoc(rt.doc, rt.look.frame, !!it?.sharp, rt.kit).frame;
    if ((got === want) === neg) return false;
  }
  return true;
}

/** The print frame's caption: hand-set, on the foot of the white card (D-A4: "new in ✦" left, the month right). */
function printCaption(rt: Rt, typed: string) {
  // N7: the hand-set foot is "new in ✦" left and ONE kicker segment right (D-A4: "winter edit"); a typed kicker "new in · december · christmas special" is split, never printed whole (no duplicated month)
  const month = monthName(rt.hi).toLowerCase();
  const segs = typed.split(/\s*[·•]\s*/).filter(Boolean);
  const left = `${(segs[0] || rt.cx.T.newIn).toLowerCase()} ✦`;
  const right = segs.length > 1 ? segs[segs.length - 1] : segs[0] === month ? '' : month;
  return (g: CanvasRenderingContext2D, l: { foot: { x: number; y: number; w: number; h: number } | null }) => {
    if (!l.foot) return;
    g.font = face('hand', 44, isHi(left) || rt.hi);
    g.fillStyle = INK;
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.fillText(left, l.foot.x, l.foot.y + l.foot.h / 2);
    g.textAlign = 'right';
    g.fillText(right, l.foot.x + l.foot.w, l.foot.y + l.foot.h / 2);
    g.textAlign = 'left';
  };
}

/** A layer as a moving part (M1): its named part's move, else a soft rise staggered by order. No clock = drawn as is. */
function drawLayer(rt: Rt, L: Layer, grainLater: { on: boolean }, idx: number) {
  if (!rt.mo || L.k === 'ground') return drawLayerAt(rt, L, grainLater);
  if (L.when && !holds(rt, L.when)) return;
  const box = 'box' in L && L.box && L.box !== 'full' ? L.box : { x: 0, y: 0, w: rt.W, h: rt.H };
  moPart(rt, L.part ?? `L${idx}`, box, () => drawLayerAt(rt, L, grainLater), 0, { move: 'soft', t: 0.1 * idx + 0.08 });
}

/** The picture's two ends fade into `rgb` inside the frame's own window (its scallops, tears and turn included), never over the frame. */
function fadeEnds(ctx: CanvasRenderingContext2D, res: ReturnType<typeof frame>, fb: PBox, rgb: string) {
  const r = { x: res.inner.x * PX, y: res.inner.y * PX, w: res.inner.w * PX, h: res.inner.h * PX };
  ctx.save();
  ctx.scale(PX, PX);
  ctx.clip(res.clip);
  ctx.scale(1 / PX, 1 / PX);
  ctx.translate(fb.x + fb.w / 2, fb.y + fb.h / 2);
  ctx.rotate((res.rot * Math.PI) / 180);
  ctx.translate(-(fb.x + fb.w / 2), -(fb.y + fb.h / 2));
  const end = (edge: number, to: number) => {
    const g = ctx.createLinearGradient(0, edge, 0, to);
    g.addColorStop(0, `rgb(${rgb})`);
    g.addColorStop(0.3, `rgb(${rgb})`);
    g.addColorStop(0.65, `rgba(${rgb},.55)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(r.x - 4, Math.min(edge, to), r.w + 8, Math.abs(to - edge));
  };
  end(r.y - 2, r.y + Math.min(56, r.h * 0.1));
  end(r.y + r.h + 2, r.y + r.h - Math.min(110, r.h * 0.2));
  ctx.restore();
}

function drawLayerAt(rt: Rt, L: Layer, grainLater: { on: boolean }) {
  const { cx, th, W, H } = rt;
  const { ctx } = cx;
  if (L.when && !holds(rt, L.when)) return;
  switch (L.k) {
    case 'ground':
      fill(cx, 0, 0, W, H, L.fill === 'paper' ? th.paper : th.bg);
      if (L.grain) grainLater.on = true;
      return;
    case 'photo': {
      const it0 = L.of === 'fixed' ? rt.page.fixed?.[L.index ?? 0] : rt.page.items[L.index ?? 0];
      // a pair's second half reads the item's second photo
      const it = L.half === 1 && it0 && 'photo2' in it0 ? { photo: (it0 as PageItem).photo2, sharp: !!(it0 as PageItem).sharp2 } : it0;
      // AC-N7: both halves of a pair get the same grade: the frame / sharpness pick comes from the AFTER photo for each
      const sharp = L.half !== undefined && it0 && 'photo2' in it0 ? !!(it0 as PageItem).sharp2 : !!it?.sharp;
      const box = L.box === 'full' ? { x: 0, y: 0, w: W, h: H } : L.box;
      // a pair layout that fixes the frame (sweep, split) keeps it for a small photo too: a tilted print cannot be split at a straight line
      const fixed = L.half !== undefined && !!L.frames;
      const af = fixed ? { frame: L.frames![0], auto: false } : autoFrameDoc(rt.doc, L.frames?.[0] ?? rt.look.frame, sharp, rt.kit);
      // crop / hide the name line before any frame sees the pixels (privacy, D-093); tilt turns the whole framed card about its centre
      const sub: Cx = { ...cx, photo: L.crop || L.blur || it?.photo?.covers?.length ? fxImg(it?.photo, L.crop, L.blur === 'top-line' && rt.show.hideName === true) : it?.photo, sharp: sharp || fixed };
      const typed = (rt.page.shared.label ?? '').trim().toLowerCase();
      const decorate = L.caption && af.frame === 'print' ? printCaption(rt, typed) : undefined;
      const fb = boxFor(af.frame, box);
      if (L.tilt) {
        ctx.save();
        ctx.translate(fb.x + fb.w / 2, fb.y + fb.h / 2);
        ctx.rotate((Math.max(-4, Math.min(4, L.tilt)) * Math.PI) / 180);
        ctx.translate(-(fb.x + fb.w / 2), -(fb.y + fb.h / 2));
      }
      const res = frame(sub, af.frame, fb, rt.look.size, { zoom: (L.zoom ?? 1.06) * rt.kb * (L.alt && rt.page.again && rt.beat && !rt.beat.outro && rt.beat.seg % 2 === 1 ? L.alt : 1), ...(decorate ? { caption: true, rot: L.rot ?? -1.4, seed: 5, decorate } : L.rot != null ? { rot: L.rot } : {}) });
      if (L.fade && sub.photo && !sub.photo.ph) fadeEnds(ctx, res, fb, gradedColour(wallOf(sub.photo), rt.th.ground));
      if (L.tilt) ctx.restore();
      if (L.shade) {
        const h = Math.round(H * (L.shadeH ?? 0.4));
        if (L.shade !== 'top') {
          const g = ctx.createLinearGradient(0, H - h, 0, H);
          g.addColorStop(0, 'rgba(27,23,20,0)');
          g.addColorStop(0.5, 'rgba(27,23,20,.45)');
          g.addColorStop(1, `rgba(27,23,20,${STYLES[rt.look.style].shadeBottom})`);
          ctx.fillStyle = g;
          ctx.fillRect(0, H - h, W, h);
          addMark(cx, { kind: 'shade', x: 0, y: H - h, w: W, h, tag: 'shade' });
        }
        if (L.shade !== 'bottom') {
          const g = ctx.createLinearGradient(0, 0, 0, 300);
          g.addColorStop(0, 'rgba(27,23,20,.32)');
          g.addColorStop(1, 'rgba(27,23,20,0)');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, W, 300);
          addMark(cx, { kind: 'shade', x: 0, y: 0, w: W, h: 300, tag: 'top shade' });
        }
      }
      return;
    }
    case 'text': {
      const v = wordOf(rt, L.field, L.of === 'item' ? (L.item ?? 0) : undefined);
      if (!v && L.hideEmpty) return;
      const f = L.fit ?? { max: L.role === 'display' ? 72 : 36, min: FLOOR, lines: L.role === 'display' ? 2 : 1 };
      const e = drawWord(rt, v, { role: L.role, box: L.box, max: f.max, min: f.min, lines: f.lines, col: colOf(rt, L.col), weight: L.weight, pill: L.pill, loud: L.loud, sink: L.sink, tag: L.field, placeholder: rt.doc.fields?.find((d) => d.key === L.field)?.placeholder?.[rt.hi ? 1 : 0] });
      const tr = L.trail && wordOf(rt, L.trail.field, L.of === 'item' ? (L.item ?? 0) : undefined);
      if (tr) {
        const paper = !!L.trail!.paper;
        const x = e && !e.empty ? e.x1 + 20 : L.box.x;
        pricePill(cx, tr, { x, y: L.box.y - 10, h: L.trail!.h, size: 30, bg: paper ? PAPER : 'transparent', border: paper ? PAPER : th.ink, col: paper ? INK : th.ink });
      }
      return;
    }
    case 'sticker': {
      const v = wordOf(rt, L.field, L.of === 'item' ? (L.item ?? 0) : undefined);
      if (!v) return;
      const solid = (L.solid || STYLES[rt.look.style].pillSolid) && !L.outline;
      if (L.shape === 'price') {
        // `maxW`: a price wider than its room is scaled down about its anchor
        const k = L.maxW ? Math.min(1, L.maxW / priceWidth(cx, v, L.h)) : 1;
        ctx.save();
        // only then: the checker's boxes (addMark) don't follow the context's transform
        if (k < 1) ctx.setTransform(ctx.getTransform().translate(L.at.x * (1 - k), L.at.y * (1 - k)).scale(k));
        pricePill(cx, v, { x: L.at.x, y: L.at.y, h: L.h, anchor: L.at.anchor, bg: solid ? th.acc : 'transparent', border: solid ? undefined : th.ink, col: solid ? onAcc(th) : th.ink, loud: L.loud });
        ctx.restore();
      }
      else pill(cx, [{ s: rt.opt.upper && !isDevanagari(v) ? v.toUpperCase() : v, font: fontOf(rt.opt.pair, 'label', Math.round(L.h * 0.5), isDevanagari(v)), gap: 0 }], { x: L.at.x, y: L.at.y, h: L.h, anchor: L.at.anchor, bg: solid ? th.acc : 'transparent', border: solid ? undefined : th.ink, col: solid ? onAcc(th) : th.ink, loud: L.loud });
      return;
    }
    case 'shape':
      if (L.shape === 'rule') {
        ctx.fillStyle = colOf(rt, L.col, 'ink2');
        ctx.fillRect(L.box.x, L.box.y, L.box.w, STYLES[rt.look.style].ruleW);
      } else if (L.shape === 'vrule') {
        ctx.fillStyle = colOf(rt, L.col, 'paper');
        ctx.fillRect(L.box.x, L.box.y, L.box.w, L.box.h);
      }
      return;
    case 'wordmark':
      wordmark(cx, L.x, L.y, L.size, colOf(rt, L.col), { maxW: L.maxW, pill: L.pill });
      return;
    case 'cta':
      statusCta(cx, L.y);
      return;
    case 'counter': {
      if (rt.page.count < 2) return;
      // the full-frame pair photos run under the page number
      const overPhoto = rt.page.kind === 'body' && rt.doc.items.photo === 2 && pairFills(pickPairLayout(rt.c.layout, rt.page.items.length)) && pickPairLayout(rt.c.layout, rt.page.items.length) !== 'sweep';
      const s = `${rt.page.index + 1} / ${rt.page.count}`;
      txt(cx, s, L.at.x, L.at.y, { role: 'lab', size: 28, col: overPhoto ? PAPER : ink2(th), tag: 'counter' });
      return;
    }
    case 'items': {
      if (L.plugin) {
        const fn = getPlugin(L.plugin);
        ctx.save();
        fn?.(rt, { x: 0, y: 0, w: W, h: H }, L.args ?? {});
        ctx.restore();
        return;
      }
      const tall = H > 1500;
      const area = L.area ?? DEFAULT_AREA[tall ? 'tall' : 'feed45'];
      const n = rt.page.items.length;
      if (L.chat) {
        // F3: Customer love: screenshot cards, cropped on the device; any frame is a card style (round ones fall back to print)
        const flat = rt.look.frame === 'roundel' || rt.look.frame === 'scallopc' || rt.look.frame === 'circle' ? ('print' as const) : undefined;
        chatLayersOf(pickChatLayout(rt.c.layout, n), n, area, flat).forEach((l) => drawLayerAt(rt, l, { on: false }));
        return;
      }
      if (L.pair) {
        // F2: before/after pairs: the pair family's layers (photos by half, divider, name + price)
        const id = pickPairLayout(rt.c.layout, n);
        const flat = rt.look.frame === 'roundel' || rt.look.frame === 'scallopc' || rt.look.frame === 'circle' ? ('print' as const) : undefined;
        const all = pairLayersOf(id, n, tall && !pairFills(id) ? PAIR_REEL_AREA : area, tall, flat);
        // a long price pushes the name's right edge back (the layout keeps 200 px for it) and gives the name a second line. When that leaves the
        // name under 160 px, the name takes the whole caption on one line and the price goes under it, never wider than the caption
        const long = (item: number) => {
          const { w: cap, y } = all.find((l): l is Extract<Layer, { k: 'text' }> => l.k === 'text' && l.field === 'name' && l.item === item)!.box;
          const pw = priceWidth(cx, wordOf(rt, 'price', item), 56);
          const over = Math.max(0, pw - 176);
          // a caption at the foot of the page has no room under it (the page number is there): the price stays beside the name and is scaled down
          const low = y + 120 > 1240;
          const tight = cap - over < 160;
          return { over: tight && low ? Math.max(0, cap - 160) : over, under: tight && !low, full: cap + 200, pw, ...(tight && low ? { fit: Math.max(cap, 160) + 16 } : {}) };
        };
        const pl = soloPairs(all, rt.page.items).map((l): Layer => {
          if (l.k === 'sticker' && l.field === 'price') {
            const p = long(l.item ?? 0);
            return p.under ? { ...l, at: { ...l.at, y: l.at.y + 56 }, ...(p.pw > p.full ? { maxW: p.full } : {}) } : p.fit ? { ...l, maxW: p.fit } : l;
          }
          if (l.k !== 'text' || l.field !== 'name') return l;
          const p = long(l.item ?? 0);
          if (p.under) return { ...l, box: { ...l.box, w: p.full }, ...(l.fit ? { fit: { ...l.fit, max: Math.min(48, l.fit.max), lines: 1 } } : {}) };
          return p.over ? { ...l, box: { ...l.box, w: l.box.w - p.over }, ...(l.fit ? { fit: { ...l.fit, lines: 2 } } : {}) } : l;
        });
        if (id === 'sweep') drawSweep(rt, pl, (l) => drawLayerAt(rt, l, { on: false }));
        else {
          const one = (l: Layer) => drawLayerAt(rt, l, { on: false });
          pl.filter((l) => l.k === 'photo').forEach(one);
          if (tall && pairFills(id)) headScrim(rt);
          pl.filter((l) => l.k !== 'photo').forEach(one);
        }
        return;
      }
      // R1 fix-3: the layout id for this many photos (a draft field per count), any layout with any frame
      const id = pickLayout(layoutSel(rt), n, tall, noFullOf(rt));
      const slots = L.layout === 'list' ? [] : slotsOf(id, n, tall, area, false, !!L.fill);
      if (slots.length) {
        // a round frame in a slot too small for it: the post draws the print frame instead (the doc offers it as the safe one)
        const flat = flatOf(rt, slots);
        slots.forEach((s, i) => layersOf(s, i, tall, flat, L.loud === undefined ? 'price' : L.loud).forEach((l) => drawLayerAt(rt, l, { on: false })));
        return;
      }
      // more items than the photo layouts hold (5 on the Product Reel's end card): names and prices as rows
      const cells = cellsOf('list', n, area, tall);
      const loud = L.loud === undefined ? 'price' : L.loud;
      cells.forEach((c, i) => drawItem(rt, i, c, loud, 'list'));
      return;
    }
    case 'plugin': {
      const fn = getPlugin(L.name);
      if (fn) {
        ctx.save();
        fn(rt, L.box ?? { x: 0, y: 0, w: W, h: H }, L.args ?? {});
        ctx.restore();
      }
    }
  }
}

/** A before/after Reel whose layout lies on paper: the words made for full-frame photos turn to ink, and the heading stays above the photos. */
function pairWords(layers: Layer[], c: CreatorDraw, n: number): Layer[] {
  if (c.fmt === 'feed45' || pairFills(pickPairLayout(c.layout, n)) || !layers.some((l) => l.k === 'items' && l.pair)) return layers;
  return layers.map((l): Layer => (l.k === 'text' && l.col === 'paper' ? { ...l, col: 'ink', pill: false, box: { ...l.box, h: 120 } } : l.k === 'wordmark' && l.col === 'paper' ? { ...l, col: 'ink', pill: false } : l));
}

/** Draws one page of `layers` at strip slide `slide` (the page's x in the strip). */
/** `flow` layers (R1 round 5, Festival): what an empty optional line or a missing WhatsApp number frees goes to the photos, and the words below move down. */
function flowed(rt: Rt, layers: Layer[]): Layer[] {
  if (!layers.some((l) => l.flow)) return layers;
  const date = wordOf(rt, 'date') ? 0 : 90;
  const words = rt.page.items.length === 1 && !wordOf(rt, 'name', 0) && !wordOf(rt, 'price', 0) ? 74 : 0;
  const wa = rt.H > 1500 && !rt.kit.wa?.number?.trim() ? 80 : 0;
  const all = date + words + wa;
  return layers.map((l): Layer => {
    const o = l as Layer & { box?: PBox | 'full'; area?: PBox; at?: { x: number; y: number } };
    if (l.flow === 'grow') {
      const key = o.area ? 'area' : 'box';
      const b = o[key] as PBox;
      return { ...l, [key]: { ...b, h: b.h + all } } as Layer;
    }
    const d = l.flow === 'move' ? all : l.flow === 'foot' ? wa : 0;
    if (!d) return l;
    return (o.at ? { ...l, at: { ...o.at, y: o.at.y + d } } : { ...l, box: { ...(o.box as PBox), y: (o.box as PBox).y + d } }) as Layer;
  });
}

/** The Product Reel: a doc the beat plan cuts, one product at a time, with an all-products end page. */
const isCutReel = (doc: TemplateDoc) => !!doc.beat && !doc.beat.noCuts && doc.body.some((l) => l.k === 'items' && l.end);
/** Look Motion on a cut reel: how far a photo travels inside its frame over its time on screen, and how hard it bumps on each beat. */
const REEL_MOVE = { none: [0, 0], calm: [0.05, 0], lively: [0.1, 0.05], bold: [0.18, 0.13] } as const;
function reelZoom(clock: Clock, look: Look): number {
  const b = clock.beat;
  if (!b || b.still) return 1;
  const [go, bump] = REEL_MOVE[look.motion ?? 'lively'];
  const u = b.outro ? 0 : Math.min(1, b.segT / Math.max(0.3, b.segLen));
  return (1 + go * u) * (1 + bump * Math.exp(-b.sinceBeat * 9)) * (clock.punch ?? 1);
}
/** How a product name fits: its size (up to `top`, down to `min`) and height in `w`, `long` when it needs more than `lines`. */
function nameFit(rt: Rt, v: string, w: number, lines: number, top: number, min: number) {
  const { opt } = rt;
  const hi = isDevanagari(v);
  const lh = leadOf(opt.pair, 'display', hi);
  const r = fitMemo(rt.cx.ctx, opt.upper && !hi ? v.toUpperCase() : v, w, 9999, lines, top, min, lh, (px) => fontOf(opt.pair, 'display', px, hi), trackOf(opt.pair, 'display', hi));
  return { size: r.size, h: r.lines.length * lh * r.size, long: r.state === 'long' };
}
/** Every product of the reel, and the ones on this page (a page's own words may come from the shared line). */
const reelItems = (rt: Rt) => [...(rt.page.pages?.flat() ?? []), ...rt.page.items];
/** One size for every product name of the reel: the largest (up to `max`) at which the longest still fits `w` in two lines. `h` = the height of the tallest name. */
function reelNames(rt: Rt, w: number, max: number): { size: number; h: number } {
  const on = rt.show.name !== false;
  const all = on ? reelItems(rt).map((it) => it.name.trim()).filter(Boolean) : [];
  if (!all.length && rt.c.preview) all.push('A');
  const top = Math.max(FLOOR, Math.round(max * rt.opt.scale));
  const size = Math.min(top, ...all.map((v) => nameFit(rt, v, w, 2, top, FLOOR).size));
  return { size: size / rt.opt.scale, h: Math.max(0, ...all.map((v) => nameFit(rt, v, w, 2, size, size).h)) };
}
/** The reel's real boxes: photo, name right under it, then the price with the benefit word beside it. The block has one place for the whole reel (from its tallest name), so nothing jumps between products. */
function reelLayers(rt: Rt, layers: Layer[]): Layer[] {
  const wa = !!rt.kit.wa?.number?.trim();
  const foot = wa ? 1366 : REELS_BOTTOM * 3 - 6;
  const n = rt.page.items.length;
  const size = rt.look.size;
  const centre = rt.opt.centre;
  if (n >= 2) {
    const flat = ['roundel', 'scallopc', 'circle'].includes(rt.look.frame) ? ('print' as const) : undefined;
    const ratio = rt.page.items.map((it) => (it.photo ? it.photo.w / Math.max(1, it.photo.h) : 1));
    const nameH = (i: number, px: number, w: number) => {
      const v = wordOf(rt, 'name', i) || (rt.c.preview ? 'A' : '');
      if (!v) return 0;
      // one very long name does not make the others tiny: from 42 px down it shrinks alone
      return px > 42 && nameFit(rt, v, w, n === 2 ? 4 : 3, px, px).long ? Infinity : nameFit(rt, v, w, n === 2 ? 4 : 3, px, FLOOR).h;
    };
    return layers.flatMap((l) => (l.k === 'items' ? endLayers(n, foot - 14, ratio, size, n === 2 ? 78 : 60, nameH, (i) => !!wordOf(rt, 'price', i), { scale: rt.opt.scale, centre, frame: flat }) : [l]));
  }
  const words = ['w1', 'w2', 'w3'].some((k) => wordOf(rt, k));
  const priced = wordOf(rt, 'price', 0);
  const anyPrice = rt.show.price !== false && reelItems(rt).some((it) => it.price.trim());
  // beside the price when the words run from the left; a row of its own when they are centred
  const beside = words && anyPrice && !centre;
  const row = (anyPrice ? 84 : 0) + (words && !beside ? 92 : 0) + (beside ? 6 : 0);
  // centred words stand under the photo's middle, clear of the right rail on both sides
  const col = centre ? { x: 184, w: 712 } : { x: 72, w: 780 };
  const nm = reelNames(rt, col.w, { S: 150, M: 116, L: 84 }[size]);
  const top = 326;
  const full = foot - row - 38 - reelNames(rt, col.w, 84).h - top;
  const side = Math.round(Math.min(full * { S: 0.66, M: 0.84, L: 1 }[size], foot - row - 38 - nm.h - top));
  const pw = Math.min(936, side);
  const nameY = top + side + 24;
  const priceY = nameY + nm.h + (nm.h ? 14 : 0);
  const bleedY = foot - row + (anyPrice ? 0 : 6);
  const full1 = autoFrameDoc(rt.doc, rt.look.frame, !!rt.page.items[0]?.sharp, rt.kit).frame === 'bleed';
  return layers.map((l): Layer => {
    const bleed = 'when' in l && !!l.when && typeof l.when === 'object' && l.when.frame === 'bleed';
    if (l.k === 'photo' && l.box !== 'full') return { ...l, box: { x: centre ? 540 - pw / 2 : 72, y: top, w: pw, h: side } };
    if (l.k === 'text' && l.field === 'name') {
      if (bleed) return { ...l, box: { ...col, y: bleedY - 260, h: 246 }, fit: { max: reelNames(rt, col.w, 112).size, min: FLOOR, lines: 2 } };
      return { ...l, box: { ...col, y: nameY, h: 9999 }, sink: undefined, fit: { max: nm.size, min: FLOOR, lines: 2 } };
    }
    const y = full1 ? bleedY : priceY;
    if (l.k === 'sticker') return { ...l, at: centre ? { x: 540, y, anchor: 'center' } : { ...l.at, y } };
    if (l.k === 'plugin' && l.box) {
      const px = beside && priced ? priceWidth(rt.cx, priced, 68) + 28 : 0;
      return { ...l, box: { ...l.box, x: col.x + px, w: col.w - px, y: y + (beside ? -2 : anyPrice ? 84 : 0) } };
    }
    return l;
  });
}

export function drawPage(ctx: CanvasRenderingContext2D, doc: TemplateDoc, layers: Layer[], page: PageData, c: CreatorDraw, th: Theme, slide: number, clock: Clock = { t: 0 }) {
  const H = c.fmt === 'feed45' ? 1350 : 1920;
  const cx = makeCx(ctx, c, page.shared, undefined, th, slide);
  const grain = { on: false };
  const mo = c.mo && c.mo.level !== 'none' ? c.mo : undefined;
  const reel = isCutReel(doc);
  const rt: Rt = { t: clock.t, beat: clock.beat, mo, kb: kenBurns(mo, c.look.style === 'bold') * (reel ? reelZoom(clock, c.look) : 1), cx, doc, page, opt: optsOf(c.type), show: c.show ?? {}, look: c.look, kit: c.kit, th, W: 1080, H, hi: cx.hi, c };
  const sh = shakeOf(doc.motion, mo);
  if (sh.x || sh.y) {
    // the post is wider than the canvas for a moment: fill the bare edges first (Design DA B2)
    ctx.save();
    ctx.translate(cx.dx, 0);
    ctx.fillStyle = th.bg;
    ctx.fillRect(0, 0, 360, H / PX);
    ctx.restore();
    ctx.translate(sh.x, sh.y);
  }
  post(cx, H, () => {
    const ls = pairWords(flowed(rt, layers), c, page.items.length);
    if (reel) {
      const part = clock.part;
      reelLayers(rt, ls).forEach((L) => (part && (part === 'photo') !== (L.k === 'photo' || L.k === 'ground') ? L.k === 'ground' && (grain.on = !!L.grain) : drawLayerAt(rt, L, grain)));
      if (grain.on && part !== 'photo') paperGrain(cx, 1080, H);
      return;
    }
    // the Status version of the Product reel shares the layout, one product a page
    (doc.id === 'cr-reel-status916' && page.items.length === 1 ? reelLayers(rt, ls) : ls).forEach((L, i) => drawLayer(rt, L, grain, i));
    if (grain.on) paperGrain(cx, 1080, H);
  });
}

export { PX, SQUARE };
export type { FrameId };
