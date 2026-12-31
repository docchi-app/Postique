/* The page behind long-words-ticket.mjs: Trip ticket with one field set, as a pixel hash, where its ink lands and how large it is. */
import { TEMPLATES } from '../src/templates';
import { fontsReady } from '../src/engine/fonts';
import { renderFrame } from '../src/engine/render';
import { loadSample, sampleImg } from '../src/engine/samples';
import { beginTextLog, endTextLog, textLog } from '../src/engine/textlog';
import { DEFAULT_TYPE, ensurePack, packLoaded, type TypeSel } from '../src/engine/typestyle';

const tpl = TEMPLATES.find((t) => t.id === 'ticket')!;
const cv = document.createElement('canvas');
[cv.width, cv.height] = [1080, 1920];
const g = () => cv.getContext('2d', { willReadFrequently: true })!;
/** How far the card still is below its place at time `t` (ticket.ts). */
const rise = (t: number) => 56 + Math.pow(1 - Math.min(1, t / 0.9), 3) * 640;

function input(field: string, value: string, type: Partial<TypeSel>, more: Record<string, string> = {}) {
  const text: Record<string, string> = { ...Object.fromEntries(tpl.fields.map((f) => [f.key, f.value])), date: '31 DEC', [field]: value, ...more };
  return { template: tpl, photos: tpl.samples.map((s) => sampleImg(s, 'full')), text, accent: tpl.accents[0], watermark: false, type: { ...DEFAULT_TYPE, ...type } } as never;
}
/** A line's width without the spaces typed after its last letter: they draw nothing. */
function width(b: { text: string; fw?: number; font?: string }) {
  const text = b.text.trimEnd();
  if (text === b.text) return b.fw!;
  const x = g();
  x.save();
  x.font = b.font!;
  const w = x.measureText(text).width;
  x.restore();
  return w;
}
/** The field's own lines as a dry run sees them: what is left when the field is empty is not the field's. */
function lines(field: string, value: string, type: Partial<TypeSel>, t: number) {
  const run = (v: string) => {
    beginTextLog(cv.width / 360, [v]);
    try {
      renderFrame(cv, input(field, v, type), t);
      return textLog.boxes;
    } finally {
      endTextLog();
    }
  };
  const key = (b: { text: string; x: number; y: number }) => `${b.text}|${Math.round(b.x)}|${Math.round(b.y)}`;
  const base = new Set(run('').map(key));
  return run(value)
    .filter((b) => b.text && !base.has(key(b)))
    // the two route ends share one size, so the other end's word moves too: keep only the field's own side
    .filter((b) => (field === 'from' ? b.x < 100 : field === 'to' ? b.x + b.w > 260 : true))
    .map((b) => ({ text: b.text, size: b.size!, w: width(b), x: b.x, y: b.y - rise(t), bw: b.w, bh: b.h }));
}
const api = {
  async ready(types: Partial<TypeSel>[]) {
    await fontsReady();
    for (const t of types) if (t.pack && !((await ensurePack(t.pack)) && packLoaded(t.pack))) throw new Error('type style did not load: ' + t.pack);
    await Promise.all(tpl.samples.map((s) => loadSample(s, 'full', true)));
    await document.fonts.ready;
  },
  lines,
  /** Both route ends set at once: every word in their band that an empty route does not have. */
  ends(from: string, to: string, type: Partial<TypeSel>) {
    const run = (a: string, b: string) => {
      beginTextLog(cv.width / 360, [a, b]);
      try {
        const i = input('from', a, type) as unknown as { text: Record<string, string> };
        i.text.to = b;
        renderFrame(cv, i as never, 9);
        return textLog.boxes;
      } finally {
        endTextLog();
      }
    };
    return run(from, to)
      .map((b) => ({ text: b.text, size: b.size!, x: b.x, y: b.y - rise(9), w: b.w }))
      .filter((b) => b.text && b.text !== '✈' && b.y > 200 && b.y < 250);
  },
  async case(field: string, value: string, type: Partial<TypeSel>, t: number) {
    renderFrame(cv, input(field, '', type), t);
    const a = g().getImageData(0, 0, 1080, 1920).data;
    renderFrame(cv, input(field, value, type), t);
    const b = g().getImageData(0, 0, 1080, 1920).data;
    let [x0, y0, x1, y1] = [1e9, 1e9, -1, -1];
    for (let i = 0; i < b.length; i += 4) {
      // faint shadow tails are not letters
      if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) < 60) continue;
      const x = (i / 4) % 1080;
      const y = Math.floor(i / 4 / 1080);
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
    const sum = await crypto.subtle.digest('SHA-256', b);
    return {
      hash: [...new Uint8Array(sum)].map((v) => v.toString(16).padStart(2, '0')).join('').slice(0, 16),
      ink: x1 < 0 ? null : [x0 / 3, y0 / 3 - rise(t), (x1 + 1) / 3, (y1 + 1) / 3 - rise(t)],
      lines: lines(field, value, type, t),
    };
  },
  shot(field: string, value: string, type: Partial<TypeSel>, t: number, more?: Record<string, string>) {
    renderFrame(cv, input(field, value, type, more), t);
    return cv.toDataURL('image/png');
  },
};
Object.assign(window, { api });
