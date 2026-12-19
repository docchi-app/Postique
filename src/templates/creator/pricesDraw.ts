/**
 * Creator Price list: the canvas drawing, export px at 1080 wide. Port of TPL.prices (design/business-templates @ 4f8ec81, `_renderer/templates2.js`):
 * a printed menu, masthead + rule + label, dotted leaders and tabular ₹ prices; the photo band takes the shop's frame and steps down by itself
 * (L → M → none) when the rows would set under 30 px. 8 rows a frame; a longer list goes on to more frames (see pricesLayout.ts).
 */
import type { FrameId, Kit } from '../../creator/contract';
import { signatureGap } from '../../creator/signature';
import { LH, addPill, ghostLines, line, lineTop, measure, pill, resetPen, setPen, type Pen } from './b2draw';
import { drawLogo, fit, frame, markRect, markText, type Photo } from './b2glue';
import { fitSpecText, pricesMaker } from './fitspecs-b2';
import type { ThemeX } from './b2theme';
import { bandFor, bandH, framesFor, mastPx, MIN_ROW_PX, rowMetrics, type BandSize, type PriceFrame, type PriceSection, type PricesFmt } from './pricesLayout';

export type PricesCopy = {
  name: string;
  /** "Menu · December". */
  label: string;
  /** The shop's city (the note line), "" when not given. */
  city: string;
  /** "98765 43210", "" until given. */
  wa: string;
  waWord: string;
  addOrders: string;
  addPrices: string;
  /** The list: rows, in sections (a heading item of the kit's list starts one; no heading = one section with no heading row). */
  sections: PriceSection[];
};

export type PricesArgs = {
  /** The shop (its signature mark: above the masthead on a text-only frame, before the name beside a photo band). */
  kit: Pick<Kit, 'signature'>;
  fmt: PricesFmt;
  /** Which frame of the list to draw (0-based). */
  page: number;
  size: BandSize;
  frame: FrameId;
  theme: ThemeX;
  hi: boolean;
  copy: PricesCopy;
  photo: Photo;
  /** The list's frames and the band size every frame uses (worked out once per draw by the template, not per slide). */
  frames: PriceFrame[];
  band: BandSize;
  /** The editor canvas, the Preview sheet and Home thumbs: add pills show; an export never has them. */
  preview: boolean;
};

/** ₹ amounts the way a menu sets them: digits get Indian grouping, anything else (450 / box) is kept as typed. */
const INR = new Intl.NumberFormat('en-IN');
export function priceText(raw: string): { sym: boolean; v: string } {
  const s = raw.replace(/^\s*(₹|rs\.?|inr)\s*/i, '').trim();
  if (/^\d+$/.test(s)) return { sym: true, v: INR.format(Number(s)) };
  if (/^[\d,]+$/.test(s)) return { sym: true, v: s };
  return { sym: /^\d/.test(s), v: s };
}

export const framesOf = (sections: PriceSection[], fmt: PricesFmt, hi: boolean): PriceFrame[] => framesFor(sections, { fmt, hi });

/** The band size every frame of this list uses (the fullest frame decides). */
export const bandOf = (fmt: PricesFmt, hi: boolean, asked: BandSize, sections: PriceSection[]): BandSize => bandFor({ fmt, hi }, asked, framesOf(sections, fmt, hi));

export function drawPrices(ctx: CanvasRenderingContext2D, a: PricesArgs) {
  const { fmt, theme: th, hi, copy: c } = a;
  const story = fmt === 'status916';
  const W = 1080;
  const H = story ? 1920 : 1350;
  const frames = a.frames;
  const page = Math.max(0, Math.min(frames.length - 1, a.page));
  const fr = frames[page];
  const sz = a.copy.sections.length ? a.band : 'S'; // no list yet: no photo band, the card is the prompt
  const nRows = fr.rows;
  const heads = fr.sections.filter((x) => x.head).length;
  const subs = fr.sections.reduce((n, x) => n + x.rows.filter((r) => r.sub).length, 0);
  const m = rowMetrics({ fmt, hi }, sz, nRows, subs, heads);
  const lh = hi ? 1.22 : 0.95;

  ctx.fillStyle = th.bg;
  ctx.fillRect(0, 0, W, H);

  let y = story ? 270 : 72;
  const bh = bandH(fmt, sz);
  if (sz !== 'S') {
    const R = a.frame === 'scallop' ? { x: 60, y: y - 12, w: 960, h: bh + 24 } : a.frame === 'print' ? { x: 72, y, w: 936, h: bh } : { x: 66, y: y - 6, w: 948, h: bh + 12 };
    frame(ctx, a.frame, R, a.photo, sz, th, { zoom: 1.05, rot: 0, seed: 8 });
    y += bh + (story ? 50 : 44);
  } else {
    // text-only: the shop's signature mark where the photo would be, in the accent (the mockup's masthead logo)
    if (c.name.trim()) drawLogo(ctx, a.kit, W / 2 - 28, y + 4, 56, th.acc);
    y += 84;
  }
  // masthead: the shop's name, one line, steps down for a long name
  const msz = mastPx(fmt, sz);
  // beside a photo band the mark goes before the name (above it there is no room); on a text-only frame it already sits above
  const beside = sz !== 'S';
  const mk = Math.round(msz * 0.62);
  const lw = beside ? mk + signatureGap(mk) : 0;
  const nm = fit(ctx, c.name, W - 144 - lw, { lines: 1, size: msz, min: 44, role: 'disp', hi });
  const npen: Pen = { role: 'disp', size: nm.size, hi, color: th.ink, spacing: hi ? 0 : -0.01 };
  const nameTop = y + (msz * lh - nm.size * lh) / 2;
  const left = W / 2 - (measure(ctx, nm.lines[0], npen) + lw) / 2;
  markText(line(ctx, nm.lines[0], left + lw, nameTop, npen, 'left'), { tag: 'masthead' });
  if (beside && c.name.trim()) drawLogo(ctx, a.kit, left, nameTop + (nm.size * lh - mk) / 2, mk, th.ink);
  y += msz * lh + 20;
  // the rule (the one loud thing) and the label
  ctx.fillStyle = th.acc;
  ctx.fillRect(W / 2 - 120, y, 240, 4);
  markRect({ x: W / 2 - 120, y, w: 240, h: 4 }, 'opaque', 'rule', true);
  y += 24;
  const lab = fitSpecText(ctx, c.label, pricesMaker('label', { fmt, look: { style: 'elegant', size: a.size, frame: a.frame, swatch: 'tint' }, hi, text: '' })!).text;
  markText(line(ctx, lab, W / 2, y, { role: 'lab', size: hi ? 30 : 26, hi, color: th.ink2, spacing: 0.12, upper: true }, 'center'), { tag: 'label' });
  y += 64;

  if (nRows === 0 && a.preview) {
    // day 1: no list yet: "Add your prices" big in the display face where the rows go (a clean prompt card; Home hides the Prices chip until a list exists)
    const area = (story ? 1440 : 1222) - y;
    const g = fit(ctx, c.addPrices, W - 240, { lines: 2, size: 150, min: 80, role: 'disp', hi });
    ghostLines(ctx, g.lines, g.size, W / 2, y, area, hi, th.acc).forEach((k) => markText(k, { tag: 'add-prices' }));
  }

  // rows
  const fs = Math.max(m.fs, 0);
  const dotCol = th.dark ? 'rgba(246,241,233,.35)' : 'rgba(27,23,20,.28)';
  fr.sections.forEach((sec) => {
    if (sec.head) {
      // a heading row: a short accent rule and the section's name (a kit item with no price)
      ctx.fillStyle = th.acc;
      ctx.fillRect(96, y + m.headH - 44 + ((hi ? 30 : 26) * LH('lab', hi)) / 2 - 1.5, 32, 3);
      markText(line(ctx, sec.head, 96 + 48, y + m.headH - 44, { role: 'lab', size: hi ? 30 : 26, hi, color: th.ink, spacing: 0.12, upper: true }, 'left'), { tag: 'heading' });
      y += m.headH;
    }
    sec.rows.forEach((r) => {
      const pt = priceText(r.price);
      const symPx = Math.max(26, Math.round(fs * 0.8));
      const pen: Pen = { role: 'num', size: fs, hi: false, color: th.ink };
      const symPen: Pen = { role: 'num', size: symPx, hi: false, color: th.ink };
      const wVal = measure(ctx, pt.v, pen);
      const wSym = pt.sym ? measure(ctx, '₹', symPen) + 4 : 0;
      const wPrice = wVal + wSym;
      const room = 888 - wPrice - 28 - 36; // name | ≥36 px of leader | price
      const nmFit = fit(ctx, r.name, room, { lines: 1, size: fs, min: MIN_ROW_PX, role: 'body', hi });
      let label = nmFit.lines[0];
      if (nmFit.state === 'long') {
        setPen(ctx, { role: 'body', size: nmFit.size, hi, color: th.ink });
        while (label.length > 1 && ctx.measureText(label + '…').width > room) label = label.slice(0, -1).trimEnd();
        label += '…';
        resetPen(ctx);
      }
      const namePen: Pen = { role: 'body', size: nmFit.size, hi, color: th.ink };
      // a row with a note is 1.5 pitches tall: the name and the note are centred together (the mockup's flex column)
      const bodyLh = hi ? 1.45 : 1.3;
      const subPx = Math.max(26, Math.round(fs * 0.72));
      const rowH = m.pitch * (r.sub ? 1.5 : 1);
      const rowTop = y + (rowH - (nmFit.size * bodyLh + (r.sub ? subPx * bodyLh - 2 : 0))) / 2;
      const ink = line(ctx, label, 96, rowTop, namePen, 'left');
      markText(ink, { tag: 'row' });
      // price, right-aligned at x 984, on the name's baseline
      const px = 984 - wPrice;
      setPen(ctx, namePen);
      const nameBase = lineTop(ctx, rowTop, nmFit.size, hi ? 1.45 : 1.3);
      resetPen(ctx);
      if (pt.sym) {
        setPen(ctx, symPen);
        ctx.fillText('₹', px, nameBase);
        resetPen(ctx);
      }
      setPen(ctx, pen);
      ctx.fillText(pt.v, px + wSym, nameBase);
      const pm = ctx.measureText(pt.v);
      resetPen(ctx);
      markText({ x: px, y: nameBase - pm.actualBoundingBoxAscent, w: wPrice, h: pm.actualBoundingBoxAscent + pm.actualBoundingBoxDescent, s: (pt.sym ? '₹' : '') + pt.v, px: Math.min(fs, symPx) }, { tag: 'price' });
      // dotted leader between them
      ctx.fillStyle = dotCol;
      const x0 = 96 + ink.w + 14 + 6;
      const x1 = px - 14;
      ctx.beginPath();
      for (let x = x0; x < x1; x += 12) {
        ctx.moveTo(x + 1.6, nameBase - fs * 0.25);
        ctx.arc(x, nameBase - fs * 0.25, 1.6, 0, Math.PI * 2);
      }
      ctx.fill();
      if (r.sub) {
        const f = fit(ctx, r.sub, 888, { lines: 1, size: subPx, min: 26, role: 'body', hi });
        markText(line(ctx, f.lines[0], 96, rowTop + nmFit.size * bodyLh - 2, { role: 'body', size: f.size, hi, color: th.ink2 }, 'left'), { tag: 'note' });
      }
      y += rowH;
    });
  });

  // the foot: city + WhatsApp (4:5) / note + the call to action (Status)
  const wa = c.wa ? `${c.waWord}  ${c.wa}` : '';
  if (!story) {
    const note = [c.city, wa].filter(Boolean).join('  ·  ');
    if (note) markText(line(ctx, note, W / 2, 1278 - 40, { role: 'body', size: hi ? 30 : 28, hi, color: th.ink2 }, 'center'), { tag: 'note' });
    else if (a.preview) addOrders(ctx, a, 1278 - 56, 64, 28);
  } else {
    if (c.city) markText(line(ctx, c.city, W / 2, 1470, { role: 'body', size: hi ? 32 : 30, hi, color: th.ink2 }, 'center'), { tag: 'note' });
    if (c.wa) {
      const res = pill(ctx, W / 2, 1560, 76, th.acc, [
        { s: c.waWord + '\u00A0\u00A0', pen: { role: 'num', size: 34, hi: false, color: th.onAcc, weight: 600 } },
        { s: c.wa, pen: { role: 'num', size: 34, hi: false, color: th.onAcc, weight: 600 } },
      ], { anchor: 'center' });
      markRect(res.box, 'opaque', 'cta');
      res.ink.forEach((k) => markText(k, { pill: true, tag: 'cta' }));
    } else if (a.preview) addOrders(ctx, a, 1560, 76, 34);
    if (frames.length > 1) markText(line(ctx, `${page + 1}/${frames.length}`, 1008, 1582, { role: 'num', size: 30, hi: false, color: th.ink2 }, 'right'), { tag: 'count' });
  }
}

/** "Taking orders?" as a dashed add pill (the number is not given yet). */
function addOrders(ctx: CanvasRenderingContext2D, a: PricesArgs, y: number, h: number, size: number) {
  const pen: Pen = { role: 'body', size, hi: a.hi, color: a.theme.acc, weight: 600 };
  markText(addPill(ctx, 540, y, h, a.copy.addOrders, pen, h, a.hi ? 1.45 : 1.3), { tag: 'add-orders' });
}
