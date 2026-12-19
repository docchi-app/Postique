/**
 * Canvas primitives for the Creator templates. Everything draws in the mockups' units (1080 px wide) so a number in
 * `_renderer/templates2.js` is the number here; `scaled()` maps 1080 → the template's design width.
 * Fonts: Instrument Serif (display), Inter Tight (body, labels, numbers), Caveat (hand); Hindi swaps to
 * Tiro Devanagari Hindi, Mukta and Kalam. Hindi is never letter-spaced (it splits the shirorekha).
 */
export const PAPER = '#F6F1E9';
export const STONE = '#E7DFD3';
export const INK = '#1B1714';

const SERIF = '"Instrument Serif", "Tiro Devanagari Hindi", Georgia, serif';
const SERIF_HI = '"Tiro Devanagari Hindi", "Anek Devanagari", serif';
const SANS = '"Inter Tight", "Mukta", system-ui, sans-serif';
const SANS_HI = '"Mukta", "Anek Devanagari", sans-serif';
const HAND = 'Caveat, "Kalam", cursive';
const HAND_HI = 'Kalam, "Anek Devanagari", cursive';

export type Role = 'disp' | 'body' | 'lab' | 'num' | 'hand';
/** CSS font shorthand for a role (weights as in render.html). */
export function face(role: Role, size: number, hi: boolean, weight?: number): string {
  switch (role) {
    case 'disp':
      return `400 ${size}px ${hi ? SERIF_HI : SERIF}`;
    case 'hand':
      return `${hi ? 400 : 600} ${size}px ${hi ? HAND_HI : HAND}`;
    case 'lab':
      return `${weight ?? 600} ${size}px ${hi ? SANS_HI : SANS}`;
    case 'num':
      return `${weight ?? 600} ${size}px ${SANS}`;
    default:
      return `${weight ?? (hi ? 400 : 500)} ${size}px ${hi ? SANS_HI : SANS}`;
  }
}
/** Line height as a multiple of the font size (render.html). */
export const LEAD: Record<Role, (hi: boolean) => number> = {
  disp: (hi) => (hi ? 1.22 : 0.95),
  body: (hi) => (hi ? 1.45 : 1.3),
  lab: (hi) => (hi ? 1.45 : 1.2),
  num: () => 1,
  hand: () => 1.1,
};

export const DEVA = /[\u0900-\u097F]/;
export const isHi = (s: string) => DEVA.test(s);

/** Run `draw` in 1080-unit space: the canvas is scaled so 1080 units fill `width`. */
export function scaled(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, draw: (k: number) => void) {
  const k = width / 1080;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  draw(k);
  ctx.restore();
}

export function rrectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/** Word-wrap `s` to `maxW` with the ctx font; breaks the user typed (\n) are kept. */
export function wrapLines(ctx: CanvasRenderingContext2D, s: string, maxW: number): string[] {
  const out: string[] = [];
  for (const para of s.split('\n')) {
    let line = '';
    for (const w of para.split(' ')) {
      const t = line ? line + ' ' + w : w;
      if (line && ctx.measureText(t).width > maxW) {
        out.push(line);
        line = w;
      } else line = t;
    }
    out.push(line);
  }
  return out;
}

export type Ink = { x0: number; y0: number; x1: number; y1: number; text: string };

/** Ink box of one line of text (actualBoundingBox, not the line box), for the checker. */
export function inkOf(ctx: CanvasRenderingContext2D, s: string, x: number, baseline: number, align: CanvasTextAlign = 'left'): Ink {
  const m = ctx.measureText(s);
  const x0 = align === 'center' ? x - m.width / 2 : align === 'right' ? x - m.width : x;
  return { x0: x0 - (align === 'left' ? m.actualBoundingBoxLeft : 0), x1: x0 + m.width, y0: baseline - m.actualBoundingBoxAscent, y1: baseline + m.actualBoundingBoxDescent, text: s };
}
