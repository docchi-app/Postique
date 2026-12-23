/*
 * Plugin `benefitPills` (factory F4, Product Reel): the shared benefit words w1..w3 as one row of outlined pills ("Eggless", "Fresh daily").
 * Empty words draw nothing; a pill that would run past the box's right edge is left off (an optional line never overflows). args: { h?: pill height, default 56 }
 */
import type { Rt } from '../../engine/doc/draw';
import { drawWord, wordOf } from '../../engine/doc/draw';
import type { PBox } from '../../engine/doc/types';
import { fontOf } from '../../engine/doc/typeopts';
import { isDevanagari } from '../../engine/text';
import { oneSpaced } from '../../engine/lines';
import { pill } from '../creator/kitdraw';
import { registerPlugin } from './index';

registerPlugin('benefitPills', (rt: Rt, box: PBox, a: Record<string, string | number | boolean>) => {
  const h = typeof a.h === 'number' ? a.h : 56;
  let x = box.x;
  for (const k of ['w1', 'w2', 'w3']) {
    const v = wordOf(rt, k);
    if (!v) continue;
    const s = rt.opt.upper && !isDevanagari(v) ? v.toUpperCase() : v;
    const font = fontOf(rt.opt.pair, 'label', 28, isDevanagari(v));
    rt.cx.ctx.font = font;
    const w = Math.round(rt.cx.ctx.measureText(s).width + h);
    if (x + w > box.x + box.w) break;
    pill(rt.cx, [{ s, font, gap: 0 }], { x, y: box.y, h, bg: 'transparent', border: rt.th.ink, col: rt.th.ink, tag: 'benefit' });
    x += w + 16;
  }
});

/*
 * Plugin `beatWord` (fix-reel, §9.2): the benefit words w1..w3, ONE at a time, big (Title 72, Hindi 66), a new one on every change of the beat plan
 * (segment n shows the n-th filled word, round). The end card and the still show them all on one line ("Eggless · Fresh daily"). args: { paper?: true } = paper ink for a photo.
 */
registerPlugin('beatWord', (rt: Rt, box: PBox, a: Record<string, string | number | boolean>) => {
  const words = ['w1', 'w2', 'w3'].map((k) => wordOf(rt, k)).filter(Boolean);
  if (!words.length) return;
  const b = rt.beat;
  const one = b && !b.outro && words.length > 0;
  const col = a.paper === true ? '#FBF6EE' : rt.th.ink;
  const put = (v: string) => {
    const hi = isDevanagari(v);
    return drawWord(rt, v, { role: 'display', box, max: hi ? 66 : 72, min: one ? 40 : 28, lines: 1, col, pill: a.pill === true, tag: 'benefit word', dropLong: true });
  };
  if (one) return void put(words[b.seg % words.length]);
  // all on one line; beside a wide price there may only be room for the first ones
  for (let n = words.length; n && !put(words.slice(0, n).map(oneSpaced).join('  ·  ')); n--);
});
