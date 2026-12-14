import { applyMatrix } from './matrix';

/*
 * Colour filters off the main thread. The page sends each photo once ("src"), then only the 4×5 colour matrix for every slider
 * step ("run"); the answer is a finished ImageBitmap. The maths is applyMatrix(), the same function applyFilter() in photo.ts uses, so colours match.
 */
type In =
  | { t: 'src'; id: number; bmp: ImageBitmap }
  | { t: 'run'; job: number; id: number; m: number[] }
  | { t: 'drop'; id: number };

const srcs = new Map<number, ImageBitmap>();
const post = self as unknown as { postMessage(m: unknown, t?: Transferable[]): void };
let canvas: OffscreenCanvas | null = null;
let g: OffscreenCanvasRenderingContext2D | null = null;

self.onmessage = (e: MessageEvent<In>) => {
  const d = e.data;
  if (d.t === 'src') {
    srcs.set(d.id, d.bmp);
  } else if (d.t === 'drop') {
    srcs.get(d.id)?.close();
    srcs.delete(d.id);
  } else {
    const bmp = srcs.get(d.id);
    if (!bmp) {
      post.postMessage({ job: d.job, error: 'no source' });
      return;
    }
    try {
      const { width: w, height: h } = bmp;
      if (!canvas || canvas.width !== w || canvas.height !== h || !g) {
        canvas = new OffscreenCanvas(w, h);
        g = canvas.getContext('2d', { willReadFrequently: true });
      }
      if (!g) throw new Error('no 2d context');
      g.drawImage(bmp, 0, 0);
      const data = g.getImageData(0, 0, w, h);
      applyMatrix(data.data, d.m);
      g.putImageData(data, 0, 0);
      // Half and quarter size copies come along, so the page never has to shrink the picture itself (resize.ts seed()).
      const rungs: ImageBitmap[] = [];
      let from: CanvasImageSource = canvas;
      let rw = w;
      let rh = h;
      while (Math.max(rw, rh) >= 640 && rungs.length < 2) {
        rw = Math.round(rw / 2);
        rh = Math.round(rh / 2);
        const c = new OffscreenCanvas(rw, rh);
        const cg = c.getContext('2d')!;
        cg.imageSmoothingQuality = 'high';
        cg.drawImage(from, 0, 0, rw, rh);
        const bm = c.transferToImageBitmap();
        rungs.push(bm);
        from = bm;
      }
      const out = canvas.transferToImageBitmap();
      post.postMessage({ job: d.job, bmp: out, rungs }, [out, ...rungs]);
    } catch (err) {
      post.postMessage({ job: d.job, error: String(err) });
    }
  }
};
