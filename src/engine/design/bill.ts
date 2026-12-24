/* Thermal paper: a shop bill that runs in one piece along the post, and the slightly uneven print on it.
 * Everything repeats after one slide (360), so slides added, moved or taken out always meet at the joins. */
import { rgb } from './ink';

const TAU = Math.PI * 2;
/** Steps of a wave that closes after one slide. */
const w = (x: number, n: number, at: number) => Math.sin((TAU * n * x) / 360 + at);
/** The paper is not quite straight: how far its edge stands off, at `x` on the slide. */
const wander = (x: number, foot: boolean) => (foot ? w(x, 1, 2.1) * 0.9 + w(x, 3, 0.4) * 0.35 : w(x, 1, 0.3) * 0.8 + w(x, 2, 1.9) * 0.45);

/** The outline from `x0` to `x1`. A torn end has the small teeth of the cutter, pulled off a little askew. */
function outline(g: CanvasRenderingContext2D | Path2D, x0: number, x1: number, y: number, h: number, left: boolean, right: boolean) {
  const end = (x: number, side: -1 | 1): [number, number][] => {
    const n = Math.round(h / 5.2);
    return Array.from({ length: n * 2 - 1 }, (_, i) => {
      const k = (i + 1) / (n * 2);
      // One corner came off later than the rest.
      const askew = side * (k - 0.5) * 5 + side * Math.max(0, k - 0.8) * 16;
      return [x + askew + (i % 2 ? -side * 1.7 : side * (1.5 + Math.sin(i * 2.3) * 0.7)), y + h * k] as [number, number];
    });
  };
  const L = left ? end(x0, -1) : [];
  const R = right ? end(x1, 1) : [];
  const [a, b] = [left ? x0 + 2 : x0, right ? x1 - 2 : x1];
  g.moveTo(a, y + wander(a, false));
  for (let x = a + 6; x < b; x += 6) g.lineTo(x, y + wander(x, false));
  g.lineTo(b, y + wander(b, false));
  for (const [x, v] of R) g.lineTo(x, v);
  g.lineTo(right ? x1 + 4 : b, y + h + wander(b, true));
  for (let x = b - 6; x > a; x -= 6) g.lineTo(x, y + h + wander(x, true));
  g.lineTo(left ? x0 - 4 : a, y + h + wander(a, true));
  for (const [x, v] of L.reverse()) g.lineTo(x, v);
  g.closePath();
}

/** What the printer adds of itself: `rule` a dashed double line across the paper at that `x`, `code` the bars at its end. */
export type BillMarks = { rule?: number; code?: [x: number, y: number, w: number, h: number] };

function drawMarks(ctx: CanvasRenderingContext2D, y: number, h: number, ink: CanvasPattern | string, m: BillMarks) {
  ctx.fillStyle = ink;
  if (m.rule !== undefined) for (const dx of [0, 5]) for (let v = y + 9; v < y + h - 12; v += 7.2) ctx.fillRect(m.rule + dx, v, 1.4, 4.6);
  if (!m.code) return;
  const [x, cy, cw, ch] = m.code;
  // Bars and gaps of 1 to 4 widths, always the same ones.
  const unit = cw / 95;
  let at = 0;
  for (let i = 0; at < 95; i++) {
    const wide = 1 + ((i * i * 7 + i * 3) % 11 >> 1) % 4;
    if (i % 2 === 0) ctx.fillRect(x + at * unit, cy, Math.min(wide, 95 - at) * unit, ch);
    at += wide;
  }
}

/** The paper in the slide's own units, `x` from the slide's left edge. An end that is not torn is cut dead straight: the next slide's paper goes on from there. */
export function drawBill(ctx: CanvasRenderingContext2D, b: { x: number; y: number; w: number; h: number }, col: string, torn = '', marks: BillMarks = {}, ink = '#1F2430') {
  const { x, y, h } = b;
  const x1 = x + b.w;
  const [left, right] = [torn.includes('l'), torn.includes('r')];
  // Past an end that goes on, so neither its shadow nor its edge line stops there.
  const [x0, xe] = [left ? x : x - 30, right ? x1 : x1 + 30];
  ctx.save();
  ctx.beginPath();
  ctx.rect(left ? x - 24 : x, y - 24, (right ? x1 + 24 : x1) - (left ? x - 24 : x), h + 48);
  ctx.clip();
  const path = new Path2D();
  outline(path, x0, xe, y, h, left, right);
  // Light from the top left: a tight dark line where it lies, a wide soft one where it lifts.
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.translate(0.8, 1.2);
  for (let k = 1; k <= 8; k++) {
    ctx.translate(0.22, 0.4);
    ctx.strokeStyle = ctx.fillStyle = 'rgba(18,22,26,0.05)';
    ctx.lineWidth = k * 1.5;
    ctx.stroke(path);
  }
  ctx.fillStyle = 'rgba(18,22,26,0.2)';
  ctx.fill(path);
  ctx.restore();
  ctx.fillStyle = col;
  ctx.fill(path);
  ctx.clip(path);
  // It was on a roll: two slow bends across it, hardly there.
  const g = ctx.createLinearGradient(0, 0, 360, 0);
  for (let i = 0; i <= 36; i++) {
    const v = w(i * 10, 1, 0.8) * 0.55 + w(i * 10, 2, 2.6) * 0.45;
    g.addColorStop(i / 36, v > 0 ? `rgba(70,78,84,${(v * 0.05).toFixed(4)})` : `rgba(255,255,255,${(-v * 0.6).toFixed(3)})`);
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, y - 4, 360, h + 8);
  // The printer's roller: a faint pressed band every 40.
  for (let k = 0; k < 9; k++) {
    const m = ctx.createLinearGradient(16 + k * 40, 0, 24 + k * 40, 0);
    const dark = 0.045 + 0.015 * ((k * 5) % 3);
    for (const [at, v] of [[0, 0], [0.45, dark], [0.6, dark], [1, 0]]) m.addColorStop(at, `rgba(70,78,84,${v})`);
    ctx.fillStyle = m;
    ctx.fillRect(16 + k * 40, y - 4, 8, h + 8);
  }
  // Its long edges curl up a hair: light on the top one, shade on the foot.
  const e = ctx.createLinearGradient(0, y, 0, y + h);
  for (const [at, c] of [[0, 'rgba(255,255,255,0.9)'], [0.05, 'rgba(255,255,255,0)'], [0.86, 'rgba(60,68,74,0)'], [1, 'rgba(60,68,74,0.13)']] as const) e.addColorStop(at, c);
  ctx.fillStyle = e;
  ctx.fillRect(x0 - 10, y - 4, xe - x0 + 20, h + 8);
  drawMarks(ctx, y, h, wornInk(ctx, ink), marks);
  ctx.restore();
}

const inks = new Map<string, HTMLCanvasElement>();
/** Ink as a thermal head leaves it: about 80 to 100 % strong, in fine lines along the paper, paler where the head ran cold. */
export function wornInk(ctx: CanvasRenderingContext2D, col: string): CanvasPattern | string {
  if (!/^#[0-9a-f]{6}$/i.test(col)) return col;
  let c = inks.get(col);
  if (!c) {
    c = document.createElement('canvas');
    [c.width, c.height] = [512, 256];
    const g = c.getContext('2d')!;
    const d = g.createImageData(512, 256);
    const [r, gr, b] = rgb(col);
    let q = 4711;
    const rnd = () => (q = (q * 1664525 + 1013904223) % 4294967296) / 4294967296;
    const line = Array.from({ length: 256 }, () => (rnd() > 0.9 ? 0.12 : rnd() * 0.05));
    for (let y = 0, i = 0; y < 256; y++)
      for (let x = 0; x < 512; x++, i += 4) {
        const cold = Math.max(0, Math.sin((TAU * x) / 512 + Math.sin((TAU * y) / 256) * 1.4) * Math.sin((TAU * 3 * x) / 512 + (TAU * y) / 256)) * 0.16;
        d.data.set([r, gr, b, Math.round(255 * (1 - line[y >> 1 << 1] - cold - rnd() * 0.04))], i);
      }
    g.putImageData(d, 0, 0);
    if (inks.size > 6) inks.clear();
    inks.set(col, c);
  }
  const p = ctx.createPattern(c, 'repeat');
  p?.setTransform(new DOMMatrix([0.5, 0, 0, 0.5, 0, 0]));
  return p ?? col;
}
