/*
 * Plugin `orderSteps` (S2a, New in): the "How to order" page. Title (typed `ot` or the true neutral line), up to 3 numbered steps with the line under each,
 * and the shop's signature mark. With no step typed, one row falls back to the kit's own WhatsApp number (nothing invented, X2).
 * Ported from templates/creator/newin.ts slide4 (D-A4 `templates2.js`); the small product thumbnail goes with the carousel's own item pages.
 */
import { drawSignature, signatureMark } from '../../creator/signature';
import type { Rt } from '../../engine/doc/draw';
import type { PBox } from '../../engine/doc/types';
import { oneSpaced } from '../../engine/lines';
import { fitSpec, fitWord } from '../creator/fitspecs';
import { addMark, fill, frame, ink2, rule, txt } from '../creator/kitdraw';
import { fitText } from '../../creator/fit';
import { fontOf, leadOf } from '../../engine/doc/typeopts';
import { isHi } from '../creator/paint';
import { registerPlugin } from './index';

type Row = { t: string; s: string };
const val = (rt: Rt, k: string) => (rt.show[k] === false ? '' : (rt.page.shared[k] ?? '').trim());

function rows(rt: Rt): Row[] {
  const r: Row[] = ['o1', 'o2', 'o3'].map((k) => ({ t: val(rt, k), s: val(rt, k + 's') })).filter((x) => x.t || x.s);
  const wa = rt.kit.wa?.number?.trim();
  if (!r.length && wa) r.push({ t: rt.kit.lang === 'hinglish' ? rt.cx.T.whatsappHg : rt.cx.T.whatsapp, s: wa });
  return r;
}

function orderSteps(rt: Rt, _box: PBox) {
  const { cx, th, look } = rt;
  const R = rows(rt);
  const title = val(rt, 'ot') || (rt.kit.lang === 'hinglish' ? cx.T.howToOrderHg : cx.T.howToOrder);
  const fit = (key: string, text: string) => fitWord(cx.ctx, text, fitSpec('cr-newin', key, { fmt: 'feed45', look, hi: rt.hi, text })!);
  const tf = fit('ot', title);
  txt(cx, '', 72, rt.hi ? 96 : 110, { role: 'disp', size: tf.res.size, lines: tf.res.lines, col: th.ink, loud: !R.length, tag: 'order title' });
  R.forEach((r, i) => {
    const y = 330 + i * 232;
    fill(cx, 72, y, 936, 2, rule(th));
    txt(cx, String(i + 1), 72, y + 30, { role: 'disp', size: 120, col: i === 0 ? th.acc : th.ink, lead: 1, loud: i === 0, tag: 'step number' });
    const f = fit('o' + (i + 1), r.t);
    // typed on two lines, the step starts higher and its small line moves down under it
    const two = r.t.includes('\n');
    txt(cx, '', 220, y + (two ? 24 : 44), { role: 'body', size: f.res.size, lines: f.res.lines, col: th.ink, weight: 600, hi: isHi(r.t), tag: 'step' });
    if (r.s) {
      const g = fit('o' + (i + 1) + 's', r.s);
      txt(cx, '', 220, y + Math.max(rt.hi ? 116 : 108, two ? 24 + f.res.h + 8 : 0), { role: 'body', size: g.res.size, lines: g.res.lines, col: ink2(th), hi: isHi(r.s), tag: 'step line' });
    }
  });
  if (R.length) fill(cx, 72, 330 + R.length * 232, 936, 2, rule(th));
  // the recap row (bottom left): the post's first item, thumbnail + name + price (with 2+ items: "+n more"), as D-A4's How to order page
  const rc = rt.page.recap;
  if (rc && (rc.first.name.trim() || rc.first.photo)) {
    // D-A4's size: a ~185 px thumbnail in the item frame (square for the round frames), name at ~50 px
    const sq = look.frame === 'scallopc' || look.frame === 'circle' || look.frame === 'roundel' || look.frame === 'cameo';
    const tw = 184;
    const th2 = sq ? 184 : 224;
    const y0 = 1288 - th2;
    if (rc.first.photo) frame({ ...cx, photo: rc.first.photo, sharp: rc.first.sharp }, look.frame, { x: 72, y: y0, w: tw, h: th2 }, 'S', { zoom: 1.05, rot: 0, seed: 3 });
    // a one-line summary of the item: its typed break counts as a space
    let nm = oneSpaced(rc.first.name);
    const hi = isHi(nm);
    const font = (px: number) => fontOf(rt.opt.pair, 'display', px, hi);
    const fitNm = (t: string) => fitText(cx.ctx, t, { w: 520, h: 90 }, { lines: 1, size: 52, min: 34, lh: leadOf(rt.opt.pair, 'display', hi), font });
    let f = fitNm(nm);
    // a recap name too long for one line at its floor keeps its longest run of whole words (never wraps into the price under it)
    for (let w = nm.split(/\s+/); f.state === 'long' && w.length > 1; ) (w = w.slice(0, -1)), (nm = w.join(' ')), (f = fitNm(nm));
    const sub = [rc.first.price.trim(), rc.n > 1 ? (rt.kit.lang === 'hi' ? `+${rc.n - 1} और` : `+${rc.n - 1} more`) : ''].filter(Boolean).join('  ·  ');
    const lead = Math.max(1.1, leadOf(rt.opt.pair, 'display', hi));
    const nh = f.size * lead;
    const top = y0 + (th2 - nh - 22 - 30 * 1.2) / 2;
    if (nm) txt(cx, '', 72 + tw + 32, top, { role: 'disp', size: f.size, lines: f.lines, font: font(f.size), lead, col: th.ink, hi, tag: 'recap name' });
    if (sub) txt(cx, sub, 72 + tw + 32, top + nh + 22, { role: 'num', size: 30, col: ink2(th), tag: 'recap price', hi: false });
  }
  // the shop's signature mark signs the page off (bottom right)
  if (rt.kit.name.trim()) addMark(cx, signatureMark(drawSignature(cx.ctx, rt.kit, 920, 1186, 88, th.ink)));
}

registerPlugin('orderSteps', orderSteps);
