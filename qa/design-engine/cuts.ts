/*
 * Which faces does a design cut? The page behind cuts.mjs. Every face of the faces set is looked for on the drawn strip.
 * What shows of a photo is found by drawing the strip with that photo green, then red: the pixels that change are the photo.
 * So a print's edge, the end of the post and anything lying on top are all seen as they are painted, whatever the engine meant.
 */
import { compileDesign } from '../../src/engine/design/compile';
import type { Design } from '../../src/engine/design/types';
import { studyRecs } from '../../src/engine/luma';
import { renderFrame } from '../../src/engine/render';
import type { Face, Img } from '../../src/engine/types';
import { FACES, allFaces } from './faces';
import { draw } from './show.ts';

export type Cut = { photo: string; face: number; known: boolean; /** Among the faces the finder is sure of. */ sure: boolean; how: 'join' | 'edge' | 'end' | 'under'; slides: string; part: number; /** Through the eyes, nose or mouth. */ core: boolean; w: number; note: string };
const G = 24;

export async function cuts(d: Design, k = 1, seq?: never): Promise<{ faces: number; cut: Cut[] }> {
  const { c, n, input } = await draw(compileDesign(d), 'faces', k, seq, undefined, true);
  const recs = studyRecs().filter((r) => r.slot >= 0);
  const photos = input.photos as Img[];
  const px = () => c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
  const flat = (im: Img, col: string): Img => {
    const e = document.createElement('canvas');
    [e.width, e.height] = [im.w, im.h];
    const g = e.getContext('2d')!;
    g.fillStyle = col;
    g.fillRect(0, 0, im.w, im.h);
    return { ...im, el: e };
  };
  const masks = photos.map((im, i) => {
    const one = (col: string) => {
      renderFrame(c, { ...input, photos: photos.map((p, j) => (j === i ? flat(im, col) : p)) } as never, 9);
      return px();
    };
    const [a, b] = [one('#fff'), one('#000')];
    const m = new Uint8Array(c.width * c.height);
    for (let q = 0; q < m.length; q++) m[q] = Math.abs(a[q * 4 + 1] - b[q * 4 + 1]) > 60 ? 1 : 0;
    return m;
  });
  const out: Cut[] = [];
  let faces = 0;
  const done = new Set<number>();
  for (const r of recs) {
    if (done.has(r.slot)) continue;
    done.add(r.slot);
    const at = r.slot % FACES.length;
    const list = allFaces(at);
    const tall = Math.max(0, ...list.map((f) => f.h));
    list.forEach((f, fi) => {
      if (f.h < tall * 0.4) return;
      faces++;
      const loss = { edge: 0, end: 0, under: 0 };
      const core = { edge: 0, end: 0, under: 0 };
      const on = new Map<number, number>();
      const mid = new Map<number, number>();
      let [x0, x1] = [1e9, -1e9];
      for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
        const [fu, fv] = [(i + 0.5) / G, (j + 0.5) / G];
        // Eyes, nose and mouth lie in the middle of the box.
        const eye = fu > 0.15 && fu < 0.85 && fv > 0.15 && fv < 0.9;
        const [X, Y] = [r.x + (f.x + f.w * fu) * r.w, r.y + (f.y + f.h * fv) * r.h];
        const [sx, sy] = [r.a * X + r.c * Y + r.e, r.b * X + r.d * Y + r.f].map((v) => v / 1);
        [x0, x1] = [Math.min(x0, sx), Math.max(x1, sx)];
        const [ix, iy] = [Math.floor(sx * k), Math.floor(sy * k)];
        const why = X < r.bx || X > r.bx + r.bw || Y < r.by || Y > r.by + r.bh ? 'edge' : ix < 0 || iy < 0 || ix >= c.width || iy >= c.height ? 'end' : !masks[r.slot][iy * c.width + ix] ? 'under' : null;
        if (why) { loss[why]++; if (eye) core[why]++; continue; }
        const s = Math.floor(sx / 360) + 1;
        on.set(s, (on.get(s) ?? 0) + 1);
        if (eye) mid.set(s, (mid.get(s) ?? 0) + 1);
      }
      const seen = [...on.values()].reduce((a, b) => a + b, 0);
      const box = r.a * r.bx + r.c * (r.by + r.bh / 2) + r.e;
      const slides = on.size ? [...on.keys()].sort().join('/') : `${Math.max(1, Math.min(n, Math.floor((box + (r.a * r.bw) / 2) / 360) + 1))}`;
      const info = photos[r.slot].info!;
      const has = (l: Face[]) => l.some((q) => Math.abs(q.x + q.w / 2 - f.x - f.w / 2) < f.w / 2 && Math.abs(q.y + q.h / 2 - f.y - f.h / 2) < f.h / 2);
      const sure = has(info.faces);
      const known = sure || has(info.maybe ?? []);
      const base = { photo: FACES[at].id, face: fi, known, sure, slides, w: Math.round(x1 - x0), note: `${info.kind}, box ${Math.round(r.bw)}x${Math.round(r.bh)}, zoom ${r.joinZ}` };
      if (seen && on.size > 1) {
        const less = seen - Math.max(...on.values());
        const m = [...mid.values()];
        if (less / seen > 0.02) out.push({ ...base, how: 'join', part: less / seen, core: m.length > 1 });
      }
      for (const how of ['edge', 'end', 'under'] as const) if (loss[how] / (G * G) > 0.04) out.push({ ...base, how, part: loss[how] / (G * G), core: core[how] > 6 });
    });
  }
  return { faces, cut: out };
}
