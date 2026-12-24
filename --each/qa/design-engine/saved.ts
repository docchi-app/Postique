/* The page behind saved.mjs. It uses nothing newer than renderSlide, so it also runs in an older tree. */
import { compileDesign } from '../../src/engine/design/compile';
import { renderSlide } from '../../src/engine/design/slide';
import type { Design } from '../../src/engine/design/types';
import { fontsReady } from '../../src/engine/fonts';
import { renderFrame, STILL_TIME } from '../../src/engine/render';
import { defaultSeq, seqOfLength, seqPages, seqText, samplesOf } from '../../src/engine/seq';
import { loadSample, sampleImg } from '../../src/engine/samples';
import type { Img } from '../../src/engine/types';
import { DEFAULT_TYPE } from '../../src/engine/typestyle';

export type How = { bodies?: number; one?: boolean; shape?: 'wide' | 'tall'; words?: string; motion?: string };

/** A photo far from 3:4, with stripes near its ends so a stretch or a wrong cut shows in a picture. */
function odd(i: number, shape: 'wide' | 'tall'): Img {
  const c = document.createElement('canvas');
  [c.width, c.height] = shape === 'wide' ? [4000, 500] : [500, 4000];
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, c.width, c.height);
  grad.addColorStop(0, `hsl(${(i * 47) % 360} 60% 35%)`);
  grad.addColorStop(1, `hsl(${(i * 47 + 90) % 360} 60% 70%)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = 'white';
  g.lineWidth = 12;
  for (let q = 250; q < 4000; q += 500) {
    g.beginPath();
    g.arc(shape === 'wide' ? q : 250, shape === 'wide' ? 250 : q, 150, 0, 7);
    g.stroke();
  }
  return { el: c, w: c.width, h: c.height };
}
async function inputOf(d: Design, how: How) {
  const t = compileDesign(d);
  const seq = how.bodies ? seqOfLength(t.seq!, how.bodies) : defaultSeq(t.seq!);
  const ids = samplesOf(t, seq).map((s, _, all) => (how.one ? all[0] : s));
  await Promise.all(ids.map((s) => loadSample(s, 'full', true)));
  const text = seqText(t, seq, 'en');
  if (how.words) for (const k of Object.keys(text)) text[k] = how.words;
  const photos = ids.map((s, i) => (how.shape ? odd(how.one ? 0 : i, how.shape) : sampleImg(s, 'full')));
  const type = how.motion ? { ...DEFAULT_TYPE, motion: how.motion } : DEFAULT_TYPE;
  return { n: seqPages(t.seq!, seq), input: { template: t, photos, text, accent: t.accents[0], watermark: false, type, seq } as never };
}
const px = (c: HTMLCanvasElement) => c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
async function hash(c: HTMLCanvasElement) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', px(c)));
  return [...h].slice(0, 8).map((b) => b.toString(16).padStart(2, '0')).join('');
}
const canvas = (w: number, h: number) => Object.assign(document.createElement('canvas'), { width: w, height: h });

const api = {
  fonts: fontsReady,
  /** Pixels per slide that differ between the moment a picture is saved and long after everything has settled. */
  async settled(d: Design, how: How) {
    const { n, input } = await inputOf(d, how);
    const [a, b] = [canvas(360, 450), canvas(360, 450)];
    return Array.from({ length: n }, (_, i) => {
      renderFrame(a, input, STILL_TIME, { x: i * 360, w: 360 });
      renderFrame(b, input, 9, { x: i * 360, w: 360 });
      const [A, B] = [px(a), px(b)];
      let bad = 0;
      for (let q = 0; q < A.length; q += 4) if (A[q] !== B[q] || A[q + 1] !== B[q + 1] || A[q + 2] !== B[q + 2]) bad++;
      return bad;
    });
  },
  /** Every slide as it is saved (2160 × 2700): a hash each, the time, and the most memory of slide canvases held beside the saved one. */
  async save(d: Design, how: How) {
    const { n, input } = await inputOf(d, how);
    const c = canvas(2160, 2700);
    renderSlide(c, input, 0); // warm up
    px(c);
    const made: HTMLCanvasElement[] = [];
    const real = document.createElement.bind(document);
    let mb = 0;
    const note = () => (mb = Math.max(mb, made.filter((m) => m.height === 2700).reduce((s, m) => s + (m.width * m.height * 4) / 1e6, 0)));
    const draw = CanvasRenderingContext2D.prototype.drawImage;
    document.createElement = ((tag: string) => {
      const el = real(tag);
      if (tag === 'canvas') made.push(el as HTMLCanvasElement);
      return el;
    }) as never;
    CanvasRenderingContext2D.prototype.drawImage = function (this: CanvasRenderingContext2D, ...a: unknown[]) {
      note();
      return (draw as never as (...a: unknown[]) => void).apply(this, a);
    } as never;
    const hashes: string[] = [];
    let ms = 0;
    for (let i = 0; i < n; i++) {
      const from = performance.now();
      renderSlide(c, input, i);
      c.getContext('2d')!.getImageData(0, 0, 1, 1);
      ms += performance.now() - from;
      hashes.push(await hash(c));
    }
    document.createElement = real as never;
    CanvasRenderingContext2D.prototype.drawImage = draw;
    const left = made.filter((m) => m.height === 2700).reduce((s, m) => s + (m.width * m.height * 4) / 1e6, 0);
    return { hashes, ms: Math.round(ms), mb: Math.round(mb), left: Math.round(left) };
  },
  /** Saving the whole post as the app does it, drawn and made into JPEG files, in ms. */
  async saveTime(d: Design, how: How) {
    const { n, input } = await inputOf(d, how);
    const c = canvas(2160, 2700);
    renderSlide(c, input, 0); // warm up
    px(c);
    const from = performance.now();
    for (let i = 0; i < n; i++) {
      renderSlide(c, input, i);
      await new Promise((done) => c.toBlob(done, 'image/jpeg', 0.97));
    }
    return performance.now() - from;
  },
  async picture(d: Design, how: How) {
    const { n, input } = await inputOf(d, how);
    const c = canvas(360 * n, 450);
    renderFrame(c, input, STILL_TIME);
    return c.toDataURL('image/jpeg', 0.85);
  },
};
Object.assign(window, { api });
