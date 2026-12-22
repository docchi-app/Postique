/* Page side of qa/r5-festival.mjs. */
import { markLog, type CreatorState, type CreatorType, type Fmt, type FrameId, type Kit, type Look } from '../src/creator/contract';
import { cardThumb } from '../src/creator/cardThumb';
import { buildCreatorDraft, createCreatorDraft } from '../src/creator/draft';
import { loadCreatorFonts } from '../src/creator/fonts';
import { kitStore } from '../src/creator/kitStore';
import { getDraft } from '../src/drafts/db';
import { compileDoc, withPerFrame } from '../src/engine/doc/compile';
import { offeredFrames } from '../src/engine/doc/frames';
import { layoutsFor, skipOf } from '../src/engine/doc/layouts';
import type { TemplateDoc } from '../src/engine/doc/types';
import { renderFrame, STILL_TIME, inputSeconds, type RenderInput } from '../src/engine/render';
import { seqOfLength } from '../src/engine/seq';
import type { Img } from '../src/engine/types';
import { pinNow } from '../src/templates/datecopy';
import '../src/templates/plugins/all';
import festF from '../src/templates/creator/docs/fest-feed45.json';
import festS from '../src/templates/creator/docs/fest-status916.json';
import reel from '../src/templates/creator/docs/reel-reel916.json';
import { FAKE_KITS } from './creator-kits';

type R = { name: string; pass: boolean; why?: string };
const out: R[] = [];
const add = (name: string, pass: boolean, why?: string) => out.push({ name, pass, why });

/** [moment (India noon unless a time is given), greeting expected, note] */
const DAYS: [string, string, string][] = [
  ['2026-12-22', 'Merry Christmas', 'today, 3 days before'],
  ['2026-12-26', 'Happy New Year', 'after Christmas'],
  ['2027-01-02', 'Happy Makar Sankranti', 'Sankranti before Pongal'],
  ['2027-01-16', 'Festive greetings', 'none near'],
  ['2027-02-16', 'Festive greetings', 'Eid 22 days away'],
  ['2027-02-17', 'Eid Mubarak', 'Eid 21 days away'],
  ['2027-10-07', 'Festive greetings', 'Dhanteras 20, Diwali 22'],
  ['2027-10-08', 'Happy Diwali', 'Diwali 21 days away, over Dhanteras'],
  ['2027-10-27', 'Happy Diwali', 'on Dhanteras'],
  ['2027-10-29T19:00:00Z', 'Happy Bhai Dooj', 'already 30 Oct in India'],
  ['2027-12-25', 'Merry Christmas', 'the last day'],
  ['2027-12-26', 'Festive greetings', 'after the last day'],
];
const at = (d: string) => Date.parse(d.includes('T') ? d : d + 'T12:00:00+05:30');

/** Everything written by a draw, one lower-case string without spaces (a greeting may wrap to 2 lines). */
async function written(fn: () => unknown) {
  markLog.marks.length = 0;
  markLog.on = true;
  try {
    await fn();
  } finally {
    markLog.on = false;
  }
  return squash(markLog.marks.map((m) => m.text ?? '').join(''));
}
const squash = (s: string) => s.toLowerCase().replace(/\s+/g, '');

function photo(i: number): Img {
  const c = document.createElement('canvas');
  c.width = 1800;
  c.height = 2250;
  const g = c.getContext('2d')!;
  g.fillStyle = ['#d9b48a', '#b98a64', '#8a6a52'][i % 3];
  g.fillRect(0, 0, c.width, c.height);
  // stripes: a flat photo row would read as empty ground
  g.fillStyle = '#2b1d12';
  for (let x = 0; x < c.width; x += 120) g.fillRect(x, 0, 40, c.height);
  return { el: c, w: c.width, h: c.height, info: { ow: 2000, oh: 2500, state: 'done', refine: 'none', kind: 'none', faces: [], focus: { x: 0.5, y: 0.55 } } } as unknown as Img;
}

async function greeting() {
  for (const lang of ['k1', 'k3'] as const) {
    const kit = FAKE_KITS[lang];
    await kitStore.put(kit);
    const tpl = compileDoc(festF as unknown as TemplateDoc);
    for (const [day, en, note] of DAYS) {
      pinNow(at(day));
      const d = await buildCreatorDraft({ job: 'cr-fest', fmt: 'feed45', photos: [] });
      const hi = lang === 'k3';
      const phrases = (festF.fields.length && (await import('../src/templates/creator/jobs/fest.json')).default.phrases.greet) as { en: string[]; hi: string[] };
      const want = hi ? phrases.hi[phrases.en.indexOf(en)] : en;
      const card = await written(() => cardThumb(tpl, kit, []));
      add(`${lang} ${day} (${note}): post and Home card say "${want}"`, d.text.greet === want && card.includes(squash(want)), `post ${d.text.greet}; card ${card.slice(0, 80)}`);
    }
  }
  await kitStore.put(FAKE_KITS.k1);
  pinNow(at('2027-10-27'));
  const id = await createCreatorDraft({ job: 'cr-fest', fmt: 'feed45', photos: [] });
  pinNow(at('2027-11-15'));
  const rec = JSON.stringify(await getDraft(id));
  add('a saved draft keeps its greeting after the date moves on', rec.includes('Happy Diwali') && !rec.includes('Festive greetings'), rec.slice(0, 300));
  pinNow(undefined);
}

const canvas = document.createElement('canvas');
const type: CreatorType = { pair: 'classic', size: 'M', case: 'normal', align: 'start' };

/** The biggest run of rows (post px) between y0 and y1 where nothing stands out from the ground, x 40..1040. With no y0/y1: between the first and last inked row. */
function band(y0?: number, y1?: number) {
  const k = canvas.width / 1080;
  const { data, width, height } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
  const ink: boolean[] = [];
  for (let y = 0; y < height; y++) {
    let lo = 255;
    let hi = 0;
    for (let x = Math.round(40 * k); x < Math.min(width, 1040 * k); x++) {
      const i = (y * width + x) * 4;
      const l = 0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2];
      if (l < lo) lo = l;
      if (l > hi) hi = l;
    }
    ink.push(hi - lo > 24); // more than the paper grain
  }
  const a = y0 === undefined ? ink.indexOf(true) : Math.round(y0 * k);
  const b = y1 === undefined ? ink.lastIndexOf(true) : Math.round(y1 * k);
  let best = 0;
  let from = a;
  let run = 0;
  for (let y = a; y <= b; y++) {
    run = ink[y] ? 0 : run + 1;
    if (run > best) [best, from] = [run, y - run + 1];
  }
  return { px: Math.round(best / k), from: Math.round(from / k) };
}

const NAMES = { en: ['Imarti box', 'Party cake', 'Diyas, set of 6', 'Kaju katli', 'Gift hamper'], hi: ['इमरती डिब्बा', 'पार्टी केक', 'दीये, 6 का सेट', 'काजू कतली', 'तोहफ़ा डिब्बा'] };
const PRICES = ['₹600', '₹1,200', '₹150', '₹850', '₹2,400'];

type Worst = { px: number; from: number; where: string };
const worse = (w: Worst, b: { px: number; from: number }, where: string) => (b.px > w.px ? { ...b, where } : w);
const report = (name: string, w: Worst, limit: number, n: number) => add(`${name}: biggest empty band ${w.px} px (limit ${limit}), ${n} drawn`, w.px <= limit, `from y ${w.from}: ${w.where}`);

async function reelBands() {
  const doc = reel as unknown as TemplateDoc;
  const tpl = compileDoc(doc);
  for (const wa of [true, false]) {
    for (let items = 2; items <= 5; items++) {
      let worst: Worst = { px: 0, from: 0, where: '' };
      let drawn = 0;
      for (const k of ['k1', 'k3'] as const) {
        const kit: Kit = wa ? FAKE_KITS[k] : { ...FAKE_KITS[k], wa: undefined };
        await kitStore.put(kit);
        for (const frame of offeredFrames(doc)) {
          const look: Look = { style: 'elegant', size: 'M', frame, swatch: 'tint' };
          const hi = k === 'k3';
          const text: Record<string, string> = {};
          for (let i = 0; i < items; i++) ((text[`b${i + 1}.name`] = NAMES[hi ? 'hi' : 'en'][i]), (text[`b${i + 1}.price`] = PRICES[i]));
          const raw = Array.from({ length: items }, (_, i) => photo(i));
          const input: RenderInput = { template: tpl, photos: raw, text, accent: tpl.accents[0], watermark: false, video: true, creator: { kit, look, fmt: 'reel916', sharp: raw.map(() => true), type, show: { several: true } } };
          canvas.width = 1080;
          canvas.height = 1920;
          renderFrame(canvas, input, inputSeconds(input) - 0.05);
          drawn++;
          worst = worse(worst, band(320, wa ? 1380 : 1490), `${k} ${frame}`);
        }
      }
      report(`AC3 reel end, ${items} products, ${wa ? 'with' : 'without'} number`, worst, 200, drawn);
    }
  }
}

async function festBands() {
  for (const doc of [festF, festS] as unknown as TemplateDoc[]) {
    const tall = doc.format !== 'feed45';
    const layer = doc.body.find((l) => l.k === 'items' && l.layouts);
    const skip = layer && layer.k === 'items' ? skipOf(layer) : [];
    const base = compileDoc(doc);
    for (let items = 1; items <= 3; items++) {
      const VARIANTS = ['all words filled', 'names and prices, no date', 'no names, prices or date'] as const;
      const worst: Worst[] = VARIANTS.map(() => ({ px: 0, from: 0, where: '' }));
      let drawn = 0;
      const tpl = withPerFrame(base, items);
      for (const k of ['k1', 'k3'] as const) {
        const kit = FAKE_KITS[k];
        await kitStore.put(kit);
        const hi = k === 'k3';
        for (const o of layoutsFor(items, tall, skip))
          for (const frame of offeredFrames(doc) as FrameId[])
            for (const [v, variant] of VARIANTS.entries()) {
              const filled = v < 2;
              const seq = seqOfLength(base.seq!, items);
              const raw = seq.map((_, i) => photo(i));
              const text: Record<string, string> = { greet: hi ? 'दिवाली की शुभकामनाएँ' : 'Happy Diwali', date: v === 0 ? (hi ? 'रविवार' : 'Sunday') : '' };
              seq.forEach((s, i) => ((text[`${s.id}.name`] = filled ? NAMES[hi ? 'hi' : 'en'][i] : ''), (text[`${s.id}.price`] = filled ? PRICES[i] : '')));
              const look: Look = { style: 'elegant', size: 'M', frame, swatch: 'tint' };
              const layout = { [items]: o.id };
              const state: CreatorState = { job: doc.job, fmt: doc.format as Fmt, look, type, perFrame: items, show: {}, layout };
              const input: RenderInput = { template: tpl, photos: raw, text, accent: tpl.accents[0], watermark: false, seq, creator: { kit, look, fmt: state.fmt, sharp: raw.map(() => true), type, perFrame: items, layout, show: {} } };
              canvas.width = 1080;
              canvas.height = tall ? 1920 : 1350;
              renderFrame(canvas, input, STILL_TIME);
              drawn++;
              worst[v] = worse(worst[v], band(), `${k} ${o.id} ${frame} (${variant})`);
            }
      }
      VARIANTS.forEach((variant, v) => report(`AC9 ${tall ? 'Status' : 'Post'}, ${items} products, ${variant}`, worst[v], 220, drawn / VARIANTS.length));
    }
  }
}

async function run() {
  await loadCreatorFonts();
  await document.fonts.ready;
  await greeting();
  await reelBands();
  await festBands();
  return out;
}
(window as unknown as Record<string, unknown>).r5Festival = run;
