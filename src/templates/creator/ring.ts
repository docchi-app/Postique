/**
 * Ring text (the Restock stamp, the Festival postmark): a label set on a circle by SLICE WARP (AC-C3): the label is drawn straight on an
 * offscreen canvas, then bent onto the arc in 1 px slices, so Devanagari keeps its shaping (shirorekha joined, matras attached), which
 * per-glyph placement would break. Latin fills the circumference with letter spacing (the mockup's textLength); Hindi only scales (never spaced).
 * Baked once per (label, diameter, size, colour) and drawn as a bitmap.
 * B1's own copy: when C's ring text lands (feat/creator-r1-c) this file can be dropped for it.
 */
import { face } from './paint';

const cache = new Map<string, HTMLCanvasElement>();

/** Draws `label` around a circle of diameter `d` (post px) with its top-left at (x, y). `size` is the text size before fitting. */
export function ringText(ctx: CanvasRenderingContext2D, label: string, x: number, y: number, d: number, size: number, col: string, hi: boolean, weight = 600) {
  const k = Math.min(2, Math.max(0.5, Math.hypot(ctx.getTransform().a, ctx.getTransform().b) * 1)); // canvas px per post px
  const key = `${label}|${d}|${size}|${col}|${hi}|${weight}|${Math.round(k * 4)}`;
  let cv = cache.get(key);
  if (!cv) {
    cv = bake(label, d, size, col, hi, weight, k);
    if (cache.size > 24) cache.delete(cache.keys().next().value!);
    cache.set(key, cv);
  }
  ctx.drawImage(cv, x, y, d, d);
}

function bake(label: string, d: number, size: number, col: string, hi: boolean, weight: number, k: number) {
  const r = d / 2 - size * 0.95; // baseline radius (the mockup's)
  const L = 2 * Math.PI * r * 0.97; // text length around the ring
  const font = (px: number) => (hi ? `700 ${px}px Mukta, "Anek Devanagari", sans-serif` : face('lab', px, false, weight));
  const m = document.createElement('canvas').getContext('2d')!;
  let fs = size;
  let spacing = 0;
  m.font = font(fs);
  const base = m.measureText(label).width;
  if (hi) {
    fs = Math.max(26, Math.min(size * 1.25, (size * L) / Math.max(1, base)));
  } else {
    const n = [...label].length;
    spacing = (L - base) / Math.max(1, n);
  }
  // straight strip, 1 px per slice
  const H = Math.ceil(fs * 1.5);
  const strip = document.createElement('canvas');
  strip.width = Math.ceil(L * k);
  strip.height = Math.ceil(H * k);
  const sg = strip.getContext('2d')!;
  sg.scale(k, k);
  sg.font = font(fs);
  sg.fillStyle = col;
  sg.textBaseline = 'alphabetic';
  if (!hi && 'letterSpacing' in sg) (sg as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = spacing + 'px';
  const baseY = fs * 1.1;
  // Hindi: centre the shrunk/scaled run in the ring length
  const mw = sg.measureText(label).width;
  sg.fillText(label, hi ? Math.max(0, (L - mw) / 2) : 0, baseY);
  const out = document.createElement('canvas');
  out.width = Math.ceil(d * k);
  out.height = Math.ceil(d * k);
  const g = out.getContext('2d')!;
  g.scale(k, k);
  const sw = 1 / k; // slice width in post px
  for (let sx = 0; sx < strip.width; sx++) {
    const s = sx * sw;
    const th = Math.PI + s / r;
    g.save();
    g.translate(d / 2 + r * Math.cos(th), d / 2 + r * Math.sin(th));
    g.rotate(th + Math.PI / 2);
    g.drawImage(strip, sx, 0, 1, strip.height, 0, -baseY, sw * 1.15, H);
    g.restore();
  }
  return out;
}
