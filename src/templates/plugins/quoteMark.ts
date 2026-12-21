/*
 * Plugin `quoteMark` (factory F2, Customer love): the 240 px accent quote mark “ that sits by the head. args: { size?: px (default 240) }.
 * A decoration (no words): drawn in the display face, never marked as text. In motion it is a moving part (`pop`), named on its layer.
 */
import type { Rt } from '../../engine/doc/draw';
import type { PBox } from '../../engine/doc/types';
import { fontOf } from '../../engine/doc/typeopts';
import { registerPlugin } from './index';

function quoteMark(rt: Rt, box: PBox, a: Record<string, string | number | boolean>) {
  const { ctx } = rt.cx;
  const size = typeof a.size === 'number' ? a.size : 240;
  ctx.font = fontOf(rt.opt.pair, 'display', size, false);
  ctx.fillStyle = rt.th.acc;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('\u201C', box.x, box.y + size * 0.8);
}
registerPlugin('quoteMark', quoteMark);
