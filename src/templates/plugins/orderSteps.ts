/*
 * Plugin `orderSteps` (S2a, New in): the "How to order" page. Title (typed `ot` or the true neutral line), up to 3 numbered steps with the line under each,
 * and the shop's signature mark. With no step typed, one row falls back to the kit's own WhatsApp number (nothing invented, X2).
 * Ported from templates/creator/newin.ts slide4 (D-A4 `templates2.js`); the small product thumbnail goes with the carousel's own item pages.
 */
import { drawSignature, signatureMark } from '../../creator/signature';
import type { Rt } from '../../engine/doc/draw';
import type { PBox } from '../../engine/doc/types';
import { fitSpec, fitWord } from '../creator/fitspecs';
import { addMark, fill, ink2, rule, txt } from '../creator/kitdraw';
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
    txt(cx, '', 220, y + 44, { role: 'body', size: f.res.size, lines: f.res.lines, col: th.ink, weight: 600, hi: isHi(r.t), tag: 'step' });
    if (r.s) {
      const g = fit('o' + (i + 1) + 's', r.s);
      txt(cx, '', 220, y + (rt.hi ? 116 : 108), { role: 'body', size: g.res.size, lines: g.res.lines, col: ink2(th), hi: isHi(r.s), tag: 'step line' });
    }
  });
  if (R.length) fill(cx, 72, 330 + R.length * 232, 936, 2, rule(th));
  // the shop's signature mark signs the page off (bottom right)
  if (rt.kit.name.trim()) addMark(cx, signatureMark(drawSignature(cx.ctx, rt.kit, 920, 1186, 88, th.ink)));
}

registerPlugin('orderSteps', orderSteps);
