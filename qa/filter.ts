/*
 * A page qa/filter.mjs drives: are the worker's filtered photos the same colours as applyFilter() (the saved-file path)?
 * Compares pixels of the two for real sample photos, and then of a whole template frame drawn with each. Not part of the app.
 */
import { applyFilter, FILTERS, type FilterId } from '../src/engine/photo';
import { filterBitmap } from '../src/engine/filterAsync';
import { renderFrame, STILL_TIME } from '../src/engine/render';
import { TEMPLATES } from '../src/templates';
import { fontsReady } from '../src/engine/fonts';
import { designSize, type Img } from '../src/engine/types';
import { SAMPLE_LIST } from '../src/engine/samples.data';

async function photo(file: string): Promise<Img> {
  const bmp = await createImageBitmap(await (await fetch(`/samples/full/${file}.jpg`)).blob());
  const c = document.createElement('canvas');
  c.width = bmp.width;
  c.height = bmp.height;
  c.getContext('2d')!.drawImage(bmp, 0, 0);
  return { el: c, w: c.width, h: c.height };
}

function pixels(src: CanvasImageSource, w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(src, 0, 0);
  return g.getImageData(0, 0, w, h).data;
}

function diff(a: Uint8ClampedArray, b: Uint8ClampedArray) {
  let max = 0;
  let over1 = 0;
  for (let i = 0; i < a.length; i++) {
    const d = Math.abs(a[i] - b[i]);
    if (d > max) max = d;
    if (d > 1) over1++;
  }
  return { max, over1, of: a.length };
}

const fq = {
  async photos(count = 3) {
    await fontsReady();
    const imgs = await Promise.all(SAMPLE_LIST.slice(0, count).map((d) => photo(d.file)));
    const rows: { filter: string; strength: number; photo: number; max: number; over1: number }[] = [];
    for (const [pi, img] of imgs.entries())
      for (const f of FILTERS.filter((f) => f.id !== 'original'))
        for (const strength of [30, 70, 100]) {
          const sync = applyFilter(img, f.id, strength);
          const bmp = await filterBitmap(img, f.id, strength);
          const d = diff(pixels(sync.el, img.w, img.h), pixels(bmp.el, img.w, img.h));
          rows.push({ filter: f.id, strength, photo: pi, max: d.max, over1: d.over1 });
        }
    return { rows, max: Math.max(...rows.map((r) => r.max)), over1: rows.reduce((n, r) => n + r.over1, 0) };
  },
  /** A whole frame of each template, drawn with filtered photos from each path. */
  async frames(ids = ['bento', 'catalogue', 'dumpgrid'], filter: FilterId = 'warm', strength = 70) {
    await fontsReady();
    const imgs = await Promise.all(SAMPLE_LIST.slice(0, 8).map((d) => photo(d.file)));
    const out: { id: string; max: number; over1: number }[] = [];
    for (const id of ids) {
      const tpl = TEMPLATES.find((t) => t.id === id);
      if (!tpl) continue;
      const base = Array.from({ length: tpl.slots }, (_, i) => imgs[i % imgs.length]);
      const syncPhotos = base.map((i) => applyFilter(i, filter, strength));
      const bmpPhotos = await Promise.all(base.map((i) => filterBitmap(i, filter, strength)));
      const d = designSize(tpl);
      const w = 540;
      const h = Math.round((w * d.h) / d.w);
      const draw = (photos: Img[]) => {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        renderFrame(c, { template: tpl, photos, text: Object.fromEntries(tpl.fields.map((f) => [f.key, f.value])), accent: tpl.accents[0], watermark: false }, STILL_TIME);
        return c.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, w, h).data;
      };
      const r = diff(draw(syncPhotos), draw(bmpPhotos));
      out.push({ id, max: r.max, over1: r.over1 });
    }
    return out;
  },
};
(window as unknown as { fq: typeof fq }).fq = fq;
