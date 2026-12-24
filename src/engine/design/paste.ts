/* Paper pasted on a wall: buckles and creases from the paste, ink that took unevenly, and the seams of a big poster printed on several sheets. Everything is made from the part's own size, height and turn, never from where the slide stands, so a part over a join meets itself. */
import { shadow, trace, wave } from '../../templates/wave5/strip-b';
import { seeded, type ShadowTrace } from '../../templates/wave0/kit';

/** Sheets across, sheets down, and the bare paper round the print. */
export type Pasted = [cols: number, rows: number, margin?: number];
type Pt = [number, number];
type Turned = { w: number; h: number; y: number; rot?: number };

export const seedOf = (p: Turned) => Math.abs(Math.round(p.w * 7 + p.h * 3 + p.y * 11 + (p.rot ?? 0) * 7000)) + 1;

/* ── The buckled surface: one picture, made once, laid over every sheet from another corner ── */

/** Its size in pixels, and how many go to a unit. */
const [TW, TH, PER] = [1500, 1350, 2.5];
let relief: HTMLCanvasElement | undefined;
function reliefOf(): HTMLCanvasElement {
  if (relief) return relief;
  const r = seeded(4711);
  const shade = new Float32Array(TW * TH);
  /** A ridge of paper: lit on one side, shaded on the other, thin at both ends. */
  const crease = (x: number, y: number, a: number, long: number, wide: number, k: number, n: number) => {
    const bend = wave(n);
    for (let t = 0; t < long; t += 0.6) {
      const u = t / long;
      const thick = Math.sin(Math.PI * u) ** 0.6;
      const off = bend(t / 60) * 9 + bend(t / 17 + 90) * 2.2;
      const [cx, cy] = [x + Math.cos(a) * t - Math.sin(a) * off, y + Math.sin(a) * t + Math.cos(a) * off];
      const R = wide * (0.35 + 0.65 * thick);
      for (let d = -R; d <= R; d += 0.6) {
        const [px, py] = [Math.round(cx - Math.sin(a) * d), Math.round(cy + Math.cos(a) * d)];
        if (px < 0 || py < 0 || px >= TW || py >= TH) continue;
        const e = d / R;
        // Steep at the ridge, dying away outwards.
        const v = -Math.sign(e || 1) * (1 - Math.abs(e)) ** 2.2 * k * thick * (0.7 + 0.3 * bend(t / 25 + 40));
        const i = py * TW + px;
        if (Math.abs(v) > Math.abs(shade[i])) shade[i] = v;
      }
    }
  };
  for (let i = 0; i < 46; i++) crease(r() * TW, r() * TH, Math.PI * (0.5 + (r() - 0.5) * 0.7), 130 + r() * 420, 9 + r() * 22, 0.22 + r() * 0.3, i + 1);
  for (let i = 0; i < 60; i++) crease(r() * TW, r() * TH, r() * Math.PI, 40 + r() * 130, 4 + r() * 8, 0.18 + r() * 0.3, i + 70);
  // Slow swells, where paste lies thick or thin.
  const [cx, cy] = [wave(311), wave(312)];
  const c = document.createElement('canvas');
  [c.width, c.height] = [TW, TH];
  const g = c.getContext('2d')!;
  const d = g.createImageData(TW, TH);
  for (let y = 0, i = 0; y < TH; y++)
    for (let x = 0; x < TW; x++, i++) {
      const swell = cx(x / 95 + cy(y / 130) * 1.4) * cy(y / 110 + 60 + cx(x / 150 + 30)) * 0.17;
      const v = shade[i] + swell + (r() - 0.5) * 0.05;
      const q = i * 4;
      if (v > 0) [d.data[q], d.data[q + 1], d.data[q + 2]] = [255, 250, 236];
      else [d.data[q], d.data[q + 1], d.data[q + 2]] = [38, 22, 12];
      d.data[q + 3] = Math.min(150, Math.abs(v) * (v > 0 ? 190 : 235));
    }
  g.putImageData(d, 0, 0);
  return (relief = c);
}

/** The buckles over a part of this size, about its middle. */
export function buckles(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number, k = 1) {
  const r = seeded(seed);
  const s = Math.max(1, (w * PER) / TW, (h * PER) / TH);
  const [sw, sh] = [(w * PER) / s, (h * PER) / s];
  ctx.save();
  ctx.globalAlpha *= k;
  if (r() < 0.5) ctx.scale(-1, 1);
  ctx.drawImage(reliefOf(), r() * (TW - sw), r() * (TH - sh), sw, sh, -w / 2, -h / 2, w, h);
  ctx.restore();
}

/* ── The sheet ── */

const outlines = new Map<string, ShadowTrace>();
/** A sheet cut by a blunt knife: edges a hair off straight. */
function outline(w: number, h: number, seed: number): ShadowTrace {
  const key = `${w} ${h} ${seed}`;
  let t = outlines.get(key);
  if (t) return t;
  const n = wave(seed);
  const pts: Pt[] = [];
  const side = (a: Pt, b: Pt, s: number) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let q = 0; q < len; q += 7) {
      const o = n(q / 38 + s) * 0.9;
      pts.push([a[0] + ((b[0] - a[0]) * q) / len + (a[0] === b[0] ? o : 0), a[1] + ((b[1] - a[1]) * q) / len + (a[1] === b[1] ? o : 0)]);
    }
  };
  const [x, y] = [w / 2, h / 2];
  side([-x, -y], [x, -y], 0);
  side([x, -y], [x, y], 50);
  side([x, y], [-x, y], 100);
  side([-x, y], [-x, -y], 150);
  t = (g) => trace(g, pts);
  if (outlines.size > 60) outlines.clear();
  outlines.set(key, t);
  return t;
}

/** The bare sheet with its thin shadow. Leaves its outline as the clip. */
export function pastedPaper(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number, col: string) {
  const t = outline(w, h, seed);
  shadow(ctx, t, w, h, 2.6, 0.9, 'rgba(30,20,10,0.55)');
  ctx.beginPath();
  t(ctx, -w / 2, -h / 2, w, h);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.clip();
}

/** The print on its sheets: each a hair out of place, with its own weight of ink, and the seam where one lies over the next. */
export function pastedPrint(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number, [cols, rows]: Pasted, paper: string, draw: () => void) {
  const r = seeded(seed + 5);
  const [cw, ch] = [w / cols, h / rows];
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const [x, y] = [-w / 2 + i * cw, -h / 2 + j * ch];
      const [dx, dy, thin] = [(r() - 0.5) * 2.2, (r() - 0.5) * 2.2, r() * 0.13];
      ctx.save();
      ctx.beginPath();
      // A hair over the next sheet, so no line of ground shows between them.
      ctx.rect(x, y, cw + (i < cols - 1 ? 0.6 : 0), ch + (j < rows - 1 ? 0.6 : 0));
      ctx.clip();
      ctx.save();
      if (cols * rows > 1) {
        ctx.translate(dx, dy);
        ctx.scale(1 + 3 / w, 1 + 3 / h);
      }
      draw();
      ctx.restore();
      ctx.globalAlpha *= thin;
      ctx.fillStyle = paper;
      ctx.fillRect(x, y, cw + 1, ch + 1);
      ctx.restore();
    }
  // Seams: the edge of the upper sheet catches light, and shades the one under it.
  const seam = (x: number, y: number, long: number, across: boolean) => {
    const g = across ? ctx.createLinearGradient(0, y, 0, y + 5) : ctx.createLinearGradient(x, 0, x + 5, 0);
    g.addColorStop(0, 'rgba(24,12,6,0.5)');
    g.addColorStop(0.3, 'rgba(24,12,6,0.16)');
    g.addColorStop(1, 'rgba(24,12,6,0)');
    ctx.fillStyle = g;
    if (across) ctx.fillRect(x, y, long, 5);
    else ctx.fillRect(x, y, 5, long);
    ctx.fillStyle = 'rgba(250,243,226,0.75)';
    if (across) ctx.fillRect(x, y - 0.9, long, 0.9);
    else ctx.fillRect(x - 0.9, y, 0.9, long);
  };
  for (let i = 1; i < cols; i++) seam(-w / 2 + i * cw, -h / 2, h, false);
  for (let j = 1; j < rows; j++) seam(-w / 2, -h / 2 + j * ch, w, true);
}

/** What is wrong with a part's `pasted`, in plain words. */
export function pasteFaults(p: Record<string, unknown>): string[] {
  const v = p.pasted;
  if (v === undefined) return [];
  const out: string[] = [];
  const whole = (n: unknown) => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= 6;
  if (!Array.isArray(v) || v.length < 2 || v.length > 3 || !whole(v[0]) || !whole(v[1]) || (v[2] !== undefined && !(typeof v[2] === 'number' && v[2] >= 0 && v[2] <= 40))) out.push('"pasted" must be the sheets across and down (1 to 6) and maybe a bare margin up to 40, like [1, 1, 6].');
  if (p.frame !== 'thin' && p.frame !== 'full') out.push('a pasted photo needs the frame thin or full.');
  if (!p.ink) out.push('a pasted photo is a print, so it needs "ink".');
  if (p.torn || p.rip) out.push('"pasted" goes with "ripCorner" only, not with "torn" or "rip".');
  return out;
}
