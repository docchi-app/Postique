/* A letter's glue flap, folded up from the foot of the slide: curved slanted sides, its own soft shadow on what lies under it, a rounded fold at its foot and a trace of dried gum. */
import { shadow } from '../../templates/wave5/strip-b';
import { drawCreases } from './crease';

const DARK = [18, 48, 90] as const;
const LIGHT = [255, 255, 255] as const;
const css = (c: readonly number[], k: number) => `rgba(${c.join(',')},${k.toFixed(3)})`;

/** The outline. One function: its shadow is kept by it. No line of it is quite straight. */
const edge = (g: CanvasRenderingContext2D | Path2D, x: number, y: number, w: number, h: number) => {
  const [r, b] = [x + w, y + h];
  g.moveTo(x, b);
  g.bezierCurveTo(x + w * 0.012, y + h * 0.66, x + w * 0.03, y + h * 0.34, x + w * 0.041, y + h * 0.085);
  g.quadraticCurveTo(x + w * 0.046, y + 1.4, x + w * 0.076, y + 1.1);
  g.bezierCurveTo(x + w * 0.35, y - 0.5, x + w * 0.66, y + 0.9, x + w * 0.927, y + 0.3);
  g.quadraticCurveTo(x + w * 0.954, y + 0.4, x + w * 0.96, y + h * 0.08);
  g.bezierCurveTo(x + w * 0.972, y + h * 0.36, x + w * 0.989, y + h * 0.68, r, b);
  g.closePath();
};

/** Round (0, 0), `paper` its fill. `i`: the slide, so its creases are not its neighbour's. */
export function drawFlap(ctx: CanvasRenderingContext2D, w: number, h: number, paper: CanvasPattern | string, i: number) {
  const [x, y] = [-w / 2, -h / 2];
  ctx.save();
  // Nothing of it, nor its shadow, leaves the slide.
  ctx.beginPath();
  ctx.rect(x - 10, y - 60, w + 20, h + 60);
  ctx.clip();
  shadow(ctx, edge, w, h, 15, -3, css(DARK, 0.34));
  shadow(ctx, edge, w, h, 3, -0.6, css(DARK, 0.3));
  ctx.beginPath();
  edge(ctx, x, y, w, h);
  ctx.fillStyle = paper;
  ctx.fill();
  ctx.clip();
  // Dried gum: a dull band that comes and goes, soft on both sides.
  for (let s = 0; s < w; s += 4) {
    const t = (s / w) * 9;
    const k = 0.035 + 0.03 * Math.sin(t * 1.3 + 0.6) * Math.cos(t * 0.47);
    const [mid, half] = [y + 12 + 1.6 * Math.sin(t * 0.9), 6 + 1.5 * Math.sin(t * 0.7 + 2)];
    const g = ctx.createLinearGradient(0, mid - half, 0, mid + half);
    for (const [at, v] of [[0, 0], [0.3, k], [0.75, k * 0.8], [1, 0]] as const) g.addColorStop(at, css(DARK, v));
    ctx.fillStyle = g;
    ctx.fillRect(x + s, mid - half, 4, half * 2);
  }
  ctx.save();
  ctx.translate(x + w / 2 - 180, y + h - 450);
  drawCreases(ctx, 0, i + 3, 0.85, DARK, LIGHT);
  ctx.restore();
  // The sheet bends over at the foot: a last light where it turns up, then shade into the fold.
  const foot = ctx.createLinearGradient(0, y + h - 40, 0, y + h);
  for (const [at, c, v] of [[0, LIGHT, 0], [0.4, LIGHT, 0.1], [0.55, DARK, 0], [0.85, DARK, 0.1], [1, DARK, 0.26]] as const) foot.addColorStop(at, css(c, v));
  ctx.fillStyle = foot;
  ctx.fillRect(x, y + h - 40, w, 40);
  // The cut edge has a thickness, and it catches the light.
  ctx.beginPath();
  edge(ctx, x, y, w, h);
  ctx.strokeStyle = css(LIGHT, 0.55);
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
}
