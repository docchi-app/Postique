import type { Img } from './types';

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const easeOut = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
export const easeBack = (x: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const v = clamp(x);
  return 1 + c3 * Math.pow(v - 1, 3) + c1 * Math.pow(v - 1, 2);
};
/** Eased progress of an animation that starts at `start` seconds and lasts `dur`. */
export const prog = (t: number, start: number, dur: number, ease = easeOut) => ease((t - start) / dur);

export function rrect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number | [number, number, number, number],
) {
  const [tl, tr, br, bl] = typeof r === 'number' ? [r, r, r, r] : r;
  ctx.beginPath();
  ctx.moveTo(x + tl, y);
  ctx.lineTo(x + w - tr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + tr);
  ctx.lineTo(x + w, y + h - br);
  ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
  ctx.lineTo(x + bl, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - bl);
  ctx.lineTo(x, y + tl);
  ctx.quadraticCurveTo(x, y, x + tl, y);
  ctx.closePath();
}

/** Draws a picture so it fills the box, cropping the overflow (like CSS object-fit: cover). */
export function cover(
  ctx: CanvasRenderingContext2D,
  img: Img | undefined,
  x: number,
  y: number,
  w: number,
  h: number,
  zoom = 1,
  fy = 0.4,
) {
  if (!img) {
    ctx.fillStyle = '#2A2A2E';
    ctx.fillRect(x, y, w, h);
    return;
  }
  const s = Math.max(w / img.w, h / img.h) * zoom;
  const dw = img.w * s;
  const dh = img.h * s;
  ctx.drawImage(img.el, x + (w - dw) / 2, y + (h - dh) * fy, dw, dh);
}

/** Draws a picture clipped to a path. */
export function photoIn(
  ctx: CanvasRenderingContext2D,
  img: Img | undefined,
  path: () => void,
  x: number,
  y: number,
  w: number,
  h: number,
  zoom = 1,
) {
  ctx.save();
  path();
  ctx.clip();
  cover(ctx, img, x, y, w, h, zoom);
  ctx.restore();
}

export function font(ctx: CanvasRenderingContext2D, spec: string) {
  ctx.font = spec;
}

/** Splits text into lines that fit `maxW`. Honours line breaks the user typed. */
export function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const out: string[] = [];
  for (const para of text.split('\n')) {
    const words = para.split(' ');
    let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && line) {
        out.push(line);
        line = w;
      } else {
        line = test;
      }
    }
    out.push(line);
  }
  return out;
}

/** Writes wrapped text and returns the height used. */
export function textBlock(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxW: number,
  lineH: number,
  align: CanvasTextAlign = 'left',
) {
  const lines = wrap(ctx, text, maxW);
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lineH));
  ctx.textAlign = 'left';
  return lines.length * lineH;
}

/** Shrinks the font size until one line fits, sets it on ctx, and returns the size. */
export function fitFont(
  ctx: CanvasRenderingContext2D,
  make: (size: number) => string,
  text: string,
  maxW: number,
  size: number,
  min = 10,
) {
  let s = size;
  ctx.font = make(s);
  while (s > min && ctx.measureText(text).width > maxW) {
    s -= 2;
    ctx.font = make(s);
  }
  return s;
}

/** Letter-spaced single line (canvas letterSpacing is not everywhere yet). */
export function spaced(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, spacing: number, align: 'left' | 'right' | 'center' = 'left') {
  const chars = [...text];
  const widths = chars.map((c) => ctx.measureText(c).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
  let cx = align === 'left' ? x : align === 'right' ? x - total : x - total / 2;
  ctx.textAlign = 'left';
  chars.forEach((c, i) => {
    ctx.fillText(c, cx, y);
    cx += widths[i] + spacing;
  });
  return total;
}

export function star(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx + r * 0.12, cy - r * 0.12, cx + r, cy);
  ctx.quadraticCurveTo(cx + r * 0.12, cy + r * 0.12, cx, cy + r);
  ctx.quadraticCurveTo(cx - r * 0.12, cy + r * 0.12, cx - r, cy);
  ctx.quadraticCurveTo(cx - r * 0.12, cy - r * 0.12, cx, cy - r);
  ctx.closePath();
}

export function barcode(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed = 7) {
  let cx = x;
  let n = seed;
  while (cx < x + w) {
    n = (n * 9301 + 49297) % 233280;
    const bw = 1 + (n % 3);
    if (n % 5 !== 0) ctx.fillRect(cx, y, bw, h);
    cx += bw + 1 + ((n >> 3) % 2);
  }
}

let grainCanvas: HTMLCanvasElement | null = null;
/** Film grain over the whole frame. */
export function grain(ctx: CanvasRenderingContext2D, alpha: number, w = 360, h = 640) {
  if (!grainCanvas) {
    grainCanvas = document.createElement('canvas');
    grainCanvas.width = grainCanvas.height = 256;
    const g = grainCanvas.getContext('2d')!;
    const d = g.createImageData(256, 256);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = Math.random() * 255;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
      d.data[i + 3] = 255;
    }
    g.putImageData(d, 0, 0);
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = 'overlay';
  const pat = ctx.createPattern(grainCanvas, 'repeat');
  if (pat) {
    // Grain stays fine-grained whatever the canvas scale.
    const m = ctx.getTransform();
    pat.setTransform(new DOMMatrix([1 / m.a, 0, 0, 1 / m.d, 0, 0]));
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}

export function watermark(ctx: CanvasRenderingContext2D, dark: boolean) {
  ctx.save();
  ctx.font = '600 9px Geist, system-ui, sans-serif';
  ctx.fillStyle = dark ? 'rgba(20,20,20,0.55)' : 'rgba(255,255,255,0.75)';
  ctx.textAlign = 'right';
  ctx.fillText('Made with Postique', 352, 632);
  ctx.restore();
}
