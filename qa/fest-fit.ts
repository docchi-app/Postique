/* Page side of qa/fest-fit.mjs: the jobs that put the photo layouts in an area of their own (Festival, New in, Restock), drawn by the real engine:
 * every photos-per-frame count x layout x frame x aspect x language x typical/long words. A name or price pill must not sit on a photo (or be painted
 * over by one) and must keep clear of the greeting, the date and every other word. */
import { markLog, type CreatorState, type CreatorType, type Fmt, type FrameId, type Look, type Mark } from '../src/creator/contract';
import { kitStore } from '../src/creator/kitStore';
import { loadCreatorFonts } from '../src/creator/fonts';
import { renderFrame, STILL_TIME, type RenderInput } from '../src/engine/render';
import { designSize, type Img } from '../src/engine/types';
import { seqOfLength, seqPages } from '../src/engine/seq';
import { compileDoc, withPerFrame } from '../src/engine/doc/compile';
import { offeredFrames } from '../src/engine/doc/frames';
import { layoutsFor, skipOf } from '../src/engine/doc/layouts';
import type { TemplateDoc } from '../src/engine/doc/types';
import { FAKE_KITS } from './creator-kits';
import '../src/templates/plugins/all';
import festF from '../src/templates/creator/docs/fest-feed45.json';
import festS from '../src/templates/creator/docs/fest-status916.json';
import newF from '../src/templates/creator/docs/cr-newin.json';
import newS from '../src/templates/creator/docs/cr-newin-status916.json';
import reF from '../src/templates/creator/docs/cr-restock-feed45.json';
import reS from '../src/templates/creator/docs/cr-restock.json';

const DOCS = [festF, festS, newF, newS, reF, reS] as unknown as TemplateDoc[];
const WORDS = {
  typical: { en: ['Imarti box', 'Party cake', 'Diyas, set of 6'], hi: ['इमरती डिब्बा', 'पार्टी केक', 'दीये, 6 का सेट'], price: ['₹600', '₹1,200', '₹150'] },
  long: { en: ['Assorted dry fruit gift hamper', 'Chocolate truffle party cake', 'Hand painted diyas, set of 6'], hi: ['मिले-जुले मेवों का तोहफ़ा डिब्बा', 'चॉकलेट ट्रफ़ल पार्टी केक', 'हाथ से रंगे दीये, छह का सेट'], price: ['₹12,500', '₹12,500', '₹12,500'] },
};
const type: CreatorType = { pair: 'classic', size: 'M', case: 'normal', align: 'start' };
const canvas = document.createElement('canvas');

function photo(i: number): Img {
  const c = document.createElement('canvas');
  c.width = 1200;
  c.height = 1500;
  const g = c.getContext('2d')!;
  g.fillStyle = ['#d9b48a', '#b98a64', '#8a6a52'][i % 3];
  g.fillRect(0, 0, 1200, 1500);
  return { el: c, w: 1200, h: 1500, info: { ow: 2000, oh: 2500, state: 'done', refine: 'none', kind: 'none', faces: [], focus: { x: 0.5, y: 0.55 } } } as unknown as Img;
}

type Combo = { doc: TemplateDoc; per: number; items: number; layout: string; frame: FrameId; lang: 'en' | 'hi'; words: 'typical' | 'long' };
function draw(c: Combo, scale: number) {
  const kit = FAKE_KITS[c.lang === 'hi' ? 'k3' : 'k1'];
  const hi = c.lang === 'hi';
  const doc = c.doc;
  const base = compileDoc(doc);
  const tpl = withPerFrame(base, c.per);
  const seq = seqOfLength(base.seq!, c.items);
  const look: Look = { style: 'elegant', size: 'M', frame: c.frame, swatch: 'tint' };
  const layout = { [c.per]: c.layout };
  const raw = seq.map((_, i) => photo(i));
  const text: Record<string, string> = {};
  for (const f of doc.fields ?? []) text[f.key] = (f.placeholder ?? f.label)[hi ? 1 : 0];
  const w = WORDS[c.words];
  seq.forEach((s, i) => ((text[`${s.id}.name`] = w[c.lang][i % 3]), (text[`${s.id}.price`] = w.price[i % 3])));
  const pages = seqPages(tpl.seq!, seq, text);
  const size = designSize(tpl, undefined, pages);
  canvas.width = Math.round(size.w * scale);
  canvas.height = Math.round(size.h * scale);
  const state: CreatorState = { job: doc.job, fmt: doc.format as Fmt, look, type, perFrame: c.per, show: {}, layout };
  const input: RenderInput = { template: tpl, photos: raw, text, accent: tpl.accents[0], watermark: false, seq, creator: { kit, look, fmt: state.fmt, sharp: raw.map(() => true), type, perFrame: c.per, layout, show: {} } };
  markLog.marks.length = 0;
  markLog.on = true;
  try {
    renderFrame(canvas, input, STILL_TIME);
  } finally {
    markLog.on = false;
  }
  return { marks: markLog.marks.slice(), pages };
}

/** Clear px (post) a name or price keeps from a photo's edge / from another block of words. */
const PHOTO_GAP = 2;
const WORD_GAP = 8;
const hit = (a: Mark, b: Mark, gap: number) => a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;
const label = (m: Mark) => (m.text ?? m.tag ?? m.kind).slice(0, 22);
function check(marks: Mark[]) {
  const fails: string[] = [];
  const names = Object.values(WORDS).flatMap((w) => [...w.en, ...w.hi]).map((s) => s.toLowerCase());
  const isName = (m: Mark) => m.kind === 'text' && names.includes((m.text ?? '').toLowerCase());
  const digits = (m: Mark) => m.kind === 'text' && m.tag === 'price';
  const item = (m: Mark) => m.w > 0 && !digits(m) && (m.tag === 'price' || isName(m));
  // a photo filling its whole slide (full bleed) carries its words on purpose
  const photos = marks.filter((m) => m.kind === 'photo' && m.w > 0 && !(m.w >= 1078 && m.h >= 1348));
  marks.forEach((m, i) => {
    if (!item(m)) return;
    for (const p of photos) if (hit(m, p, PHOTO_GAP)) fails.push(`photo: ${label(m)} [${m.x | 0},${m.y | 0},${m.w | 0}x${m.h | 0}] on [${p.x | 0},${p.y | 0},${p.w | 0}x${p.h | 0}]`);
    marks.forEach((o, j) => {
      if (i === j || o.w <= 0 || digits(o) || !(o.kind === 'text' || o.tag === 'price') || o.ring) return;
      if (hit(m, o, WORD_GAP)) fails.push(`words: ${label(m)} x ${label(o)}`);
    });
    if (m.kind === 'text' && m.px! < 25.9) fails.push(`under 26 px: ${label(m)}`);
  });
  return [...new Set(fails)];
}

async function ready() {
  await loadCreatorFonts();
  await document.fonts.ready;
  await kitStore.put(FAKE_KITS.k1);
  await kitStore.put(FAKE_KITS.k3);
}

export async function run() {
  await ready();
  const fails: { where: string; fails: string[] }[] = [];
  let drawn = 0;
  let named = 0;
  for (const doc of DOCS) {
    const tall = doc.format !== 'feed45';
    const items = doc.body.find((l) => l.k === 'items' && l.layouts);
    const skip = items && items.k === 'items' ? skipOf(items) : [];
    for (const per of doc.items.perPage.allowed)
      for (const o of layoutsFor(per, tall, skip))
        for (const frame of offeredFrames(doc))
          for (const lang of ['en', 'hi'] as const)
            for (const words of ['typical', 'long'] as const)
              // a full page, and a post whose last page is short
              for (const n of per === 1 ? [2] : [per, per + 1]) {
                const r = draw({ doc, per, items: n, layout: o.id, frame, lang, words }, 0.2);
                drawn++;
                named += r.marks.filter((m) => m.kind === 'text' && Object.values(WORDS).some((w) => [...w.en, ...w.hi].includes(m.text ?? ''))).length;
                let f = check(r.marks);
                if (o.id === 'full') f = f.filter((x) => !x.startsWith('photo:')); // full bleed: the words sit on the photo by design
                if (f.length) fails.push({ where: `${doc.id}|${per}/${o.id}|${frame}|${lang} ${words}|${n} items`, fails: f.slice(0, 4) });
              }
  }
  return { drawn, named, fails };
}

/** One contact sheet: the first page, per doc (rows) x count and layout (cols), stamp frame, long words. */
export async function sheet(job: 'fest' | 'other', lang: 'en' | 'hi', words: 'typical' | 'long') {
  await ready();
  const docs = job === 'fest' ? DOCS.slice(0, 2) : DOCS.slice(2);
  const S = 216;
  const rows = docs.map((doc) => {
    const tall = doc.format !== 'feed45';
    const items = doc.body.find((l) => l.k === 'items' && l.layouts);
    const skip = items && items.k === 'items' ? skipOf(items) : [];
    return { doc, h: tall ? 384 : 270, cells: doc.items.perPage.allowed.filter((p) => p < 4).flatMap((per) => layoutsFor(per, tall, skip).map((o) => ({ per, id: o.id }))) };
  });
  const out = document.createElement('canvas');
  out.width = 12 + Math.max(...rows.map((r) => r.cells.length)) * (S + 12);
  out.height = rows.reduce((a, r) => a + r.h + 34, 12);
  const g = out.getContext('2d')!;
  g.fillStyle = '#1d1b19';
  g.fillRect(0, 0, out.width, out.height);
  let y = 12;
  for (const r of rows) {
    r.cells.forEach((c, i) => {
      const frame = offeredFrames(r.doc).includes('stamp') ? 'stamp' : offeredFrames(r.doc)[0];
      const d = draw({ doc: r.doc, per: c.per, items: c.per, layout: c.id, frame, lang, words }, 0.4);
      const x = 12 + i * (S + 12);
      g.fillStyle = '#fff';
      g.font = '600 13px sans-serif';
      g.fillText(`${r.doc.id} ${c.per}/${c.id}`, x, y + 14);
      g.drawImage(canvas, 0, 0, canvas.width / d.pages, canvas.height, x, y + 22, S, r.h);
    });
    y += r.h + 34;
  }
  return out.toDataURL('image/png').split(',')[1];
}
(window as unknown as Record<string, unknown>).festFit = { run, sheet };
