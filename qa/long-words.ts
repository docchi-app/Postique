/* The page behind long-words.mjs: a design drawn settled, with what each word painted and where (design units). */
import { TEMPLATES } from '../src/templates';
import { fontsReady } from '../src/engine/fonts';
import { renderFrame } from '../src/engine/render';
import { seqFields, seqOfLength, seqPages, seqText, samplesOf, slideOfKey, type SetId } from '../src/engine/seq';
import { loadSample, sampleImg } from '../src/engine/samples';
import { DEFAULT_TYPE } from '../src/engine/typestyle';
import { layWord } from '../src/engine/design/parts';
import type { Design, WordPart } from '../src/engine/design/types';
import jop from '../src/templates/designs/just-one-photo-b.json';
import sbn from '../src/templates/designs/sold-by-noon.json';

type Call = { s: string; x0: number; x1: number; y0: number; y1: number; px: number };
export type Ask = { id: string; over?: Record<string, string>; set?: SetId; pack?: string; scale?: number; flat?: string };

let log: Call[] | undefined;
const real = CanvasRenderingContext2D.prototype.fillText;
CanvasRenderingContext2D.prototype.fillText = function (this: CanvasRenderingContext2D, s: string, x: number, y: number, max?: number) {
  if (log && s.trim()) {
    const m = this.getTransform();
    const t = this.measureText(s);
    const at = [-t.actualBoundingBoxLeft, t.actualBoundingBoxRight].flatMap((dx) => [-t.actualBoundingBoxAscent, t.actualBoundingBoxDescent].map((dy) => m.transformPoint({ x: x + dx, y: y + dy })));
    const k = this.canvas.height / 450;
    log.push({ s, x0: Math.min(...at.map((p) => p.x)) / k, x1: Math.max(...at.map((p) => p.x)) / k, y0: Math.min(...at.map((p) => p.y)) / k, y1: Math.max(...at.map((p) => p.y)) / k, px: Number(/([\d.]+)px/.exec(this.font)?.[1]) });
  }
  return real.apply(this, max === undefined ? [s, x, y] : [s, x, y, max]);
};

const tpl = (id: string) => TEMPLATES.find((x) => x.id === id)!;
const flats = new Map<string, unknown>();
/** A one-colour stand-in for every photo: what differs between a black and a white one is photo. */
function flat(col: string) {
  if (!flats.has(col)) {
    const el = document.createElement('canvas');
    [el.width, el.height] = [900, 1200];
    const g = el.getContext('2d')!;
    g.fillStyle = col;
    g.fillRect(0, 0, 900, 1200);
    flats.set(col, { el, w: 900, h: 1200 });
  }
  return flats.get(col);
}

async function paint({ id, over, set = 'en', pack = 'original', scale = 1, flat: col }: Ask) {
  const t = tpl(id);
  const seq = seqOfLength(t.seq!, t.seq!.max);
  const ids = samplesOf(t, seq);
  await Promise.all(ids.map((s) => loadSample(s, 'full', true)));
  const c = document.createElement('canvas');
  const pages = seqPages(t.seq!, seq);
  [c.width, c.height] = [360 * pages * scale, 450 * scale];
  const text = { ...seqText(t, seq, 'en'), ...(set === 'en' ? {} : seqText(t, seq, set)), ...over };
  const calls: Call[] = [];
  log = calls;
  renderFrame(c, { template: t, photos: ids.map((s) => (col ? flat(col) : sampleImg(s, 'full'))), text, accent: t.accents[0], watermark: false, type: { ...DEFAULT_TYPE, pack }, seq } as never, 9);
  log = undefined;
  return { c, calls, pages };
}

const hashOf = async (px: Uint8ClampedArray) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', px))].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 16);

const api = {
  fonts: fontsReady,
  info(id: string) {
    const t = tpl(id);
    const seq = seqOfLength(t.seq!, t.seq!.max);
    return seqFields(t, seq).map((f) => ({ key: f.key, max: f.multiline ? 90 : 40, slide: slideOfKey(t, seq, f.key) }));
  },
  /** Each word of the design, typed one letter at a time: [letters' size, lines] after every letter. */
  typing(id: string, sentences: string[]) {
    const d = [jop, sbn].find((x) => x.id === id) as unknown as Design;
    const ctx = document.createElement('canvas').getContext('2d')!;
    const words = d.slides.flatMap((s, i) => s.parts.filter((p): p is WordPart => p.kind === 'word').map((w) => ({ w, name: `${w.key} (slide ${i + 1})` })));
    return words.flatMap(({ w, name }) =>
      sentences.map((all) => {
        const letters = [...new Intl.Segmenter().segment(all.slice(0, 40))].map((g) => g.segment);
        return { name, all, at: letters.map((_, i) => {
          const { l } = layWord(ctx, w, letters.slice(0, i + 1).join('').trim());
          return [l.size, l.lines.length];
        }) };
      }),
    );
  },
  async draw(a: Ask) {
    const { c, calls, pages } = await paint(a);
    const g = c.getContext('2d', { willReadFrequently: true })!;
    const w = c.width / pages;
    const hashes: string[] = [];
    for (let i = 0; i < pages; i++) hashes.push(await hashOf(g.getImageData(i * w, 0, w, c.height).data));
    return { hashes, calls, pages };
  },
  /** How many photo pixels lie under each box. */
  async under(a: Ask, boxes: Call[]) {
    const [p, q] = [await paint({ ...a, flat: '#000' }), await paint({ ...a, flat: '#fff' })];
    return boxes.map((b) => {
      const [x, y] = [Math.ceil(b.x0), Math.ceil(b.y0)];
      const [w, h] = [Math.max(1, Math.floor(b.x1) - x), Math.max(1, Math.floor(b.y1) - y)];
      const [m, n] = [p, q].map((r) => r.c.getContext('2d')!.getImageData(x, y, w, h).data);
      let count = 0;
      for (let i = 0; i < m.length; i += 4) if (Math.abs(m[i] - n[i]) > 40) count++;
      return count;
    });
  },
};
Object.assign(window, { api });
