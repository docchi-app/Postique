import type { Img } from './types';

/*
 * Empty photo spots in the editor preview: a soft grey box with a "+" in a white circle. They are
 * only ever drawn while the preview asks for them (`RenderInput.placeholders`); a saved file never
 * has one. Every photo goes through `cover()`, so every template gets this without knowing about it.
 */

const spots: Img[] = [];

/** A stand-in picture for slot `i`. One object per slot, so a tap can tell the slots apart. */
export function placeholderImg(i: number): Img {
  while (spots.length <= i) {
    // A 2×2 grey canvas, so anything that reads pixels from the picture still works.
    const c = document.createElement('canvas');
    c.width = c.height = 2;
    const g = c.getContext('2d');
    if (g) {
      g.fillStyle = '#CFCFD4';
      g.fillRect(0, 0, 2, 2);
    }
    spots.push({ el: c, w: 2, h: 2, ph: true });
  }
  return spots[i];
}

/** How many device pixels make one CSS pixel on the canvas being drawn. Set by the preview before each frame. */
let pxPerCss = 1;
export function setPlaceholderDpr(v: number) {
  pxPerCss = v > 0 ? v : 1;
}

/** The grey box and its "+", in the current transform. The caller has already clipped to the cell. */
export function drawPlaceholder(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const m = ctx.getTransform();
  const scale = Math.hypot(m.a, m.b) || 1;
  ctx.fillStyle = '#D3D3D8';
  ctx.fillRect(x, y, w, h);
  // A very light edge, so the box reads on paper and on photos.
  const px = 1 / scale;
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(x, y, w, px * 1.5);
  // The circle is about 48 CSS pixels wide on any screen, so it is an easy target.
  const r = Math.max(4, Math.min((24 * pxPerCss) / scale, Math.min(w, h) * 0.34));
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.28)';
  ctx.shadowBlur = 8 * pxPerCss;
  ctx.shadowOffsetY = 2 * pxPerCss;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#2B2B31';
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(px * 1.6, r * 0.12);
  const a = r * 0.4;
  ctx.beginPath();
  ctx.moveTo(cx - a, cy);
  ctx.lineTo(cx + a, cy);
  ctx.moveTo(cx, cy - a);
  ctx.lineTo(cx, cy + a);
  ctx.stroke();
}
