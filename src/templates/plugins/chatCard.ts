/*
 * Plugin `chatCard` (factory F2, Customer love): a Paper card (r24, soft shadow) holding one chat screenshot, cropped and tilted.
 * args: { item?: 0.. (the page item whose photo it shows), top?: 0..0.3 (default 0.12), bottom?: 0..0.3 (default 0.08), tilt?: −4..4 degrees }
 * Privacy (D-004, D-093): the crop always runs first (header and input bar are cut on the device), and `show.hideName` adds a mosaic over the first bubble row.
 * No times or read ticks are drawn. The photo is the person's own pixels: the checker's text rules only read marked text, so it never reads the screenshot.
 */
import type { Rt } from '../../engine/doc/draw';
import type { PBox } from '../../engine/doc/types';
import { fxImg } from '../../engine/doc/photofx';
import { PAPER } from '../creator/paint';
import { registerPlugin } from './index';

const R = 24;
const PAD = 16;
const num = (v: unknown, d: number) => (typeof v === 'number' && isFinite(v) ? v : d);

function chatCard(rt: Rt, box: PBox, a: Record<string, string | number | boolean>) {
  const { ctx } = rt.cx;
  const it = rt.page.items[num(a.item, 0)];
  const top = Math.min(0.3, Math.max(0, num(a.top, 0.12)));
  const bottom = Math.min(0.3, Math.max(0, num(a.bottom, 0.08)));
  const tilt = Math.max(-4, Math.min(4, num(a.tilt, 0)));
  const cx0 = box.x + box.w / 2;
  const cy0 = box.y + box.h / 2;
  ctx.translate(cx0, cy0);
  ctx.rotate((tilt * Math.PI) / 180);
  ctx.translate(-cx0, -cy0);
  ctx.save();
  ctx.shadowColor = 'rgba(27,23,20,.28)';
  ctx.shadowBlur = 36;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = PAPER;
  ctx.beginPath();
  ctx.roundRect(box.x, box.y, box.w, box.h, R);
  ctx.fill();
  ctx.restore();
  const img = fxImg(it?.photo, { top, bottom }, rt.show.hideName === true);
  const inner = { x: box.x + PAD, y: box.y + PAD, w: box.w - 2 * PAD, h: box.h - 2 * PAD };
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(inner.x, inner.y, inner.w, inner.h, R - 8);
  ctx.clip();
  if (img && !img.ph) {
    // cover from the TOP of the cropped picture: the start of the review is what shows (no focus: a screenshot has no face)
    const s = Math.max(inner.w / img.w, inner.h / img.h);
    const sw = inner.w / s;
    const sh = inner.h / s;
    ctx.drawImage(img.el, (img.w - sw) / 2, 0, sw, sh, inner.x, inner.y, inner.w, inner.h);
  } else {
    ctx.fillStyle = '#E8E3DA';
    ctx.fillRect(inner.x, inner.y, inner.w, inner.h);
  }
  ctx.restore();
}
registerPlugin('chatCard', chatCard);

/** `chatFade` (SHOULD 1): after a screenshot card, a soft fade of the mat colour over its top and bottom 40 px, so a bubble the privacy crop cut never touches the card edge. */
registerPlugin('chatFade', (rt: Rt, box: PBox, a: Record<string, string | number | boolean>) => {
  const { ctx } = rt.cx;
  const tilt = Math.max(-4, Math.min(4, num(a.tilt, 0)));
  const cx0 = box.x + box.w / 2;
  const cy0 = box.y + box.h / 2;
  ctx.translate(cx0, cy0);
  ctx.rotate((tilt * Math.PI) / 180);
  ctx.translate(-cx0, -cy0);
  const F = 40;
  const m = rt.th.mat;
  const clear = 'rgba(255,255,255,0)';
  const g1 = ctx.createLinearGradient(0, box.y, 0, box.y + F);
  g1.addColorStop(0, m);
  g1.addColorStop(1, clear);
  const g2 = ctx.createLinearGradient(0, box.y + box.h - F, 0, box.y + box.h);
  g2.addColorStop(0, clear);
  g2.addColorStop(1, m);
  ctx.fillStyle = g1;
  ctx.fillRect(box.x, box.y, box.w, F);
  ctx.fillStyle = g2;
  ctx.fillRect(box.x, box.y + box.h - F, box.w, F);
});
