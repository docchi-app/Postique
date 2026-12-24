/* STUDY, throwaway: a design (data) → an ordinary variable-slide Template. */
import { grain } from '../../src/engine/draw';
import { defineSeq } from '../../src/engine/seq';
import type { Field, Img, Slide, SlideArgs, Template } from '../../src/engine/types';
import type { SampleId } from '../../src/engine/samples.data';
import { CLOSE, DATE, NOTE, SIGN, TITLE, UNIT, fill, footShade, print, sheet, shadow, word } from '../../src/templates/wave5/strip-b';
import type { Pattern, Pic, Txt } from './patterns';
export type Design = { id: string; paper: string; ink: string; slides: Pattern[]; samples: SampleId[]; title: string; date: string; close: string; sign: string; notes: string[] };
const F: Record<string, Field> = { title: TITLE, date: DATE, note: NOTE, close: CLOSE, sign: SIGN };
const bed = new WeakMap<object, HTMLCanvasElement>();
/** Blur without a canvas filter (iPhones have none): a tiny copy, scaled up twice. */
function soft(img: Img): Img {
  let c = bed.get(img.el as object);
  if (!c) {
    const step = (src: CanvasImageSource, w: number) => { const d = document.createElement('canvas'); d.width = w; d.height = Math.round((w * img.h) / img.w); const g = d.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, d.width, d.height); return d; };
    c = step(step(step(step(img.el, 160), 40), 14), 220);
    bed.set(img.el as object, c);
  }
  return { ...img, el: c, w: c.width, h: c.height };
}
function pic(a: SlideArgs, q: Pic, img: Img | undefined, ink: string) {
  const { ctx } = a;
  ctx.save();
  ctx.translate(a.x + q.x + q.w / 2, q.y + q.h / 2);
  if (q.rot) ctx.rotate(q.rot);
  const p = { ...q, s: 0, x: q.x, y: q.y };
  if (q.frame === 'print') print(ctx, img, { ...p, b: Math.max(5, q.w * 0.04) });
  else if (q.frame === 'inst') print(ctx, img, { ...p, b: q.w * 0.055, bb: q.w * 0.19 });
  else if (q.frame === 'booth') { shadow(ctx, 'rect', q.w, q.h, 8, 3, 'rgba(40,30,20,0.2)'); ctx.fillStyle = '#FBFAF6'; ctx.fillRect(-q.w / 2, -q.h / 2, q.w, q.h + 1); ctx.beginPath(); ctx.rect(7 - q.w / 2, 5 - q.h / 2, q.w - 14, q.h - 9); ctx.clip(); fill(ctx, img, { ...p, w: q.w - 14, h: q.h - 9 }); }
  else { ctx.beginPath(); ctx.rect(-q.w / 2, -q.h / 2, q.w, q.h); ctx.clip(); fill(ctx, q.blur && img ? soft(img) : img, p); if (q.frame === 'bleed' && !q.blur && !q.dim) footShade(ctx, q.w, q.h, 150); }
  ctx.restore();
  void ink;
}
const parts = (s: string) => [...new Intl.Segmenter('hi', { granularity: 'grapheme' }).segment(s)].map((g) => g.segment);
function txt(a: SlideArgs, w: Txt, ink: string) {
  const s = a.text[w.key] ?? '';
  const col = w.light ? '#FBF8F1' : ink;
  if (!w.loose) return word(a, { ...w, col, min: Math.max(8.7, w.size * 0.62), lines: w.lines ?? 1, up: true }, 0, 0);
  const { ctx } = a;
  ctx.save();
  ctx.fillStyle = col;
  let size = w.size;
  const g = parts(s);
  const face = () => (ctx.font = `400 ${size}px "Instrument Serif", "Anek Devanagari", Georgia, serif`);
  const wide = () => (face(), g.reduce((n, c, i) => n + ctx.measureText(c).width + size * 0.42 + w.loose![i % w.loose!.length][0] * 0.5, 0));
  while (wide() > w.w && size > 8.7) size -= 0.5;
  let x = a.x + w.x + (w.w - wide()) / 2;
  g.forEach((c, i) => { const [dx, dy] = w.loose![i % w.loose!.length]; ctx.fillText(c, x, w.y + dy); x += ctx.measureText(c).width + size * 0.42 + dx * 0.5; });
  ctx.restore();
}
export function compileDesign(d: Design): Template {
  const slide = (p: Pattern, at: number, from: number): Slide => {
    let n = 0;
    const own = p.photos.map((q) => (q.same === undefined ? n++ : -1));
    own.forEach((o, i) => { if (o < 0) own[i] = own[p.photos[i].same!]; });
    const base = { fields: [...new Set(p.words.map((w) => w.key))].map((k) => ({ ...F[k], value: k === 'note' ? '' : d[k] })), draw(a: SlideArgs) {
      if (a.pass === 2) return p.words.forEach((w) => txt(a, w, d.ink));
      p.photos.forEach((q, i) => { if ((q.frame === 'bleed') === (a.pass === 0)) pic(a, q, a.photos[own[i]], d.ink); });
    } };
    void at;
    return p.role === 'body' ? { ...base, slots: n, samples: d.samples.slice(from, from + n) } : { ...base, fixed: Array.from({ length: n }, (_, i) => i + (p.role === 'tail' ? headN : 0)) };
  };
  const count = (p: Pattern) => p.photos.filter((q) => q.same === undefined).length;
  const headN = count(d.slides[0]);
  let from = 0;
  const starts = d.slides.map((p) => ((from += count(p)), from - count(p)));
  const made = d.slides.map((p, i) => slide(p, i, starts[i]));
  const n = made.length;
  const rows = d.slides.slice(1, -1).map((_, i) => ({ note: d.notes[i % d.notes.length] }));
  return defineSeq({ id: d.id, name: d.id, nameHi: d.id, categories: ['carousel'], light: true, duration: 4, accents: ['#7E1F24'], seq: {
    own: true, passes: 3, reach: 130, head: [made[0]], body: made.slice(1, -1), tail: [made[n - 1]], min: 1, max: 8, def: n - 2,
    fixed: headN + count(d.slides[n - 1]), fixedSamples: [...d.samples.slice(0, headN), ...d.samples.slice(starts[n - 1])], samplePool: d.samples,
    unit: UNIT, badge: { en: '', hi: '' }, bank: { en: rows, hinglish: rows, hindi: rows }, copy: { hinglish: {}, hindi: {} },
    before: (ctx, w, h) => sheet(ctx, 0, 0, w, h, d.paper, undefined, 0.5), after: (ctx, w, h) => grain(ctx, 0.08, w, h) } });
}
