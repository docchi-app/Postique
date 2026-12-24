/* The page behind show.mjs: draws a design, or an old template, as one long strip. */
import { compileDesign } from '../../src/engine/design/compile';
import { expand, layLoose, layWord } from '../../src/engine/design/parts';
import type { Design, WordPart } from '../../src/engine/design/types';
import { fontsReady } from '../../src/engine/fonts';
import { renderFrame } from '../../src/engine/render';
import { renderSlide } from '../../src/engine/design/slide';
import { defaultSeq, seqOfLength, seqPages, seqText, samplesOf } from '../../src/engine/seq';
import { SAMPLES, loadSample, sampleImg } from '../../src/engine/samples';
import type { Img, PhotoInfo, SeqSlide, Template } from '../../src/engine/types';
import { DEFAULT_TYPE } from '../../src/engine/typestyle';
import { loadFile } from '../../src/engine/photo';
import { analyse, refineFaces } from '../../src/engine/focus';
import { cuts } from './cuts.ts';
import { drags } from './drag.ts';
import { paper } from './paper.ts';
import { facePhotos, findAll } from './faces';
import { judge, wouldFail } from './faults';

export type Set = 'en' | 'hindi' | 'plain' | 'faces';
/** Samples whose people stand far apart and off the middle: where the middle between them is (share of the width), so a plain photo has all of them in it. */
const BOTH: Record<string, number> = { 'shore-hands': 0.665 };
/** A sample made to look like an ordinary phone photo: upright 3:4 or wide 4:3, off-centre, flat, a little yellow, noisy. No crop help comes with it (`plainFound` runs the finder). */
function plain(id: string, i: number): Img {
  const src = sampleImg(id, 'full');
  const [w, h] = i % 2 ? [1200, 900] : [900, 1200];
  const c = document.createElement('canvas');
  [c.width, c.height] = [w, h];
  const g = c.getContext('2d', { willReadFrequently: true })!;
  const s = Math.max(w / src.w, h / src.h) * 1.04;
  const f = SAMPLES[id].focus;
  // A wide photo from a tall sample keeps its top: nobody frames a photo without the heads. Where the sample's own point (a head, often) would end up at the foot or below, the frame moves down to it.
  const tall = src.h > src.w && w > h;
  // This one has its people low in a very wide frame, with dark garden over them: at its own point the window would hold no face.
  const aim = id === 'night-toast' ? { x: 0.98, y: 1 } : f;
  const at = (room: number, k: number) => -Math.max(0, Math.min(room, room * k + (i % 3 - 1) * 40));
  const left = BOTH[id] === undefined ? at(src.w * s - w, aim.x) : -Math.max(0, Math.min(src.w * s - w, src.w * s * BOTH[id] - w / 2));
  g.drawImage(src.el, left, tall ? -Math.min(src.h * s - h, Math.max(0, f.y * src.h * s - h * 0.6)) : at(src.h * s - h, aim.y), src.w * s, src.h * s);
  const px = g.getImageData(0, 0, w, h);
  const day = i % 4 === 3 ? 0.72 : 1;
  let r = 7 + i * 131;
  for (let q = 0; q < px.data.length; q += 4) {
    r = (r * 1103515245 + 12345) & 0x7fffffff;
    const n = ((r >> 12) % 17) - 8;
    const [R, G, B] = [px.data[q], px.data[q + 1], px.data[q + 2]];
    const y = R * 0.3 + G * 0.59 + B * 0.11;
    const m = (v: number, k: number) => ((v * 0.72 + y * 0.28 - 128) * 0.8 + 134) * k * day + n;
    px.data[q] = m(R, 1.04);
    px.data[q + 1] = m(G, 1.0);
    px.data[q + 2] = m(B, 0.86);
  }
  g.putImageData(px, 0, 0);
  return { el: c, w, h };
}

/** Plain photos as the app has them once its own face finder has answered. `facesMode` 'off': as they are before that, or on a phone where it cannot run. */
async function plainFound(ids: string[]): Promise<Img[]> {
  const list = ids.map(plain);
  if ((window as { facesMode?: string }).facesMode === 'off') return list;
  for (const p of list) {
    p.info = { ow: p.w, oh: p.h, state: 'pending', refine: 'idle', kind: 'none', faces: [], focus: null } as PhotoInfo;
    await analyse(p.info, p);
    refineFaces(p.info, p);
    for (let i = 0; i < 200 && p.info.refine === 'queued'; i++) await new Promise((r) => setTimeout(r, 50));
    if (p.info.refine !== 'done' && p.info.refine !== 'none') throw new Error('The face finder gave no answer for a plain photo.');
  }
  return list;
}

export async function draw(t: Template, set: Set, k: number, seq: SeqSlide[] = defaultSeq(t.seq!), photos?: Img[], bare = false) {
  // The design's own faces, before anything is drawn.
  await t.ready?.({});
  const ids = samplesOf(t, seq);
  await Promise.all(ids.map((s) => loadSample(s, 'full', true)));
  const n = seqPages(t.seq!, seq);
  const c = document.createElement('canvas');
  [c.width, c.height] = [360 * n * k, 450 * k];
  const text = set === 'hindi' ? { ...seqText(t, seq, 'en'), ...seqText(t, seq, 'hindi') } : seqText(t, seq, 'en');
  if (bare) for (const key of Object.keys(text)) text[key as keyof typeof text] = ' ' as never;
  const inputOf = (ph: Img[]) => ({ template: t, photos: ph, text, accent: t.accents[0], watermark: false, type: DEFAULT_TYPE, seq });
  const ph = photos ?? (set === 'faces' ? await facePhotos(ids.length, (p) => inputOf(p) as never) : set === 'plain' ? await plainFound(ids) : ids.map((s) => sampleImg(s, 'full')));
  const input = inputOf(ph);
  await t.ready?.(text);
  renderFrame(c, input as never, 9);
  return { c, n, input };
}
const jpg = (c: HTMLCanvasElement, q = 0.88) => c.toDataURL('image/jpeg', q);

/** Words that had to shrink a lot, were cut, or lost their loose letters. */
function wordNotes(d: Design) {
  const ctx = document.createElement('canvas').getContext('2d')!;
  const out: string[] = [];
  d.slides.forEach((s, i) =>
    expand(s.parts).filter((p): p is WordPart => p.kind === 'word').forEach((w) => {
      for (const set of ['en', 'hinglish', 'hindi'] as const) {
        const s = w.text[set];
        if (!s && set === 'hindi') continue;
        if (!s) { out.push(`slide ${i + 1} "${w.key}" has no ${set} words`); continue; }
        const { l, cut } = layWord(ctx, w, s);
        if (cut) out.push(`slide ${i + 1} "${w.key}" ${set}: does not fit, cut with …`);
        else if (l.size <= w.size * 0.6) out.push(`slide ${i + 1} "${w.key}" ${set}: shrank ${w.size} → ${l.size.toFixed(1)}`);
        if (w.loose && !layLoose(ctx, w, s)) out.push(`slide ${i + 1} "${w.key}" ${set}: too long for loose letters, set as normal words`);
      }
    }),
  );
  return out;
}

const api = {
  /** What the app's face finder sees in a design's plain photos: faces and unsure boxes, one line per photo spot. */
  async plainFaces(d: Design) {
    const t = compileDesign(d);
    const ids = samplesOf(t, defaultSeq(t.seq!));
    await Promise.all(ids.map((s) => loadSample(s, 'full', true)));
    return (await plainFound(ids)).map((p, i) => `${i + 1} ${ids[i]}: ${p.info?.faces.length ?? '-'} faces, ${p.info?.maybe?.length ?? 0} unsure`);
  },
  fonts: fontsReady,
  async show(d: Design, set: Set, k: number, q?: number) {
    return jpg((await draw(compileDesign(d), set, k)).c, q);
  },
  /** The files behind a design's photo spots, in slide order (one per spot of the design as it opens): the order the app fills them in. */
  files: (d: Design) => { const t = compileDesign(d); return d.samples.slice(0, samplesOf(t, defaultSeq(t.seq!)).length).map((id) => SAMPLES[id as never as keyof typeof SAMPLES].file); },
  /** The strip as a canvas, for app-saves.mjs. `own`: the photos read as a person's files, so the app picks the crop (app-saves.mjs hands the face finder the app's own answers); else with the crops set by hand. */
  async strip(d: Design, k: number, own: boolean) {
    const t = compileDesign(d);
    const photos = own ? await Promise.all(samplesOf(t, defaultSeq(t.seq!)).map((id) => SAMPLES[id].file).map(async (f) => loadFile(new File([await (await fetch(`/samples/full/${f}.webp`)).blob()], f + '.webp', { type: 'image/webp' })))) : undefined;
    for (let i = 0; photos?.some((p) => p.info!.state === 'pending') && i < 100; i++) await new Promise((r) => setTimeout(r, 100));
    photos?.forEach((p) => refineFaces(p.info!, p));
    for (let i = 0; photos?.some((p) => p.info!.refine !== 'done') && i < 100; i++) await new Promise((r) => setTimeout(r, 100));
    // A letter from another font file (₹) is asked for by the first drawing, and is there for the second: the app draws again too.
    await draw(t, 'en', 1, undefined, photos);
    await document.fonts.ready;
    return (await draw(t, 'en', k, undefined, photos)).c;
  },
  notes: async (d: Design) => (await compileDesign(d).ready?.({ a: 'आ' }), wordNotes(d)),
  /** ms to draw a one-slide design at 1080 px, the pixels read back so the work is really done: the first time, and the middle of 9 more. */
  async speed(d: Design) {
    const { input } = await draw(compileDesign({ ...d, id: 'warm', paper: '#777777', surface: undefined, fibres: false }), 'en', 3);
    const c = document.createElement('canvas');
    [c.width, c.height] = [1080, 1350];
    const template = compileDesign(d);
    const once = () => {
      const t0 = performance.now();
      renderFrame(c, { ...input, template } as never, 9);
      c.getContext('2d')!.getImageData(0, 0, 1, 1);
      return performance.now() - t0;
    };
    const first = once();
    return { first, again: Array.from({ length: 9 }, once).sort((a, b) => a - b)[4] };
  },
  find: findAll,
  judge,
  wouldFail,
  /** The covers side by side, each 110 px wide, as they stand in a profile grid. */
  async covers(list: Design[]) {
    const [W, H, gap, cols] = [110, 137.5, 3, 3];
    const sheet = document.createElement('canvas');
    [sheet.width, sheet.height] = [cols * (W + gap) + gap, Math.ceil(list.length / cols) * (H + gap) + gap];
    const g = sheet.getContext('2d')!;
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, sheet.width, sheet.height);
    g.imageSmoothingQuality = 'high';
    for (const [i, d] of list.entries()) {
      const { c } = await draw(compileDesign(d), 'en', 1);
      g.drawImage(c, 0, 0, 360, 450, gap + (i % cols) * (W + gap), gap + Math.floor(i / cols) * (H + gap), W, H);
    }
    return jpg(sheet, 0.95);
  },
  cuts: (d: Design) => cuts(d),
  drags: (d: Design) => drags(d),
  paper,
  /** Every slide drawn alone (as it is saved), against the same slide in the strip: the number of differing pixels. */
  async alone(d: Design, set: Set = 'en', bodies?: number) {
    const t = compileDesign(d);
    const { c, n, input } = await draw(t, set, 1, bodies ? seqOfLength(t.seq!, bodies) : undefined);
    const one = document.createElement('canvas');
    [one.width, one.height] = [360, 450];
    return Array.from({ length: n }, (_, i) => {
      renderSlide(one, input as never, i);
      const A = one.getContext('2d')!.getImageData(0, 0, 360, 450).data;
      const B = c.getContext('2d')!.getImageData(i * 360, 0, 360, 450).data;
      let m = 0, x0 = 999, y0 = 999, x1 = 0, y1 = 0, top = 0;
      for (let q = 0; q < A.length; q++) {
        const d = Math.abs(A[q] - B[q]);
        if (d <= 12) continue;
        m++;
        top = Math.max(top, d);
        const x = (q >> 2) % 360, y = Math.floor((q >> 2) / 360);
        [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
      }
      return m ? `${m} in ${x0},${y0}-${x1},${y1} max ${top}` : 0;
    });
  },
  /** The design with `bodies` middle slides, or only those in `keep` (1 = the first), or with one photo in every spot (`one`). */
  async other(d: Design, o: { bodies?: number; one?: boolean; keep?: number[]; set?: Set }, k: number) {
    const t = compileDesign(d);
    const seq = o.bodies ? seqOfLength(t.seq!, o.bodies) : defaultSeq(t.seq!).filter((_, i) => !o.keep || o.keep.includes(i + 1));
    if (!o.one) return jpg((await draw(t, o.set ?? 'en', k, seq)).c);
    await loadSample(d.samples[0], 'full', true);
    return jpg((await draw(t, 'en', k, seq, samplesOf(t, seq).map(() => sampleImg(d.samples[0], 'full')))).c);
  },
  async old(id: string, k: number) {
    const { TEMPLATES } = await import('../../src/templates');
    const { c } = await draw(TEMPLATES.find((t) => t.id === id)!, 'en', k);
    const px = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    const hash = await crypto.subtle.digest('SHA-256', px);
    return { url: jpg(c), hash: [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 16) };
  },
};
Object.assign(window, { api });
