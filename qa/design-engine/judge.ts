/* STUDY, throwaway: measures any carousel from what was drawn (photo boxes + a 45 px copy of each slide). Works on hand-made designs too. */
import { studyRecs } from '../../src/engine/luma';
import { inShape } from '../../src/engine/shapes';
const W = 36, H = 45;
export function judge(canvas: HTMLCanvasElement, n: number, k: number) {
  const recs = studyRecs().filter((r) => r.slot >= 0);
  const c = document.createElement('canvas'); c.width = W * n; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingQuality = 'high'; g.drawImage(canvas, 0, 0, c.width, H);
  const px = g.getImageData(0, 0, c.width, H).data;
  // photo mask, by cell, from the rotated boxes
  const mask = new Int16Array(W * n * H).fill(-1);
  let cut = 0, onJoin = 0; const joins = new Set<number>();
  recs.forEach((r) => {
    const det = r.a * r.d - r.b * r.c;
    for (let y = 0; y < H; y++) for (let x = 0; x < W * n; x++) {
      const X = (x + 0.5) * 10 * k - r.e, Y = (y + 0.5) * 10 * k - r.f;
      const u = (r.d * X - r.c * Y) / det, v = (-r.b * X + r.a * Y) / det;
      if (inShape(r.shape, (u - r.bx) / r.bw, (v - r.by) / r.bh)) mask[y * W * n + x] = r.slot;
    }
    const xs = [r.bx, r.bx + r.bw].flatMap((x) => [r.by, r.by + r.bh].map((y) => (r.a * x + r.c * y + r.e) / k));
    const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
    for (let j = 1; j < n; j++) if (x0 < j * 360 - 12 && x1 > j * 360 + 12) joins.add(j);
    const f = (r.img as { sample?: { focus?: { x: number; y: number } } }).sample?.focus;
    if (!f) return;
    const [fx, fy] = [r.x + f.x * r.w, r.y + f.y * r.h];
    if (fx < r.bx + r.bw * 0.04 || fx > r.bx + r.bw * 0.96 || fy < r.by + r.bh * 0.04 || fy > r.by + r.bh * 0.96) cut++;
    const sx = (r.a * fx + r.c * fy + r.e) / k;
    if (x1 - x0 > 60) for (let j = 1; j < n; j++) if (Math.abs(sx - j * 360) < 14) onJoin++;
  });
  const cover: number[] = [], flat: number[] = [], sat: number[] = [];
  const M = (s: number, x: number, y: number) => (mask[y * W * n + s * W + x] >= 0 ? 1 : 0);
  for (let s = 0; s < n; s++) {
    let m = 0, dead = 0, st = 0;
    const run = new Int16Array(W);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = (y * W * n + s * W + x) * 4, on = M(s, x, y);
        m += on; run[x] = on ? 0 : run[x] + 1;
        if (!on) st += (Math.max(px[i], px[i + 1], px[i + 2]) - Math.min(px[i], px[i + 1], px[i + 2])) / 255;
      }
      for (let x = 0; x < W; x++) { let h = run[x]; for (let z = x; z < W && h; z++) { h = Math.min(h, run[z]); dead = Math.max(dead, h * (z - x + 1)); } }
    }
    cover.push(m / (W * H)); flat.push(dead / (W * H)); sat.push(st / Math.max(1, W * H - m));
  }
  // lookalike: how much two slides' photo outlines and tones differ (0 = same)
  const diff = (a: number, b: number) => { let d = 0; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const e = (s: number) => { const o = mask[y * W * n + s * W + x]; return o !== mask[y * W * n + s * W + x + 1] || o !== mask[(y + 1) * W * n + s * W + x] ? 1 : 0; }; d += e(a) !== e(b) ? 1 : 0; d += M(a, x, y) !== M(b, x, y) ? 1 : 0; } return d / (W * H); };
  let near = 9; for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) near = Math.min(near, diff(a, b));
  const r2 = (x: number) => Math.round(x * 100) / 100;
  return { n, photos: new Set(recs.map((r) => r.slot)).size, spread: r2(Math.max(...cover) - Math.min(...cover)), big: r2(Math.max(...cover)), joined: r2(joins.size / (n - 1)), dead: r2(Math.max(...flat)), near: r2(near), sat: r2(Math.max(...sat)), cut, onJoin };
}
