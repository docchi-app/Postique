/* The page behind hidden.mjs: how much of each face in a carousel can still be seen in the finished picture. */
import { TEMPLATES } from '../../src/templates';
import { WAITING } from '../../src/templates/designs';
import { compileLive } from '../../src/engine/design/register';
import { fontsReady } from '../../src/engine/fonts';
import { studyRecs } from '../../src/engine/luma';
import { samplesOf, seqOfLength, defaultSeq, seqPages, seqText } from '../../src/engine/seq';
import { DEFAULT_TYPE } from '../../src/engine/typestyle';
import { renderFrame } from '../../src/engine/render';
import type { Img } from '../../src/engine/types';
import { FACES, allFaces, facePhotos } from './faces';

/** The app's carousels, and the designs waiting for a yes (in no list of the app). */
const ALL = [...TEMPLATES, ...compileLive(WAITING)];
const px = (c: HTMLCanvasElement) => c.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, c.width, c.height).data;
type Row = { spot: number; slide: number; photo: string; seen: number; outside: number; join: boolean };

const api = {
  fonts: fontsReady,
  ids: () => ALL.filter((t) => t.seq).map((t) => t.id),
  count: FACES.length,
  /** One turn of the test photos through one carousel. A face counts when it is at least half as tall as the photo's tallest. */
  async turn(id: string, from: number, long: number, shot: boolean) {
    const t = ALL.find((x) => x.id === id)!;
    const seq = long ? seqOfLength(t.seq!, Math.min(long, t.seq!.max)) : defaultSeq(t.seq!);
    const text = seqText(t, seq, 'en');
    await t.ready?.({});
    await t.ready?.(text);
    const input = (photos: Img[]) => ({ template: t, photos, text, accent: t.accents[0], watermark: false, type: DEFAULT_TYPE, seq }) as never;
    const photos = await facePhotos(samplesOf(t, seq).length, input, from);
    const c = document.createElement('canvas');
    [c.width, c.height] = [360 * seqPages(t.seq!, seq), 450];
    renderFrame(c, input(photos), 9);
    const plain = px(c);
    const recs = studyRecs().filter((r) => r.slot >= 0);
    const url = shot ? c.toDataURL('image/jpeg', 0.85) : '';
    const rows: Row[] = [];
    const marks: { x: number; y: number; w: number; h: number; bad: boolean }[] = [];
    for (let k = 0; k < photos.length; k++) {
      const n = (k + from) % FACES.length;
      const all = allFaces(n);
      const tall = Math.max(0, ...all.map((f) => f.h));
      const faces = all.filter((f) => f.h >= tall * 0.5);
      if (!faces.length) continue;
      const src = photos[k];
      const dyed = document.createElement('canvas');
      [dyed.width, dyed.height] = [src.w, src.h];
      const g = dyed.getContext('2d')!;
      g.drawImage(src.el, 0, 0, src.w, src.h);
      // Turned over in tone, so it shows in black and white too.
      g.globalCompositeOperation = 'difference';
      g.fillStyle = '#fff';
      for (const f of faces) g.fillRect(f.x * src.w, f.y * src.h, f.w * src.w, f.h * src.h);
      const d = document.createElement('canvas');
      [d.width, d.height] = [c.width, c.height];
      renderFrame(d, input(photos.map((p, i) => (i === k ? ({ ...p, el: dyed } as Img) : p))), 9);
      const other = px(d);
      const mine = recs.filter((r) => r.slot === k);
      for (const f of faces) {
        // A photo drawn twice counts where its face is seen best.
        let best: (Row & { m: (typeof marks)[number] }) | undefined;
        for (const r of mine) {
          const det = r.a * r.d - r.b * r.c;
          const [fx, fy, fw, fh] = [r.x + f.x * r.w, r.y + f.y * r.h, f.w * r.w, f.h * r.h];
          const at = [[fx, fy], [fx + fw, fy], [fx, fy + fh], [fx + fw, fy + fh]].map(([a, b]) => [r.a * a + r.c * b + r.e, r.b * a + r.d * b + r.f]);
          const [xs, ys] = [at.map((p) => p[0]), at.map((p) => p[1])];
          const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
          let [total, seen, box] = [0, 0, 0];
          for (let Y = Math.floor(y0); Y < y1; Y++) for (let X = Math.floor(x0); X < x1; X++) {
            const [u, v] = [(r.d * (X + 0.5 - r.e) - r.c * (Y + 0.5 - r.f)) / det, (r.a * (Y + 0.5 - r.f) - r.b * (X + 0.5 - r.e)) / det];
            if (u < fx || u > fx + fw || v < fy || v > fy + fh) continue;
            total++;
            if (u >= r.bx && u <= r.bx + r.bw && v >= r.by && v <= r.by + r.bh) box++;
            if (X < 0 || Y < 0 || X >= c.width || Y >= 450) continue;
            const i = (Y * c.width + X) * 4;
            if (Math.abs(plain[i] - other[i]) + Math.abs(plain[i + 1] - other[i + 1]) + Math.abs(plain[i + 2] - other[i + 2]) > 6) seen++;
          }
          if (!total) continue;
          const mid = (x0 + x1) / 2;
          const join = [...Array(c.width / 360 - 1)].some((_, j) => x0 + (x1 - x0) * 0.1 < (j + 1) * 360 && x1 - (x1 - x0) * 0.1 > (j + 1) * 360);
          const row = { spot: k, slide: Math.floor(mid / 360) + 1, photo: FACES[n].id, seen: seen / total, outside: 1 - box / total, join, m: { x: x0, y: y0, w: x1 - x0, h: y1 - y0, bad: false } };
          if (!best || row.seen > best.seen) best = row;
        }
        if (!best) continue;
        const { m, ...row } = best;
        rows.push(row);
        marks.push({ ...m, bad: row.seen < 0.85 });
      }
    }
    return { rows, marks, url, w: c.width };
  },
};
Object.assign(window, { api });
