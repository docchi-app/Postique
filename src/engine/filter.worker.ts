/*
 * Colour filters off the main thread. The page sends each photo once ("src"), then only the 4×5 colour matrix for every slider
 * step ("run"); the answer is a finished ImageBitmap. The maths is the same loop as applyFilter() in photo.ts, so colours match.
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
      const px = data.data;
      const m = d.m;
      for (let i = 0; i < px.length; i += 4) {
        const r = px[i];
        const gg = px[i + 1];
        const b = px[i + 2];
        px[i] = m[0] * r + m[1] * gg + m[2] * b + m[4];
        px[i + 1] = m[5] * r + m[6] * gg + m[7] * b + m[9];
        px[i + 2] = m[10] * r + m[11] * gg + m[12] * b + m[14];
      }
      g.putImageData(data, 0, 0);
      const out = canvas.transferToImageBitmap();
      post.postMessage({ job: d.job, bmp: out }, [out]);
    } catch (err) {
      post.postMessage({ job: d.job, error: String(err) });
    }
  }
};
