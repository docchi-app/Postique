/*
 * cr-newin: "New in". A 4:5 carousel of 5 slides (cover; wide / mid / close reframes of the same photo; How to order) and a native 9:16 Status.
 * Draws from the live kit and matches D-A4 (design/business-templates 4f8ec81 `templates2.js`: TPL.newin, TPL.newinS). Nothing is invented (X2):
 * a day-1 post is the shop name, the photo and "New this week"; the price pill, details and order rows appear when the shop types them.
 */
import { PX } from '../../creator/contract';
import { autoFrame, JOBS } from '../../creator/jobs';
import { themeOf } from '../../creator/oklch';
import { detailFrame } from '../../creator/lookRules';
import { creatorOf } from './stubs';
import type { Template } from '../../engine/types';
import { SLIDE_H, SLIDE_W, STORY_H } from '../../engine/types';
import { INK, face, isHi } from './paint';
import { DETAIL, NEWIN_R, pickSize } from './geom';
import { fitSpec, fitWord, type FitSpec } from './fitspecs';
import { addPill, alpha, frame, fill, ink2, makeCx, monthName, paperGrain, post, pricePill, rule, statusCta, txt, wordmark, type Cx } from './kitdraw';
import { addMark } from './kitdraw';

/** The small memory of the product on the last slide is the same words as the cover: a zero-width mark keeps it from counting as a second place to edit them (Words points at the cover headline). */
const ZW = '\u200B';

const FIELDS: Template['fields'] = [
  { key: 'label', label: 'Label', labelHi: 'लेबल', value: '', placeholder: 'New in · December' },
  { key: 'name', label: 'Name', labelHi: 'नाम', value: '', multiline: true, placeholder: 'What is new' },
  { key: 'price', label: 'Price', labelHi: 'दाम', value: '', placeholder: '₹1,100 / kg' },
  { key: 'd1', label: 'Detail 1', labelHi: 'ब्योरा 1', value: '', multiline: true, group: ['Slides 2 to 4', 'स्लाइड 2 से 4'] },
  { key: 'd2', label: 'Detail 2', labelHi: 'ब्योरा 2', value: '', multiline: true },
  { key: 'd3', label: 'Detail 3', labelHi: 'ब्योरा 3', value: '', multiline: true },
  { key: 'ot', label: 'Order title', labelHi: 'ऑर्डर शीर्षक', value: '', group: ['How to order', 'ऑर्डर कैसे करें'], placeholder: 'How to order' },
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

function rightLabel(cx: Cx, status: boolean) {
  const typed = val(cx, 'label');
  const s = typed || `${cx.T.newIn} · ${monthName(cx.hi)}`;
  txt(cx, s, 1008, status ? 272 : 80, { role: 'lab', size: cx.hi ? (status ? 30 : 28) : 26, col: ink2(cx.th), align: 'right', upper: true, track: 0.12, tag: 'label' });
}

function printCaption(cx: Cx, status: boolean) {
  const typed = val(cx, 'label');
  const left = typed ? typed.toLowerCase() : `${cx.T.newIn.toLowerCase()} ✦`;
  const right = monthName(cx.hi).toLowerCase();
  return (g: CanvasRenderingContext2D, l: { foot: { x: number; y: number; w: number; h: number } | null }) => {
    if (!l.foot) return;
    const hiC = isHi(left) || cx.hi;
    g.font = face('hand', status ? 44 : 44, hiC);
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
  frame(cx, fr, R, look.size, { caption: fr === 'print', rot: -1.4, seed: 5, decorate: fr === 'print' ? printCaption(cx, status) : undefined });
  return fr;
}

function slide0(cx: Cx) {
  const th = cx.th;
  const fr = coverArt(cx, false);
  const hd = headline(cx, false);
  const price = priceLine(cx, false);
  wordmark(cx, 72, 70, 36, th.ink, { maxW: fr === 'print' ? 860 : 520 });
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

type Row = { t: string; s: string };
function orderRows(cx: Cx): Row[] {
  const rows: Row[] = ['o1', 'o2', 'o3'].map((k) => ({ t: val(cx, k), s: val(cx, k + 's') })).filter((r) => r.t);
  const wa = cx.c.kit.wa?.number?.trim();
  if (!rows.length && wa) rows.push({ t: cx.T.whatsapp, s: wa });
  return rows;
}

function slide4(cx: Cx) {
  const { look } = cx.c;
  const th = cx.th;
  const hiT = cx.hi;
  const rows = orderRows(cx);
  const title = val(cx, 'ot') || cx.T.howToOrder;
  txt(cx, title, 72, hiT ? 96 : 110, { role: 'disp', size: hiT ? 92 : 104, col: th.ink, w: 936, loud: !rows.length, tag: 'order title' });
  rows.forEach((r, i) => {
    const y = 330 + i * 232;
    fill(cx, 72, y, 936, 2, rule(th));
    txt(cx, String(i + 1), 72, y + 30, { role: 'disp', size: 120, col: i === 0 ? th.acc : th.ink, lead: 1, loud: i === 0, tag: 'step number' });
    const spec: FitSpec = { box: { w: 780 }, opts: { lines: 1, size: 44, min: 30, lh: 1.3, font: (px) => face('body', px, isHi(r.t), 600) } };
    const f = fitWord(cx.ctx, r.t, spec);
    txt(cx, '', 220, y + 44, { role: 'body', size: f.res.size, lines: f.res.lines, col: th.ink, weight: 600, hi: isHi(r.t), tag: 'step' });
    if (r.s) {
      const s2: FitSpec = { box: { w: 780 }, opts: { lines: 1, size: 34, min: 26, lh: 1.3, font: (px) => face('body', px, isHi(r.s), 500) } };
      const g = fitWord(cx.ctx, r.s, s2);
      txt(cx, '', 220, y + (hiT ? 116 : 108), { role: 'body', size: g.res.size, lines: g.res.lines, col: ink2(th), hi: isHi(r.s), tag: 'step line' });
    }
  });
  if (rows.length) fill(cx, 72, 330 + rows.length * 232, 936, 2, rule(th));
  else addPill(cx, cx.T.addNumber, 72, 330, 72);
  // the product, small, in the shop's own frame
  const sig = detailFrame(JOBS['cr-newin'].defaults(cx.c.kit).frame);
  frame(cx, sig === 'print' ? 'stack' : sig, { x: 66, y: 1074, w: 164, h: 210 }, look.size, { zoom: 1.1, seed: 9, rot: sig === 'print' ? 0 : undefined });
  const name = val(cx, 'name');
  const price = val(cx, 'price');
  const bottom = 1278;
  let y = bottom;
  if (price) {
    const p = priceTextOnly(price);
    y -= 34;
    txt(cx, p + ZW, 252, y, { role: 'num', size: 34, col: ink2(th), lead: 1, tag: 'step price' });
    y -= 12;
  }
  if (name) {
    const spec: FitSpec = { box: { w: 560 }, opts: { lines: 1, size: hiT ? 48 : 54, min: 34, lh: hiT ? 1.22 : 0.95, font: (px) => face('disp', px, isHi(name)) } };
    const f = fitWord(cx.ctx, name, spec);
    const lh = (hiT ? 1.22 : 0.95) * f.res.size;
    txt(cx, '', 252, y - lh, { role: 'disp', size: f.res.size, lines: f.res.lines.map((l) => l + ZW), col: th.ink, tag: 'step name' });
  }
}

/** "₹1,100 / kg" as one plain line (the small memory line). */
const priceTextOnly = (s: string) => (/^\s*(₹|rs\.?|inr)/i.test(s) ? s.trim() : /^\s*\d/.test(s) ? '₹' + s.trim() : s.trim());

function drawFeed(cx: Cx, i: number) {
  fill(cx, 0, 0, 1080, 1350, cx.th.bg);
  if (i === 0) slide0(cx);
  else if (i <= 3) detail(cx, i - 1);
  else slide4(cx);
  paperGrain(cx, 1080, 1350);
}

function drawStatus(cx: Cx) {
  const th = cx.th;
  const { look } = cx.c;
  fill(cx, 0, 0, 1080, 1920, th.bg);
  const fr = coverArtStatus(cx);
  wordmark(cx, 72, 258, 44, th.ink, { maxW: 520 });
  if (fr !== 'print') rightLabel(cx, true);
  const hd = headline(cx, true);
  const price = priceLine(cx, true);
  const L = cx.hi;
  txt(cx, '', 72, L ? 1240 : 1252, { role: 'disp', size: hd.res.size, lines: hd.res.lines, col: th.ink, loud: !price, tag: 'name' });
  if (price) pricePill(cx, price.text, { x: 1008, y: 1270, h: 72, anchor: 'right', loud: true, size: price.res.size });
  else addPill(cx, cx.T.addPrice, 1008, 1270, 72, 'right');
  statusCta(cx, 1580);
  void look;
  paperGrain(cx, 1080, 1920);
}
function coverArtStatus(cx: Cx) {
  return coverArt(cx, true);
}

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
    hidden: true,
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
      for (let i = 0; i < 5; i++) {
        const cx = makeCx(a.ctx, c, a.text, a.photos[0], th, i);
        post(cx, 1350, () => drawFeed(cx, i));
      }
    },
  };
}

export const newinFeed = make(false);
export const newinStatus = make(true);
void [PX, SLIDE_W, SLIDE_H, STORY_H, alpha];
