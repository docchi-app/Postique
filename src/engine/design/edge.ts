/* Edges of a photo's paper: a stamp's punched holes, and a tear with the bare paper fibre showing. Paths are made from the box alone, so a design always looks the same and a part over a join meets itself. */
import { paperFill, shadow, torn, trace, wave } from '../../templates/wave5/strip-b';
import type { ShadowTrace } from '../../templates/wave0/kit';

/* ── Stamp ─────────────────────────────────────────────────────────────────────────────────────────────── */

/** The white border of a stamp, holes included. */
export const stampRim = (w: number, h: number) => Math.max(5, Math.min(w, h) * 0.1);

const stamps = new Map<string, ShadowTrace>();
/** The outline of a stamp: a hole punched on each corner and evenly between them. The same function for the same size: shadows are kept by it. */
function stampTrace(w: number, h: number): ShadowTrace {
  const key = `${w} ${h}`;
  let t = stamps.get(key);
  if (t) return t;
  const r = stampRim(w, h) * 0.36;
  const corners = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
  t = (g) => {
    corners.forEach(([x, y], side) => {
      const turn = (side * Math.PI) / 2;
      const len = side % 2 ? h : w;
      const n = Math.max(2, Math.round(len / (r * 2.9)));
      g.arc(x, y, r, turn + Math.PI / 2, turn, true);
      for (let i = 1; i < n; i++) g.arc(x + (Math.cos(turn) * len * i) / n, y + (Math.sin(turn) * len * i) / n, r, turn + Math.PI, turn, true);
    });
    g.closePath();
  };
  if (stamps.size > 40) stamps.clear();
  stamps.set(key, t);
  return t;
}

/** The stamp's paper, about the middle: the picture goes `stampRim` inside it. */
export function stampPaper(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const t = stampTrace(w, h);
  shadow(ctx, t, w, h, 3.5, 1.4, 'rgba(30,26,20,0.38)');
  ctx.beginPath();
  t(ctx, -w / 2, -h / 2, w, h);
  ctx.fillStyle = '#FBF9F2';
  ctx.fill();
}

/* ── Tear ──────────────────────────────────────────────────────────────────────────────────────────────── */

export type Corner = 'tr' | 'br' | 'bl' | 'tl';
export type Rip = { /** Torn sides, any of "trbl". */ rip?: string; /** A corner torn off: which, and how far along each side. */ ripCorner?: [corner: Corner, deep: number, /** The tear goes on down the next side, clockwise. */ on?: 'on'] };
const CORNERS: Corner[] = ['tr', 'br', 'bl', 'tl'];
type Pt = [number, number];
type Edge = { photo: Pt[]; paper: Pt[]; trace: ShadowTrace; /** Fibres standing off the torn line. */ hairs: [Pt, Pt][] };

/** How far a torn line wanders, and how wide the bare paper is. */
const AMP = 6;
const CORE = 5;

const rips = new Map<string, Edge>();
function ripOf(w: number, h: number, { rip, ripCorner }: Rip): Edge {
  const key = `${w} ${h} ${rip} ${ripCorner}`;
  let e = rips.get(key);
  if (e) return e;
  const seed = Math.round(w * 7 + h * 3);
  let photo: Pt[];
  let paper: Pt[];
  // The torn runs of the paper line, for the hairs.
  let runs: Pt[];
  if (ripCorner) {
    const [corner, deep, on] = ripCorner;
    const i = CORNERS.indexOf(corner);
    const box: Pt[] = [[w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2], [-w / 2, -h / 2]];
    // One torn line, as long as the diagonal, turned onto it.
    const len = deep * Math.SQRT2;
    const line = torn(len, 0, 't', seed + deep, AMP, CORE);
    const n = Math.max(2, Math.round(len / 1.6)) + 1;
    const a = ((2 * i + 1) * Math.PI) / 4;
    const [cos, sin] = [Math.cos(a), Math.sin(a)];
    const mx = box[i][0] - (Math.sign(box[i][0]) * deep) / 2;
    const my = box[i][1] - (Math.sign(box[i][1]) * deep) / 2;
    const put = ([x, y]: Pt): Pt => [mx + x * cos - y * sin, my + x * sin + y * cos];
    const rest = [1, 2, 3].map((k) => box[(i + k) % 4]);
    let inner = line.photo.slice(0, n).map(put);
    runs = line.paper.slice(0, n).map(put);
    if (on) {
      const side = (i % 2 ? w : h) - deep;
      const more = torn(side, 0, 't', seed + deep + 9, AMP * 1.5, CORE);
      const m = Math.max(2, Math.round(side / 1.6)) + 1;
      const turn = ((i + 1) * Math.PI) / 2;
      const [c, z] = [Math.cos(turn), Math.sin(turn)];
      const [ex, ey] = [rest[0][0] - (c * side) / 2, rest[0][1] - (z * side) / 2];
      // The line moves in until its furthest point touches the box: past it, the box would cut the tear straight. The corner's line bends to meet it.
      const out = Math.max(0, ...more.paper.slice(0, m).map(([, y]) => -y));
      const lay = ([x, y]: Pt): Pt => [ex + x * c - (y + out) * z, ey + x * z + (y + out) * c];
      const bend = ([x, y]: Pt, k: number): Pt => {
        const v = out * Math.max(0, 1 - ((n - 1 - k) * 1.6) / 30);
        return [x - v * z, y + v * c];
      };
      inner = [...inner.map(bend), ...more.photo.slice(0, m).map(lay)];
      runs = [...runs.map(bend), ...more.paper.slice(0, m).map(lay)];
      rest.shift();
    }
    photo = [...inner, ...rest];
    paper = [...runs, ...rest];
  } else {
    const t = torn(w, h, rip!, seed, AMP, CORE);
    photo = t.photo;
    paper = t.paper;
    // A side that is not torn gives two points on the box; the others are the torn line.
    runs = paper.filter(([x, y]) => Math.abs(Math.abs(x) - w / 2) > 0.01 || Math.abs(Math.abs(y) - h / 2) > 0.01);
  }
  const lean = wave(seed + 31);
  const hairs: [Pt, Pt][] = [];
  for (let i = 1; i < runs.length - 1; i += 2) {
    const [x, y] = runs[i];
    const [dx, dy] = [runs[i + 1][0] - runs[i - 1][0], runs[i + 1][1] - runs[i - 1][1]];
    const d = Math.hypot(dx, dy);
    if (!d || d > 8) continue;
    // Out of the paper: the line runs clockwise.
    const long = Math.max(0, lean(i * 0.71)) * 2.6;
    const side = lean(i * 1.37 + 40) * 1.4;
    if (long > 0.5) hairs.push([[x, y], [x + (dy / d) * long + (dx / d) * side, y - (dx / d) * long + (dy / d) * side]]);
  }
  e = { photo, paper, hairs, trace: (g) => trace(g, paper) };
  if (rips.size > 40) rips.clear();
  rips.set(key, e);
  return e;
}

const FIBRE = '#F5F1E6';
/** The torn paper, about the middle, with its shadow on what lies under it. Leaves the picture's line as the clip. */
export function ripPaper(ctx: CanvasRenderingContext2D, w: number, h: number, p: Rip) {
  const e = ripOf(w, h, p);
  // A corner's line may wander past the sides next to it.
  if (p.ripCorner) {
    ctx.beginPath();
    ctx.rect(-w / 2, -h / 2, w, h);
    ctx.clip();
  }
  shadow(ctx, e.trace, w, h, 6, 2.5, 'rgba(30,24,16,0.42)');
  ctx.beginPath();
  trace(ctx, e.paper);
  ctx.fillStyle = paperFill(ctx, FIBRE, undefined, 0.8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(245,241,230,0.85)';
  ctx.lineWidth = 0.45;
  ctx.beginPath();
  for (const [[x0, y0], [x1, y1]] of e.hairs) {
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
  }
  ctx.stroke();
  ctx.beginPath();
  trace(ctx, e.photo);
  ctx.clip();
}

/** What is wrong with a photo's edge fields, in plain words. */
export function edgeFaults(p: Record<string, unknown>): string[] {
  const out: string[] = [];
  const c = p.ripCorner;
  if (c !== undefined && !(Array.isArray(c) && (c.length === 2 || (c.length === 3 && c[2] === 'on')) && CORNERS.includes(c[0]) && typeof c[1] === 'number' && c[1] >= 20 && c[1] <= Math.min(Number(p.w), Number(p.h)))) out.push('"ripCorner" must be a corner (tr, br, bl or tl) and how deep, from 20 to the photo\'s shorter side, like ["tr", 90].');
  if ((p.rip !== undefined || c !== undefined) && p.frame !== 'thin' && p.frame !== 'full') out.push('a torn photo needs the frame thin or full.');
  if ([p.rip, c, p.torn].filter((v) => v !== undefined).length > 1) out.push('"rip", "ripCorner" and "torn" are three ways to tear, keep one.');
  return out;
}
