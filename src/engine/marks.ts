import { slotCorner } from './luma';

/*
 * The amber "may look soft" dot on a photo's spot in the preview. Preview only: `renderFrame` draws it
 * when the editor asks, and it is never part of a saved file. The positions are kept so a tap on a dot
 * can be told from a tap on the photo under it.
 */

const AMBER = '#FFB020';
/** Radius of a dot in CSS pixels, and how far a tap may miss it. */
const R = 10;
const HIT = 17;

type Hit = { slot: number; x: number; y: number; r: number };
const hits: Hit[] = [];
const pt = { x: 0, y: 0 };

/** Draws a dot at the top-right corner of every listed slot. `dpr` is device pixels per CSS pixel. */
export function drawMarks(ctx: CanvasRenderingContext2D, slots: number[], dpr: number) {
  hits.length = 0;
  if (!slots.length) return;
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (const slot of slots) {
    if (!slotCorner(slot, pt)) continue;
    const r = R * dpr;
    const inset = r + 4 * dpr;
    // Keep the dot on its photo's corner, inside the canvas.
    const x = pt.x - inset;
    const y = pt.y + inset;
    if (x < 0 || y < 0 || x > W || y > H) continue;
    hits.push({ slot, x, y, r: HIT * dpr });
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = AMBER;
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 6 * dpr;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#1A1200';
    ctx.font = `800 ${Math.round(14 * dpr)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', x, y + 0.5 * dpr);
  }
  ctx.restore();
}

/** Which marked slot is under this canvas pixel, or -1. */
export function markAt(px: number, py: number) {
  for (let i = hits.length - 1; i >= 0; i--) {
    const h = hits[i];
    if (Math.hypot(px - h.x, py - h.y) <= h.r) return h.slot;
  }
  return -1;
}

/** Forgets the dots (the editor stopped asking for them). */
export function clearMarks() {
  hits.length = 0;
}
