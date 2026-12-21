/*
 * Plugin `motifLine` (factory F2, Festival): a festival motif as ONE accent line (2 px, jharokha arch / diya / kite), drawn in the box.
 * args: { motif: 'jharokha' | 'diya' | 'kite', w?: line width px (default 2) }
 * Still = the whole line. In a motion video (rt.mo) the line draws itself over 1.2 s (the `draw` signature move; F5 registers the move for parts, this
 * plugin only reads the clip clock). It is a line, not text: the 26 px floor does not apply.
 */
import type { Rt } from '../../engine/doc/draw';
import type { PBox } from '../../engine/doc/types';
import { registerPlugin } from './index';

/** Paths on a 100×100 grid. */
const PATHS: Record<string, string> = {
  jharokha: 'M10 100 V40 Q10 12 50 4 Q90 12 90 40 V100 M22 100 V44 Q22 22 50 15 Q78 22 78 44 V100 M38 38 Q50 28 62 38 M50 4 V-4',
  diya: 'M12 62 Q50 108 88 62 Z M50 56 Q36 40 50 12 Q64 40 50 56 Z M30 72 Q50 84 70 72',
  kite: 'M50 2 L88 40 L50 78 L12 40 Z M50 2 V78 M12 40 H88 M50 78 Q42 88 50 94 Q58 100 50 106',
};

/** `run: true` (SHOULD 6): the motif repeats along the box's full width as ONE continuous 2-3 px line (a garland), so the draw reads at phone size. */
function runPath(motif: string, w: number, h: number): string {
  const u = 72;
  const n = Math.max(1, Math.round(w / u));
  const s = w / n;
  let d = `M0 ${h}`;
  for (let i = 0; i < n; i++) {
    const x = i * s;
    if (motif === 'kite') d += ` L${x + s / 2} 2 L${x + s} ${h}`;
    else if (motif === 'diya') d += ` Q${x + s / 2} ${h * 1.9} ${x + s} ${h}`;
    else d += ` V${h * 0.45} Q${x} 2 ${x + s / 2} 2 Q${x + s} 2 ${x + s} ${h * 0.45} V${h}`;
  }
  return d;
}

function motifLine(rt: Rt, box: PBox, a: Record<string, string | number | boolean>) {
  if (a.run === true) return motifRun(rt, box, a);
  const d = PATHS[String(a.motif)] ?? PATHS.jharokha;
  const { ctx } = rt.cx;
  const k = Math.min(box.w, box.h) / 100;
  ctx.translate(box.x + (box.w - 100 * k) / 2, box.y + (box.h - 100 * k) / 2);
  ctx.scale(k, k);
  ctx.strokeStyle = rt.th.acc;
  ctx.lineWidth = (typeof a.w === 'number' ? a.w : 2) / k;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (rt.mo) {
    const p = Math.min(1, Math.max(0, rt.mo.lt / 1.2));
    const len = 700; // above the longest path, so the dash never wraps
    ctx.setLineDash([len, len]);
    ctx.lineDashOffset = len * (1 - p);
  }
  ctx.stroke(new Path2D(d));
}
function motifRun(rt: Rt, box: PBox, a: Record<string, string | number | boolean>) {
  const { ctx } = rt.cx;
  ctx.translate(box.x, box.y);
  ctx.strokeStyle = rt.th.acc;
  ctx.lineWidth = typeof a.w === 'number' ? a.w : 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (rt.mo) {
    const p = Math.min(1, Math.max(0, rt.mo.lt / 1.2));
    const len = box.w * 4; // above the path length, so the dash never wraps
    ctx.setLineDash([len, len]);
    ctx.lineDashOffset = len * (1 - p);
  }
  ctx.stroke(new Path2D(runPath(String(a.motif), box.w, box.h)));
}
registerPlugin('motifLine', motifLine);
