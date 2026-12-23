/* What judge.mjs measures on a drawn design. Marks: docs/team/features/design-composer-spec.md, section 2. */
import { compileDesign } from '../../src/engine/design/compile';
import type { Design } from '../../src/engine/design/types';
import { studyRecs } from '../../src/engine/luma';
import { FACES, allFaces } from './faces';
import { draw } from './show';

const [W, H] = [36, 45];
type Rec = ReturnType<typeof studyRecs>[number];
/** The upright box, in strip units, round a box given in the photo's own units. */
function onStrip(r: Rec, x: number, y: number, w: number, h: number) {
  const at = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(([a, b]) => [r.a * a + r.c * b + r.e, r.b * a + r.d * b + r.f]);
  const [xs, ys] = [at.map((p) => p[0]), at.map((p) => p[1])];
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}
const pc = (v: number) => Math.round(v * 100) + '%';

export async function shapeFaults(d: Design): Promise<string[]> {
  const { n } = await draw(compileDesign(d), 'en', 1);
  const recs = studyRecs().filter((r) => r.slot >= 0);
  const out: string[] = [];
  const mask = new Int16Array(W * n * H).fill(-1);
  const joins = new Set<number>();
  recs.forEach((r, k) => {
    const det = r.a * r.d - r.b * r.c;
    for (let y = 0; y < H; y++) for (let x = 0; x < W * n; x++) {
      const [X, Y] = [(x + 0.5) * 10 - r.e, (y + 0.5) * 10 - r.f];
      const [u, v] = [(r.d * X - r.c * Y) / det, (r.a * Y - r.b * X) / det];
      if (u >= r.bx && u <= r.bx + r.bw && v >= r.by && v <= r.by + r.bh) mask[y * W * n + x] = k;
    }
    const b = onStrip(r, r.bx, r.by, r.bw, r.bh);
    for (let j = 1; j < n; j++) if (b.x0 < j * 360 - 12 && b.x1 > j * 360 + 12) joins.add(j);
    const thin = Math.min(r.bw, r.bh) / Math.max(r.bw, r.bh);
    if (thin < 0.28) out.push(`Sliver crop: slide ${Math.floor((b.x0 + b.x1) / 720) + 1} has a photo spot too thin for a photo (${thin.toFixed(2)}, at least 0.28).`);
  });
  const M = (s: number, x: number, y: number) => mask[y * W * n + s * W + x];
  let big = 0;
  for (let s = 0; s < n; s++) {
    let [on, dead] = [0, 0];
    const run = new Int16Array(W);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) { const p = M(s, x, y) >= 0; on += p ? 1 : 0; run[x] = p ? 0 : run[x] + 1; }
      for (let x = 0; x < W; x++) for (let z = x, h = run[x]; z < W && h; z++) { h = Math.min(h, run[z]); dead = Math.max(dead, h * (z - x + 1)); }
    }
    big = Math.max(big, on / (W * H));
    if (dead / (W * H) > 0.85) out.push(`Dead slide: ${pc(dead / (W * H))} of slide ${s + 1} is one empty area with no photo (at most 85%).`);
  }
  if (big < 0.4) out.push(`Nothing big: photos cover at most ${pc(big)} of any slide (at least 40% on one).`);
  if (n > 1 && !joins.size) out.push('No reason to swipe: no photo crosses a join.');
  return out;
}

export async function faceFaults(d: Design): Promise<string[]> {
  const t = compileDesign(d);
  const { c, n } = await draw(t, 'faces', 1);
  const recs = studyRecs().filter((r) => r.slot >= 0);
  const bare = (await draw(t, 'faces', 1, undefined, undefined, true)).c;
  const px = (q: HTMLCanvasElement) => q.getContext('2d')!.getImageData(0, 0, q.width, q.height).data;
  const [A, B] = [px(c), px(bare)];
  const letter = (x: number, y: number) => { const i = (y * c.width + x) * 4; return Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 90; };
  const out = new Set<string>();
  for (const r of recs) {
    const i = r.slot % FACES.length;
    const faces = allFaces(i);
    const tall = Math.max(0, ...faces.map((f) => f.h));
    for (const f of faces.filter((q) => q.h >= tall * 0.5)) {
      const [x, y, w, h] = [r.x + f.x * r.w, r.y + f.y * r.h, f.w * r.w, f.h * r.h];
      const [vx, vy] = [Math.max(x, r.bx), Math.max(y, r.by)];
      const [vw, vh] = [Math.max(0, Math.min(x + w, r.bx + r.bw) - vx), Math.max(0, Math.min(y + h, r.by + r.bh) - vy)];
      const spot = onStrip(r, r.bx, r.by, r.bw, r.bh);
      const slide = (v: number) => Math.max(1, Math.min(n, Math.floor(v / 360) + 1));
      const gone = 1 - (vw * vh) / (w * h);
      if (gone > 0.1) out.add(`Cut face: slide ${slide((spot.x0 + spot.x1) / 2)}, ${pc(gone)} of a face in "${FACES[i].id}" is outside its photo spot (at most 10%).`);
      if (!vw || !vh) continue;
      const b = onStrip(r, vx, vy, vw, vh);
      for (let j = 1; j < n; j++) if (b.x0 - 10 < j * 360 && b.x1 + 10 > j * 360) out.add(`Face on a join: a face in "${FACES[i].id}" lies on or within 10 units of the join of slides ${j} and ${j + 1}.`);
      let hit = 0;
      for (let Y = Math.max(0, Math.floor(b.y0)); Y < Math.min(450, b.y1); Y++) for (let X = Math.max(0, Math.floor(b.x0)); X < Math.min(c.width, b.x1); X++) hit += letter(X, Y) ? 1 : 0;
      if (hit > 4) out.add(`Word on a face: slide ${slide((b.x0 + b.x1) / 2)}, letters cover a face in "${FACES[i].id}".`);
    }
  }
  return [...out];
}
