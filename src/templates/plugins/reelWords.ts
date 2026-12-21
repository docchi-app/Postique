/*
 * Plugin `benefitPills` (factory F4, Product Reel): the shared benefit words w1..w3 as one row of outlined pills ("Eggless", "Fresh daily").
 * Empty words draw nothing; a pill that would run past the box's right edge is left off (an optional line never overflows). args: { h?: pill height, default 56 }
 */
import type { Rt } from '../../engine/doc/draw';
import { wordOf } from '../../engine/doc/draw';
import type { PBox } from '../../engine/doc/types';
import { fontOf } from '../../engine/doc/typeopts';
import { isDevanagari } from '../../engine/text';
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
