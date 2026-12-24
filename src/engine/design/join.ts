/* One part at every join: a fold in the paper or a window bar. Each slide draws its own half inside its own edges, so slides added or taken out always meet. */
import type { SlideArgs } from '../types';
import { rgb } from './ink';
import { drawCreases, worn, type Smooth } from './crease';

/** fold: `dark` before the crease, `light` after it, every second fold the other way. bar: `width` wide, its middle on the join, a soft shade on its right. */
export type Join = { kind: 'fold'; dark?: string; light?: string; /** How strong, 0…1 (default 1). */ k?: number; /** Handled paper: soft creases and a worn fold line over the whole sheet, 0…1 (crease.ts). */ creased?: number } | { kind: 'bar'; width: number; col: string };

const [BEFORE, AFTER] = [60, 46];
const H = 450;
const W = 360;
const css = (c: string, k: number) => `rgba(${rgb(c).join(',')},${k.toFixed(3)})`;

/** A band from `x0` to `x1` whose strength follows `stops` (0 at `x0`, 1 at `x1`). */
function band(ctx: CanvasRenderingContext2D, x0: number, x1: number, col: string, stops: [at: number, k: number][]) {
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  for (const [at, k] of stops) g.addColorStop(at, css(col, k));
  ctx.fillStyle = g;
  ctx.fillRect(Math.min(x0, x1), 0, Math.abs(x1 - x0), H);
}

/** `side` −1: the half before the join at `x`; 1: the half after it. `odd`: this fold goes the other way. */
function half(ctx: CanvasRenderingContext2D, j: Join, x: number, side: -1 | 1, odd: boolean) {
  if (j.kind === 'fold') {
    const k = j.k ?? 1;
    const shaded = side < 0 !== odd;
    const wide = side < 0 ? BEFORE : AFTER;
    // Paper bends in a curve: nearly flat far out, steep at the crease.
    if (shaded) band(ctx, x + side * wide, x, j.dark ?? '#12305A', [[0, 0], [0.5, 0.055 * k], [0.85, 0.15 * k], [1, 0.23 * k]]);
    else band(ctx, x + side * wide, x, j.light ?? '#FFFFFF', [[0, 0], [0.5, 0.1 * k], [0.85, 0.28 * k], [1, 0.44 * k]]);
    // The crease: worn fibres catch the light on one side, a hair of shade on the other.
    ctx.fillStyle = shaded ? css(j.dark ?? '#12305A', 0.2 * k) : css(j.light ?? '#FFFFFF', 0.5 * k);
    ctx.fillRect(side < 0 ? x - 0.5 : x, 0, 0.5, H);
    return;
  }
  const r = j.width / 2;
  if (side > 0) band(ctx, x + r, x + r + 6, '#000000', [[0, 0.32], [0.4, 0.13], [1, 0]]);
  // Solid, and a hair over the join: no line of photo shows between the halves at any size.
  const [x0, x1] = side < 0 ? [x - r, x + 0.4] : [x - 0.4, x + r];
  ctx.fillStyle = j.col;
  ctx.fillRect(x0, 0, x1 - x0, H);
  // Rounded metal: a light middle, darker edges, a thin line where it meets the glass.
  const g = ctx.createLinearGradient(x - r, 0, x + r, 0);
  for (const [at, c] of [[0, 'rgba(0,0,0,0.42)'], [0.1, 'rgba(0,0,0,0.12)'], [0.4, 'rgba(255,255,255,0.3)'], [0.55, 'rgba(255,255,255,0.2)'], [0.86, 'rgba(0,0,0,0.16)'], [1, 'rgba(0,0,0,0.48)']] as const) g.addColorStop(at, c);
  ctx.fillStyle = g;
  ctx.fillRect(side < 0 ? x - r : x, 0, r, H);
}

/** Over the photos and prints, under the words. */
export function drawJoins(a: Pick<SlideArgs, 'ctx' | 'x' | 'i' | 'n'>, j: Join) {
  const { ctx, x, i, n } = a;
  ctx.save();
  if (i > 0) half(ctx, j, x, 1, i % 2 === 0);
  if (i < n - 1) half(ctx, j, x + W, -1, i % 2 === 1);
  if (j.kind === 'fold' && j.creased) {
    if (i > 0) worn(ctx, x, 1, rgb(j.light ?? '#FFFFFF'), j.creased);
    if (i < n - 1) worn(ctx, x + W, -1, rgb(j.light ?? '#FFFFFF'), j.creased);
  }
  ctx.restore();
}

/** The creases of a handled sheet: over what is printed into it, under what lies on it. */
export function drawHandled(a: Pick<SlideArgs, 'ctx' | 'x' | 'i'>, j: Join | undefined, faces: () => Smooth[]) {
  if (j?.kind === 'fold' && j.creased) drawCreases(a.ctx, a.x, a.i, j.creased, rgb(j.dark ?? '#12305A'), rgb(j.light ?? '#FFFFFF'), faces());
}

const isHex = (v: unknown) => typeof v === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v);
export function joinFaults(v: unknown, slides: number): string[] {
  if (v === undefined) return [];
  const j = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  const fields: Record<string, string[]> = { fold: ['kind', 'dark', 'light', 'k', 'creased'], bar: ['kind', 'width', 'col'] };
  const own = fields[j.kind as string];
  if (!own) return ['"join" needs "kind": "fold" or "bar".'];
  const out = Object.keys(j).filter((k) => !own.includes(k)).map((k) => `"join.${k}" is not a field of a ${j.kind}, remove it.`);
  for (const k of ['dark', 'light', 'col']) if ((j[k] !== undefined || (k === 'col' && j.kind === 'bar')) && !isHex(j[k])) out.push(`"join.${k}" must be a colour like "#56636A".`);
  if (j.k !== undefined && !(typeof j.k === 'number' && j.k > 0 && j.k <= 1)) out.push('"join.k" must be a number above 0, up to 1.');
  if (j.creased !== undefined && !(typeof j.creased === 'number' && j.creased > 0 && j.creased <= 1)) out.push('"join.creased" must be a number above 0, up to 1.');
  if (j.kind === 'bar' && !(typeof j.width === 'number' && j.width >= 4 && j.width <= 40)) out.push('"join.width" must be a number from 4 to 40.');
  if (slides === 1) out.push('"join" is for a post with more than one slide, remove it.');
  return out;
}
