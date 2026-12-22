import type { Img } from './types';

/*
 * An empty spot in a saved file. Sample photos never reach a file, so a spot the person has not filled gets a
 * quiet stand-in made from their own pictures: a heavily blurred copy of the nearest photo they added, darkened a
 * little, so it feels like part of the same set and nobody else's picture appears. On a light (paper) design a
 * dark patch would look like a hole, so the blur is washed toward paper instead. With no photo to copy from, the
 * template's accent colour, softened toward paper, is used.
 */

/** The nearest filled spot to `slot` (ties go to the earlier one), or -1 when none is filled. */
export function nearestFilled(slot: number, filled: readonly boolean[]): number {
  for (let d = 0; d < filled.length; d++) {
    if (filled[slot - d]) return slot - d;
    if (filled[slot + d]) return slot + d;
  }
  return -1;
}

const SIDE = 360;

function mix(hex: string, into: [number, number, number], k: number): string {
  const m = /^#([0-9a-f]{6})/i.exec(hex);
  const v = m ? parseInt(m[1], 16) : 0x888888;
  const c = [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  return `rgb(${c.map((x, i) => Math.round(x * (1 - k) + into[i] * k)).join(',')})`;
}

/**
 * A stand-in picture for an empty spot. `from` is the nearest photo the person added (already filtered); it is only
 * read, never kept. Returns a small canvas picture with the same shape as `from`, or a flat colour one.
 */
export function neutralImg(from: Img | null, light: boolean, accent: string): Img {
  const c = document.createElement('canvas');
  const g = c.getContext('2d')!;
  if (!from) {
    c.width = c.height = 4;
    // Paper with a wash of the accent: calm, and clearly a placeholder-free design choice rather than a hole.
    g.fillStyle = mix(accent, [239, 235, 227], 0.62);
    g.fillRect(0, 0, 4, 4);
    return { el: c, w: 4, h: 4, fill: true };
  }
  const k = SIDE / Math.max(from.w, from.h);
  c.width = Math.max(8, Math.round(from.w * k));
  c.height = Math.max(8, Math.round(from.h * k));
  // Drawn tiny, then stretched back, twice: a smooth blur in every browser (canvas filters are not reliable in Safari).
  const tiny = document.createElement('canvas');
  tiny.width = Math.max(2, Math.round(c.width / 28));
  tiny.height = Math.max(2, Math.round(c.height / 28));
  const t = tiny.getContext('2d')!;
  t.imageSmoothingQuality = 'high';
  t.drawImage(from.el, 0, 0, tiny.width, tiny.height);
  g.imageSmoothingQuality = 'high';
  g.drawImage(tiny, 0, 0, c.width, c.height);
  g.fillStyle = light ? 'rgba(239,235,227,0.6)' : 'rgba(0,0,0,0.32)';
  g.fillRect(0, 0, c.width, c.height);
  tiny.width = 0;
  return { el: c, w: c.width, h: c.height, fill: true };
}
