/*
 * cr-newin: "New in". A 4:5 carousel of 5 slides (cover; wide / mid / close reframes of the same photo; How to order) and a native 9:16 Status.
 * Draws from the live kit and matches D-A4 (design/business-templates 4f8ec81 `templates2.js`: TPL.newin, TPL.newinS). Nothing is invented (X2):
 * a day-1 post is the shop name, the photo and "New this week"; the price pill, details and order rows appear when the shop types them.
 */
import { drawSignature, signatureMark } from '../../creator/signature';
import { autoFrame, JOBS } from '../../creator/jobs';
import { liveKit } from '../../creator/live';
import type { Kit } from '../../creator/contract';
import { themeOf } from '../../creator/oklch';
import { detailFrame } from '../../creator/lookRules';
import { creatorOf } from './stubs';
import type { Template } from '../../engine/types';
import { ellipsize } from '../../engine/draw';
import { fitText } from '../../creator/fit';
import { INK, face, isHi } from './paint';
import { DETAIL, NEWIN_R, pickSize } from './geom';
import { SEP } from '../../creator/strings-b';
import { fitSpec, fitWord, headerRow } from './fitspecs';
import { addMark, addPill, frame, fill, ink2, makeCx, monthName, paperGrain, parsePrice, post, pricePill, rule, statusCta, txt, wordmark, type Cx } from './kitdraw';

const FIELDS: Template['fields'] = [
  { key: 'label', label: 'Label', labelHi: 'लेबल', value: '', group: ['Slide 1', 'स्लाइड 1'] },
  { key: 'name', label: 'Name', labelHi: 'नाम', value: '', multiline: true },
  { key: 'price', label: 'Price', labelHi: 'दाम', value: '' },
  { key: 'd1', label: 'Detail 1', labelHi: 'ब्योरा 1', value: '', multiline: true, group: ['Slides 2–4', 'स्लाइड 2–4'] },
  { key: 'd2', label: 'Detail 2', labelHi: 'ब्योरा 2', value: '', multiline: true },
  { key: 'd3', label: 'Detail 3', labelHi: 'ब्योरा 3', value: '', multiline: true },
  { key: 'ot', label: 'Order title', labelHi: 'ऑर्डर शीर्षक', value: '', group: ['Slide 5 · How to order', 'स्लाइड 5 · ऑर्डर कैसे करें'] },
  { key: 'o1', label: 'Step 1', labelHi: 'चरण 1', value: '' },
  { key: 'o1s', label: 'Step 1, the line under it', labelHi: 'चरण 1, नीचे की लाइन', value: '' },
  { key: 'o2', label: 'Step 2', labelHi: 'चरण 2', value: '' },
  { key: 'o2s', label: 'Step 2, the line under it', labelHi: 'चरण 2, नीचे की लाइन', value: '' },
  { key: 'o3', label: 'Step 3', labelHi: 'चरण 3', value: '' },
  { key: 'o3s', label: 'Step 3, the line under it', labelHi: 'चरण 3, नीचे की लाइन', value: '' },
];

/** The text of a field, trimmed ('' when untouched: nothing is invented). */
const val = (cx: Cx, k: string) => (cx.text[k] ?? '').trim();

/** The post's name: what the shop typed, else a true neutral line. `typed` says which. */
function headline(cx: Cx, status: boolean) {
  const t = val(cx, 'name');
  const text = t || cx.T.newThisWeek;
  const spec = fitSpec('cr-newin', 'name', { fmt: status ? 'status916' : 'feed45', look: cx.c.look, hi: cx.hi, text })!;
  return { typed: !!t, ...fitWord(cx.ctx, text, spec), spec };
}

function priceLine(cx: Cx, status: boolean) {
  const t = val(cx, 'price');
  if (!t) return null;
  const spec = fitSpec('cr-newin', 'price', { fmt: status ? 'status916' : 'feed45', look: cx.c.look, hi: cx.hi, text: t })!;
  return fitWord(cx.ctx, t, spec);
}

/** The kicker: the right half of the header row. Its box is what the wordmark leaves (one shared fit); a long one steps down to 26 px, then keeps the words that fit. */
function rightLabel(cx: Cx, status: boolean) {
  const typed = val(cx, 'label');
  const s = typed || `${cx.T.newIn}${SEP}${monthName(cx.hi)}`;
  const spec = fitSpec('cr-newin', 'label', { fmt: status ? 'status916' : 'feed45', look: cx.c.look, hi: cx.hi, text: s, kitName: cx.c.kit.name })!;
  const f = fitWord(cx.ctx, s, spec);
  txt(cx, f.text, 1008, status ? 272 : 80, { role: 'lab', size: f.res.size, col: ink2(cx.th), align: 'right', upper: true, track: 0.12, tag: 'label' });
}

function printCaption(cx: Cx) {
  const typed = val(cx, 'label');
  const left = typed ? typed.toLowerCase() : `${cx.T.newIn.toLowerCase()} ✦`;
  const right = monthName(cx.hi).toLowerCase();
  return (g: CanvasRenderingContext2D, l: { foot: { x: number; y: number; w: number; h: number } | null }) => {
    if (!l.foot) return;
    const hiC = isHi(left) || cx.hi;
    g.font = face('hand', 44, hiC);
    g.fillStyle = INK;
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.fillText(left, l.foot.x, l.foot.y + l.foot.h / 2);
    g.textAlign = 'right';
    g.fillText(right, l.foot.x + l.foot.w, l.foot.y + l.foot.h / 2);
    g.textAlign = 'left';
  };
}

function coverArt(cx: Cx, status: boolean) {
  const { look } = cx.c;
  const fr = autoFrame('cr-newin', look.frame, cx.sharp, cx.c.kit).frame;
  const R = pickSize(look.size, status ? NEWIN_R.story : NEWIN_R.feed);
  frame(cx, fr, R, look.size, { caption: fr === 'print', rot: -1.4, seed: 5, decorate: fr === 'print' ? printCaption(cx) : undefined });
  return fr;
}

function slide0(cx: Cx) {
  const th = cx.th;
  const fr = coverArt(cx, false);
  const hd = headline(cx, false);
  const price = priceLine(cx, false);
  const hr = headerRow(cx.c.kit.name, false);
  wordmark(cx, 72, 70, 36, th.ink, fr === 'print' ? { maxW: 860 } : { px: hr.px });
  if (fr !== 'print') rightLabel(cx, false);
  txt(cx, '', 72, cx.hi ? 1024 : 1030, { role: 'disp', size: hd.res.size, lines: hd.res.lines, col: th.ink, loud: !price, tag: 'name' });
  if (price) pricePill(cx, price.text, { x: 1008, y: 1062, h: 64, anchor: 'right', loud: true, size: price.res.size });
  else addPill(cx, cx.T.addPrice, 1008, 1062, 64, 'right');
}

function detail(cx: Cx, i: number) {
  const { look } = cx.c;
  const th = cx.th;
  const base = autoFrame('cr-newin', look.frame, cx.sharp, cx.c.kit).frame;
  const df = detailFrame(base);
  const R = df === 'print' ? { x: 96, y: 76, w: 888, h: 1004 } : { x: 72, y: 72, w: 936, h: 1010 };
  const D = DETAIL[i];
  frame(cx, df, R, look.size, { zoom: D.z, fy: D.fy / 100, rot: D.rot, seed: 3 + i });
  // the one loud thing on a detail slide: the short accent rule over the line
  fill(cx, 72, 1120, 64, 2, th.acc);
  addMark(cx, { kind: 'opaque', x: 72, y: 1120, w: 64, h: 2, loud: true, tag: 'rule' });
  const t = val(cx, 'd' + (i + 1));
  if (t) {
    const spec = fitSpec('cr-newin', 'd' + (i + 1), { fmt: 'feed45', look, hi: cx.hi, text: t })!;
    const f = fitWord(cx.ctx, t, spec);
    txt(cx, '', 72, cx.hi ? 1146 : 1150, { role: 'disp', size: f.res.size, lines: f.res.lines, col: th.ink, lead: cx.hi ? 1.25 : 1.02, tag: 'detail' });
  }
}

/** One line at `size`, stepping down to `min`, then cut with an ellipsis: a derived line (a step, the small memory name) never drops words silently. */
function oneLine(cx: Cx, text: string, w: number, size: number, min: number, lh: number, font: (px: number) => string) {
  const r = fitText(cx.ctx, text, { w }, { lines: 1, size, min, lh, font });
  if (r.state !== 'long') return { size: r.size, lines: r.lines };
  cx.ctx.font = font(min);
  return { size: min, lines: [ellipsize(cx.ctx, text, w)] };
}

const stepFit = (cx: Cx, key: string, text: string) => fitWord(cx.ctx, text, fitSpec('cr-newin', key, { fmt: 'feed45', look: cx.c.look, hi: cx.hi, text })!);

type Row = { t: string; s: string };
function orderRows(cx: Cx): Row[] {
  const rows: Row[] = ['o1', 'o2', 'o3'].map((k) => ({ t: val(cx, k), s: val(cx, k + 's') })).filter((r) => r.t || r.s);
  const wa = cx.c.kit.wa?.number?.trim();
  if (!rows.length && wa) rows.push({ t: cx.c.kit.lang === 'hinglish' ? cx.T.whatsappHg : cx.T.whatsapp, s: wa });
  return rows;
}

function slide4(cx: Cx) {
  const { look } = cx.c;
  const th = cx.th;
  const hiT = cx.hi;
  const rows = orderRows(cx);
  const hg = cx.c.kit.lang === 'hinglish';
  const title = val(cx, 'ot') || (hg ? cx.T.howToOrderHg : cx.T.howToOrder);
  const tf = fitWord(cx.ctx, title, fitSpec('cr-newin', 'ot', { fmt: 'feed45', look, hi: cx.hi, text: title })!);
  txt(cx, '', 72, hiT ? 96 : 110, { role: 'disp', size: tf.res.size, lines: tf.res.lines, col: th.ink, loud: !rows.length, tag: 'order title' });
  rows.forEach((r, i) => {
    const y = 330 + i * 232;
    fill(cx, 72, y, 936, 2, rule(th));
    txt(cx, String(i + 1), 72, y + 30, { role: 'disp', size: 120, col: i === 0 ? th.acc : th.ink, lead: 1, loud: i === 0, tag: 'step number' });
    const f = stepFit(cx, 'o' + (i + 1), r.t);
    txt(cx, '', 220, y + 44, { role: 'body', size: f.res.size, lines: f.res.lines, col: th.ink, weight: 600, hi: isHi(r.t), tag: 'step' });
    if (r.s) {
      const g = stepFit(cx, 'o' + (i + 1) + 's', r.s);
      txt(cx, '', 220, y + (hiT ? 116 : 108), { role: 'body', size: g.res.size, lines: g.res.lines, col: ink2(th), hi: isHi(r.s), tag: 'step line' });
    }
  });
  if (rows.length) fill(cx, 72, 330 + rows.length * 232, 936, 2, rule(th));
  // the shop's signature mark signs the slide off (bottom right, as in the mockup)
  if (cx.c.kit.name.trim()) addMark(cx, signatureMark(drawSignature(cx.ctx, cx.c.kit, 920, 1186, 88, th.ink)));
  // the product, small, in the shop's own frame
  const sig = detailFrame(JOBS['cr-newin'].defaults(cx.c.kit).frame);
  frame(cx, sig === 'print' ? 'stack' : sig, { x: 66, y: 1074, w: 164, h: 210 }, look.size, { zoom: 1.1, seed: 9, rot: sig === 'print' ? 0 : undefined });
  const name = val(cx, 'name');
  const price = val(cx, 'price');
  const bottom = 1278;
  let y = bottom;
  if (price) {
    const pp = parsePrice(price)!;
    y -= 34;
    txt(cx, 'raw' in pp ? pp.raw : '₹' + pp.num + (pp.unit ? ' ' + pp.unit : ''), 252, y, { role: 'num', size: 34, col: ink2(th), lead: 1, tag: 'step price', decor: true });
    y -= 12;
  }
  if (name) {
    const f = oneLine(cx, name, 560, hiT ? 48 : 54, 34, hiT ? 1.22 : 0.95, (px) => face('disp', px, isHi(name)));
    txt(cx, '', 252, y - (hiT ? 1.22 : 0.95) * f.size, { role: 'disp', size: f.size, lines: f.lines, col: th.ink, tag: 'step name', decor: true });
  }
}

function drawFeed(cx: Cx, i: number) {
  fill(cx, 0, 0, 1080, 1350, cx.th.bg);
  if (i === 0) slide0(cx);
  else if (i <= 3) detail(cx, i - 1);
  else slide4(cx);
  paperGrain(cx, 1080, 1350);
}

function drawStatus(cx: Cx) {
  const th = cx.th;
  fill(cx, 0, 0, 1080, 1920, th.bg);
  const fr = coverArt(cx, true);
  const hr = headerRow(cx.c.kit.name, true);
  wordmark(cx, 72, 258, 44, th.ink, fr === 'print' ? { maxW: 860 } : { px: hr.px });
  if (fr !== 'print') rightLabel(cx, true);
  const hd = headline(cx, true);
  const price = priceLine(cx, true);
  const L = cx.hi;
  txt(cx, '', 72, L ? 1240 : 1252, { role: 'disp', size: hd.res.size, lines: hd.res.lines, col: th.ink, loud: !price, tag: 'name' });
  if (price) pricePill(cx, price.text, { x: 1008, y: 1270, h: 72, anchor: 'right', loud: true, size: price.res.size });
  else addPill(cx, cx.T.addPrice, 1008, 1270, 72, 'right');
  statusCta(cx, 1580);
  paperGrain(cx, 1080, 1920);
}

/** "How to order" needs a way to order: with no WhatsApp number in the kit the post is 4 slides (no near-empty slide); it grows to 5 once the number is given. */
const slidesFor = (k: Kit) => (k.wa?.number?.trim() ? 5 : 4);

function make(status: boolean): Template {
  const id = status ? 'cr-newin-status916' : 'cr-newin';
  const pages = status ? undefined : 5;
  return {
    id,
    format: status ? 'story' : 'carousel',
    pages,
    light: true,
    name: status ? 'New in (Status)' : 'New in',
    nameHi: status ? 'नया आया (स्टेटस)' : 'नया आया',
    categories: ['shops'],
    // not `hidden` (stubs.ts): that flag also stops a save counting in recordSave; Home's lists are explicit
    slots: 1,
    duration: 6,
    fields: FIELDS,
    accents: ['#B5506B'],
    samples: ['mithai'],
    draw(a) {
      const c = creatorOf(a, 'cr-newin', status ? 'status916' : 'feed45');
      const th = themeOf(c.kit, c.look);
      if (status) {
        const cx = makeCx(a.ctx, c, a.text, a.photos[0], th, 0);
        post(cx, 1920, () => drawStatus(cx));
        return;
      }
      for (let i = 0; i < slidesFor(c.kit); i++) {
        const cx = makeCx(a.ctx, c, a.text, a.photos[0], th, i);
        post(cx, 1350, () => drawFeed(cx, i));
      }
    },
  };
}

export const newinFeed = make(false);
// `pages` follows the LIVE kit, like every Creator draw (a number given later adds the slide)
Object.defineProperty(newinFeed, 'pages', { get: () => slidesFor(liveKit()), enumerable: true });
export const newinStatus = make(true);
