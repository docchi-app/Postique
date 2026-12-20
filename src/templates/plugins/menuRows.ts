/*
 * menuRows (S2b): the Price list's printed menu: masthead, rule, label, dotted leaders and tabular ₹ prices; rows are the page's ITEMS (name | price | note;
 * an item with a name and no price is a section heading). The optional photo band takes the shop's frame and steps down (L → M → none) when the
 * rows would set under 30 px. Port of TPL.prices (design/business-templates @ 4f8ec81); the engine groups 8 rows a frame.
 */
import { fitText } from '../../creator/fit';
import { markFit } from '../../creator/marks';
import { drawSignature, signatureGap, signatureMark } from '../../creator/signature';
import { isDevanagari } from '../../engine/text';
import { autoFrameDoc } from '../../engine/doc/frames';
import { fontOf, leadOf, trackOf, type DocRole } from '../../engine/doc/typeopts';
import type { PageItem, Rt } from '../../engine/doc/draw';
import { addMark, fill, frame, ink2, onAcc, pill, txt } from '../creator/kitdraw';
import { dateCopy } from '../datecopy';
import { copyOf, formatWa } from './ticketStubCopy';
import { bandFor, bandH, mastPx, MIN_ROW_PX, priceText, rowMetrics, type BandSize } from './menuRowsGeo';
import { registerPlugin } from './index';

type Row = { name: string; price: string; sub: string };

/** A fitted single run: the size that fits `w` (never below `min`), and whether it still overflowed at the floor. */
function fit1(rt: Rt, s: string, w: number, size: number, min: number, role: DocRole, tag?: string) {
  const hi = isDevanagari(s);
  const font = (px: number) => fontOf(rt.opt.pair, role, px, hi);
  const r = fitText(rt.cx.ctx, s, { w, h: 400 }, { lines: 1, size, min, lh: leadOf(rt.opt.pair, role, hi), font, spacing: trackOf(rt.opt.pair, role, hi) || undefined });
  if (tag) markFit(r, tag, s);
  return { ...r, hi, font: font(r.size) };
}

/** The rows of a page, with the section headings (a name with no price). */
const rowsOf = (items: PageItem[]): Row[] => items.filter((i) => i.name.trim() || i.price.trim()).map((i) => ({ name: i.name.trim(), price: i.price.trim(), sub: i.note.trim() }));

/** The photo band's picture: the doc's one fixed photo (a price list has no item photos). */
const bandPhoto = (rt: Rt) => (rt.page as { fixed?: { photo?: PageItem['photo']; sharp: boolean }[] }).fixed?.[0];

/** The shop's signature mark, drawn and logged for the checker. */
const logo = (rt: Rt, x: number, y: number, size: number, col: string) => addMark(rt.cx, signatureMark(drawSignature(rt.cx.ctx, rt.kit, x, y, size, col)));

registerPlugin('menuRows', (rt, _box, args) => {
  const { cx, th, kit, hi } = rt;
  const { ctx } = cx;
  const story = rt.H > 1500;
  const rows = rowsOf(rt.page.items);
  const c = copyOf(kit);
  const g = { story, hi };
  const scale = rt.opt.scale;
  const heads = (rs: Row[]) => rs.filter((r) => !r.price).length;
  const subsOf = (rs: Row[]) => rs.filter((r) => r.sub && r.price).length;
  // one band size per post, the fullest frame decides: every frame but the last holds the per-frame maximum
  const fullRows = rt.page.count > 1 ? Number(args.perFrame ?? 8) : rows.length;
  const ph = bandPhoto(rt);
  const asked = (ph?.photo ? rt.look.size : 'S') as BandSize;
  const sz = rows.length ? bandFor(g, asked, { rows: fullRows, subs: subsOf(rows), heads: heads(rows) }, scale) : 'S';
  const m = rowMetrics(g, sz, rows.length, subsOf(rows), heads(rows), scale);
  const lh = hi ? 1.22 : 0.95;
  const ink = th.ink;
  let y = story ? 270 : 72;
  const bh = bandH(story, sz);
  if (sz !== 'S' && ph) {
    const af = autoFrameDoc(rt.doc, rt.look.frame, ph.sharp, kit);
    const R = af.frame === 'scallop' ? { x: 60, y: y - 12, w: 960, h: bh + 24 } : af.frame === 'print' ? { x: 72, y, w: 936, h: bh } : { x: 66, y: y - 6, w: 948, h: bh + 12 };
    frame({ ...cx, photo: ph.photo, sharp: ph.sharp }, af.frame, R, rt.look.size, { zoom: 1.05, rot: 0, seed: 8 });
    y += bh + (story ? 50 : 44);
  } else {
    if (kit.name.trim()) logo(rt, 540 - 28, y + 4, 56, th.acc);
    y += 84;
  }
  // masthead: the shop's name, one line; beside a band the signature mark goes before it
  const msz = mastPx(story, sz);
  const mk = Math.round(msz * 0.62);
  const lw = sz !== 'S' ? mk + signatureGap(mk) : 0;
  const nm = fit1(rt, kit.name, 936 - lw, Math.round(msz * scale), 44, 'display');
  const nameTop = y + (msz * lh - nm.size * lh) / 2;
  ctx.font = nm.font;
  const nw = ctx.measureText(nm.lines[0]).width;
  const left = 540 - (nw + lw) / 2;
  txt(cx, nm.lines[0], left + lw, nameTop, { role: 'disp', size: nm.size, font: nm.font, col: ink, lead: lh, tag: 'masthead', hi: nm.hi, track: trackOf(rt.opt.pair, 'display', nm.hi) });
  if (sz !== 'S' && kit.name.trim()) logo(rt, left, nameTop + (nm.size * lh - mk) / 2, mk, ink);
  y += msz * lh + 20;
  // the rule (the one loud thing) and the label: "Menu · December" unless the person typed one
  fill(cx, 540 - 120, y, 240, 4, th.acc);
  addMark(cx, { kind: 'opaque', x: 540 - 120, y, w: 240, h: 4, loud: true, tag: 'rule' });
  y += 24;
  const month = hi ? dateCopy().monthHi : dateCopy().monthName.charAt(0) + dateCopy().monthName.slice(1).toLowerCase();
  const typed = (rt.page.shared.label ?? '').trim();
  const lab = fit1(rt, (typed || `${c.list} · ${month}`).toUpperCase(), 936, hi ? 30 : 26, 26, 'label');
  txt(cx, lab.lines[0], 540, y, { role: 'lab', size: lab.size, font: lab.font, col: ink2(th), align: 'center', track: hi ? 0 : 0.12, tag: 'label', hi: lab.hi });
  y += 64;
  if (!rows.length && rt.c.preview) {
    // day 1: no rows yet: the prompt where the rows go (preview only; a saved post never shows it, X2)
    const g2 = fit1(rt, c.addPrices, 840, 150, 80, 'display');
    ctx.save();
    ctx.globalAlpha = 0.5;
    txt(cx, g2.lines[0], 540, y + 120, { role: 'disp', size: g2.size, font: g2.font, col: th.acc, align: 'center', tag: 'add-prices', hi: g2.hi, decor: true });
    ctx.restore();
  }
  // rows
  const fs = Math.max(m.fs, 0);
  const sub = Math.max(26, Math.round(fs * 0.72));
  const sym = Math.max(26, Math.round(fs * 0.8));
  const dots = th.dark ? 'rgba(246,241,233,.35)' : 'rgba(27,23,20,.28)';
  const bodyLh = hi ? 1.45 : 1.3;
  rows.forEach((r) => {
    if (!r.price) {
      fill(cx, 96, y + m.headH - 44 + ((hi ? 30 : 26) * 1.2) / 2 - 1.5, 32, 3, th.acc);
      txt(cx, r.name, 96 + 48, y + m.headH - 44, { role: 'lab', size: hi ? 30 : 26, col: ink, track: hi ? 0 : 0.12, upper: true, tag: 'heading', font: fontOf(rt.opt.pair, 'label', hi ? 30 : 26, isDevanagari(r.name)) });
      y += m.headH;
      return;
    }
    const pt = priceText(r.price);
    ctx.font = fontOf(rt.opt.pair, 'num', fs, false);
    const wVal = ctx.measureText(pt.v).width;
    ctx.font = fontOf(rt.opt.pair, 'num', sym, false);
    const wSym = pt.sym ? ctx.measureText('₹').width + 4 : 0;
    const wPrice = wVal + wSym;
    const room = 888 - wPrice - 28 - 36; // name | ≥36 px of leader | price
    const nf = fit1(rt, r.name, room, fs, MIN_ROW_PX, 'body', 'row');
    let label = nf.lines[0];
    if (nf.state === 'long') {
      ctx.font = nf.font;
      while (label.length > 1 && ctx.measureText(label + '…').width > room) label = label.slice(0, -1).trimEnd();
      label += '…';
    }
    const rowH = m.pitch * (r.sub ? 1.5 : 1);
    const rowTop = y + (rowH - (nf.size * bodyLh + (r.sub ? sub * bodyLh - 2 : 0))) / 2;
    const e = txt(cx, label, 96, rowTop, { role: 'body', size: nf.size, font: nf.font, col: ink, lead: bodyLh, tag: 'row', hi: nf.hi });
    const base = e.y1 - (e.y1 - e.y0) * 0.18;
    const px = 984 - wPrice;
    if (pt.sym) txt(cx, '₹', px, rowTop, { role: 'num', size: sym, font: fontOf(rt.opt.pair, 'num', sym, false), col: ink, lead: bodyLh, tag: 'price', hi: false });
    txt(cx, pt.v, px + wSym, rowTop, { role: 'num', size: fs, font: fontOf(rt.opt.pair, 'num', fs, false), col: ink, lead: bodyLh, tag: 'price', hi: false });
    ctx.fillStyle = dots;
    ctx.beginPath();
    for (let x = e.x1 + 20; x < px - 14; x += 12) {
      ctx.moveTo(x + 1.6, base - fs * 0.25);
      ctx.arc(x, base - fs * 0.25, 1.6, 0, Math.PI * 2);
    }
    ctx.fill();
    if (r.sub) {
      const sf = fit1(rt, r.sub, 888, sub, 26, 'body');
      txt(cx, sf.lines[0], 96, rowTop + nf.size * bodyLh - 2, { role: 'body', size: sf.size, font: sf.font, col: ink2(th), lead: bodyLh, tag: 'note', hi: sf.hi });
    }
    y += rowH;
  });
  // the foot: city + WhatsApp (4:5) / city + the call to action + the frame count (Status)
  const wa = formatWa(kit.wa?.number);
  const city = (kit.city ?? '').trim();
  if (!story) {
    const note = [city, wa ? `${c.waWord}  ${wa}` : ''].filter(Boolean).join('  ·  ');
    if (note) txt(cx, note, 540, 1238, { role: 'body', size: hi ? 30 : 28, col: ink2(th), align: 'center', tag: 'note', hi });
    return;
  }
  if (city) txt(cx, city, 540, 1470, { role: 'body', size: hi ? 32 : 30, col: ink2(th), align: 'center', tag: 'note', hi });
  if (wa) pill(cx, [{ s: c.waWord + '\u00A0\u00A0', font: fontOf(rt.opt.pair, 'num', 34, false), gap: 0 }, { s: wa, font: fontOf(rt.opt.pair, 'num', 34, false), gap: 0 }], { x: 540, y: 1560, h: 76, bg: th.acc, col: onAcc(th), anchor: 'center', tag: 'cta' });
  if (rt.page.count > 1) txt(cx, `${rt.page.index + 1}/${rt.page.count}`, 1008, 1582, { role: 'num', size: 30, col: ink2(th), align: 'right', tag: 'count', hi: false });
});
