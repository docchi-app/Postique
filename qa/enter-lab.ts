/*
 * Page side of qa/enter-lab.mjs: types a line break into every field of every template and layout and checks, at several
 * moments, that both halves are drawn, no raw break or new "…" shows, and nothing new overlaps, leaves the canvas or goes
 * under the app buttons. It compares with the same words on one line.
 */
import { TEMPLATES } from '../src/templates';
import { textBoxes } from '../src/engine/safezones';
import { inputSeconds, renderFrame, STILL_TIME, type RenderInput } from '../src/engine/render';
import { sampleImg } from '../src/engine/samples';
import { layoutOf } from '../src/engine/layout';
import { DEFAULT_TYPE } from '../src/engine/typestyle';
import { designSize, isCarousel, isPuzzle, type Field, type Template } from '../src/engine/types';
import { defaultSeq, samplesOf, seqFields, seqSlots, seqText } from '../src/engine/seq';
import { isOneLine, takesEnter } from '../src/engine/enter';
import { JOBS } from '../src/creator/jobs';
import { JOB_IDS, type CreatorState, type Fmt, type JobId } from '../src/creator/contract';
import { kitStore } from '../src/creator/kitStore';
import { creatorDraw } from '../src/creator/live';
import { loadCreatorFonts } from '../src/creator/fonts';
import { FAKE_KITS } from './creator-kits';

type Box = ReturnType<typeof textBoxes>[number];
const creatorOf = new Map<string, { job: JobId; fmt: Fmt }>();
for (const job of JOB_IDS) for (const fmt of JOBS[job].formats) creatorOf.set(JOBS[job].templateOf[fmt]!, { job, fmt });

function setup(t: Template, layout: string | undefined, kitId: keyof typeof FAKE_KITS) {
  const seq = t.seq ? defaultSeq(t.seq) : undefined;
  const look = layoutOf(t, layout);
  const fields: Field[] = seq ? seqFields(t, seq) : t.fields;
  const text: Record<string, string> = seq ? seqText(t, seq, 'en') : Object.fromEntries(t.fields.map((f) => [f.key, look?.text?.[f.key] ?? f.value]));
  const n = seq ? seqSlots(t, seq) : t.slots;
  const smp = seq ? samplesOf(t, seq) : t.samples;
  const photos = Array.from({ length: Math.max(1, n) }, (_, i) => sampleImg(smp[i % smp.length] ?? 'portrait', 'full'));
  const grid = t.layouts ? { spacing: 'thin' as const, corners: 'round' as const, bg: 'paper' as const, ...t.gridDefault, layout: layout ?? t.layouts[0].id } : undefined;
  const input: RenderInput = { template: t, photos, text, accent: look?.accent ?? t.accents[0], watermark: false, grid, type: { ...DEFAULT_TYPE, pack: t.typeDefault ?? 'original' }, seq };
  const cr = creatorOf.get(t.id);
  if (cr) {
    const kit = FAKE_KITS[kitId];
    // every optional line switched on
    const state: CreatorState = { job: cr.job, fmt: cr.fmt, look: JOBS[cr.job].defaults(kit), show: Object.fromEntries(t.fields.map((f) => [f.key, true])) };
    input.creator = creatorDraw({ creator: state, raw: [] });
    Object.assign(text, JOBS[cr.job].sample(kit));
  }
  return { input, fields, text };
}

/** An item's own line draws only with several items on, and (a price list) only on a row that has a price. */
function items(s: ReturnType<typeof setup>, key: string) {
  const item = /^(b\d+)\.(name|note)$/.exec(key);
  if (!item || !s.input.creator) return;
  s.input.creator = { ...s.input.creator, show: { ...s.input.creator.show, several: true } };
  s.text[`${item[1]}.price`] ||= '450';
  if (item[2] === 'note') s.text[`${item[1]}.name`] ||= 'Kaju katli';
}

/** Splits a value in two, at a space near the middle (between letter clusters for a single word). */
function halves(v: string): [string, string] | null {
  const w = v.trim().split(/\s+/);
  if (w.length > 1) {
    const k = Math.ceil(w.length / 2);
    return [w.slice(0, k).join(' '), w.slice(k).join(' ')];
  }
  const g = [...new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(v.trim())].map((x) => x.segment);
  if (g.length < 2) return null;
  const k = Math.ceil(g.length / 2);
  return [g.slice(0, k).join(''), g.slice(k).join('')];
}

const tight = (s: string) => s.replace(/[\s“”"✦…·•]+/g, '').toLowerCase();
const inter = (a: Box, b: Box) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const hits = (a: Box, b: Box) => inter(a, b) > 0.12 * Math.min(a.w * a.h, b.w * b.h);
/** Boxes of `all` that are not in `without` (by their words): what the field draws. */
function own(all: Box[], without: Box[]) {
  const left = without.map((b) => b.text);
  const mine: Box[] = [];
  const rest: Box[] = [];
  for (const b of all) {
    const i = left.indexOf(b.text);
    if (i >= 0) (left.splice(i, 1), rest.push(b));
    else mine.push(b);
  }
  return { mine, rest };
}

const pix = document.createElement('canvas');
/** Does the box look different with the words than without them, in its upper and its lower half? */
function shows(withIt: RenderInput, without: RenderInput, at: number, m: Box) {
  const d = designSize(withIt.template, layoutOf(withIt.template, withIt.grid?.layout));
  const x = Math.max(0, Math.round(m.x * 2));
  const y = Math.max(0, Math.round(m.y * 2));
  const bw = Math.max(2, Math.round(Math.min(d.w, m.x + m.w) * 2) - x);
  const bh = Math.max(4, Math.round(Math.min(d.h, m.y + m.h) * 2) - y);
  const grab = (i: RenderInput) => {
    pix.width = d.w * 2;
    pix.height = d.h * 2;
    renderFrame(pix, i, at);
    return pix.getContext('2d', { willReadFrequently: true })!.getImageData(x, y, bw, bh).data;
  };
  const a = grab(withIt);
  const b = grab(without);
  const half = [0, 0];
  const mid = (a.length / 8) | 0;
  for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 40) half[i / 4 < mid ? 0 : 1]++;
  return half[0] > mid * 0.01 && half[1] > mid * 0.01;
}

/** How much of the box lies on a photo: the pixels that change when every photo changes colour. */
function onPhoto(i: RenderInput, at: number, boxes: Box[]) {
  const d = designSize(i.template, layoutOf(i.template, i.grid?.layout));
  const solid = (fill: string) =>
    i.photos.map((ph) => {
      const el = document.createElement('canvas');
      el.width = ph.w;
      el.height = ph.h;
      const g = el.getContext('2d')!;
      g.fillStyle = fill;
      g.fillRect(0, 0, ph.w, ph.h);
      return { el, w: ph.w, h: ph.h };
    });
  const grab = (fill: string) => {
    pix.width = d.w;
    pix.height = d.h;
    renderFrame(pix, { ...i, photos: solid(fill) }, at);
    return pix.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, d.w, d.h).data;
  };
  const a = grab('#f0f');
  const b = grab('#0f0');
  let on = 0;
  let all = 0;
  for (const m of boxes)
    for (let y = Math.max(0, Math.round(m.y)); y < Math.min(d.h, m.y + m.h); y++)
      for (let x = Math.max(0, Math.round(m.x)); x < Math.min(d.w, m.x + m.w); x++, all++) {
        const k = (y * d.w + x) * 4;
        if (Math.abs(a[k] - b[k]) + Math.abs(a[k + 1] - b[k + 1]) > 120) on++;
      }
  return all ? on / all : 0;
}

/** Share of each box's pixels that sit on a hard edge of what lies behind the words: a pill's border, a rule, a ring. */
function edges(i: RenderInput, at: number, boxes: Box[]) {
  const d = designSize(i.template, layoutOf(i.template, i.grid?.layout));
  pix.width = d.w;
  pix.height = d.h;
  // flat photos: only the design's own shapes are left
  const flat = i.photos.map((ph) => {
    const el = document.createElement('canvas');
    el.width = ph.w;
    el.height = ph.h;
    const g = el.getContext('2d')!;
    g.fillStyle = '#808080';
    g.fillRect(0, 0, ph.w, ph.h);
    return { el, w: ph.w, h: ph.h };
  });
  renderFrame(pix, { ...i, photos: flat }, at);
  const g = pix.getContext('2d', { willReadFrequently: true })!;
  return boxes.map((m) => {
    const x = Math.max(0, Math.round(m.x));
    const y = Math.max(0, Math.round(m.y));
    const w = Math.max(2, Math.min(d.w, Math.round(m.x + m.w)) - x);
    const h = Math.max(2, Math.min(d.h, Math.round(m.y + m.h)) - y);
    const p = g.getImageData(x, y, w, h).data;
    let n = 0;
    for (let r = 0; r < h - 1; r++)
      for (let c = 0; c < w - 1; c++) {
        const k = (r * w + c) * 4;
        const dif = (j: number) => Math.abs(p[k] - p[j]) + Math.abs(p[k + 1] - p[j + 1]) + Math.abs(p[k + 2] - p[j + 2]);
        if (dif(k + 4) > 60 || dif(k + w * 4) > 60) n++;
      }
    return n / (w * h);
  });
}

export type Row = { id: string; layout?: string; key: string; kit: string; v: string; fails: string[]; /** To look at by eye, not a failure. */ notes: string[]; seen: number[] };

function check(t: Template, layout: string | undefined, f: Field, kit: keyof typeof FAKE_KITS, value?: string): Row | null {
  const s = setup(t, layout, kit);
  items(s, f.key);
  const ph = f.placeholder?.replace(/^@yourname$/, '@chaiclub');
  const v = value ?? (s.text[f.key]?.trim() ? s.text[f.key].replace(/\n/g, ' ') : ph || 'Sunday chai');
  const h = value?.includes('\n') ? (value.split('\n') as [string, string]) : halves(v);
  if (!h) return null;
  const [a, b] = h;
  const one = value ? `${a} ${b}` : v;
  const row: Row = { id: t.id, layout, key: f.key, kit, v: one, fails: [], notes: [], seen: [] };
  const fail = (s: string) => void (row.fails.includes(s) || row.fails.push(s));
  const inp = (val: string): RenderInput => ({ ...s.input, text: { ...s.input.text, [f.key]: val } });
  const total = inputSeconds(s.input);
  const size = designSize(t, layoutOf(t, layout));
  const W = t.seq ? Math.max(size.w, 360 * 20) : size.w;
  // a story's still and five moments; words a reel shows only for a beat are looked for every quarter second
  // (not the first 1.5 s: words still sliding in cross each other for a moment, typed or not)
  const moments = [STILL_TIME, ...[0.35, 0.55, 0.75].map((x) => Math.max(1.5, total * x)), total - 0.1, total - 0.5];
  for (let m = 0.25; m < total; m += 0.25) moments.push(m);
  let looked = false;
  for (const [mi, at] of moments.entries()) {
    if (mi >= 6 && row.seen.length && looked) break;
    const base = textBoxes(inp(one), at);
    const empty = textBoxes(inp(''), at);
    const B = own(base, empty);
    const shown = tight(B.mine.map((x) => x.text).join(''));
    if (!B.mine.some((x) => tight(x.text) && (tight(one).includes(tight(x.text)) || tight(x.text).includes(tight(one))))) continue;
    row.seen.push(+at.toFixed(1));
    const test = textBoxes(inp(`${a}\n${b}`), at);
    const T = own(test, empty);
    if (test.some((x) => x.text.includes('\n'))) fail('raw break');
    const drawn = tight(T.mine.map((x) => x.text).join(''));
    if (tight(one).length <= shown.length && (!drawn.includes(tight(a)) || !drawn.includes(tight(b)))) fail('words lost');
    const la = a.trim().split(/\s+/).pop()!;
    const fb = b.trim().split(/\s+/)[0];
    // the reel's three benefit words on one summary row: there a break counts as a space (templates/plugins/reelWords.ts)
    if (T.mine.some((x) => !x.text.includes('·') && x.text.toLowerCase().includes(`${la} ${fb}`.toLowerCase()) && one.includes(' '))) fail('break not drawn');
    if (test.filter((x) => x.text.includes('…')).length > base.filter((x) => x.text.includes('…')).length) fail('new …');
    const had = (o: Box) => B.mine.some((m) => B.rest.some((r) => r.text === o.text && hits(m, r)));
    // a box can be logged and still not show (a clip, a colour): every line must change pixels where it is
    // judged at the first moment the one-line words show (not while they are still fading in)
    const inside = (m: Box) => !!m.text.trim() && m.x + m.w > 4 && m.x < size.w - 4;
    if (!looked && B.mine.filter(inside).every((m) => shows(inp(one), inp(''), at, m))) {
      looked = true;
      // A line on a shape the one-line words kept clear of. Only a note: a card or a photo meant to hold the words
      // trips it as often as a rule through them (judged by eye, 6 real faults in 71 flagged fields).
      const flatEmpty = inp('');
      const was = Math.max(0, ...edges(flatEmpty, at, B.mine.filter(inside)));
      edges(flatEmpty, at, T.mine.filter(inside)).forEach((e, i) => e > was + 0.012 && row.notes.push(`crosses a shape "${T.mine.filter(inside)[i].text.slice(0, 16)}" ${Math.round(e * 1000) / 10}%`));
      for (const m of T.mine.filter(inside)) if (!shows(inp(`${a}\n${b}`), inp(''), at, m)) fail('line not visible');
    }
    // words that were beside a photo must not move onto it
    if (row.seen.length === 1) {
      const moved = onPhoto(inp(`${a}\n${b}`), at, T.mine) - onPhoto(inp(one), at, B.mine);
      if (moved > 0.15) fail(`onto a photo +${Math.round(moved * 100)}%`);
    }
    for (const m of T.mine) for (const o of T.rest) if (m.text.trim() && o.text.trim() && hits(m, o) && !had(o)) fail(`overlaps "${o.text.slice(0, 24)}"`);
    for (const o of T.rest) for (const p of T.rest) if (o !== p && o.text < p.text && hits(o, p) && !B.rest.some((x) => x.text === o.text && B.rest.some((y) => y.text === p.text && hits(x, y)))) fail(`others now overlap "${o.text.slice(0, 16)}"/"${p.text.slice(0, 16)}"`);
    const off = (x: Box) => x.y < -1 || x.y + x.h > size.h + 1 || x.x < -1 || x.x + x.w > W + 1 || (isCarousel(t) && Math.floor((x.x + 1) / 360) !== Math.floor((x.x + x.w - 1) / 360));
    if (T.mine.some(off) && !B.mine.some(off)) fail('off canvas');
    if (!isCarousel(t) && !isPuzzle(t)) {
      const under = (x: Box) => Math.max(0, size.h * 0.13 - x.y, x.y + x.h - size.h * 0.87) / x.h > 0.25;
      if (T.mine.some(under) && !B.mine.some(under)) fail('under app buttons');
    }
  }
  return row;
}

export type RunOpts = { only?: string; all?: boolean; values?: string[] };

async function run(o: RunOpts = {}) {
  await loadCreatorFonts();
  await document.fonts.ready;
  const rows: (Row | { id: string; key: string; oneLine: true })[] = [];
  for (const kit of ['k1', 'k2', 'k3'] as (keyof typeof FAKE_KITS)[]) {
    await kitStore.put(FAKE_KITS[kit]);
    for (const t of TEMPLATES) {
      if (o.only && !o.only.split(',').some((p) => t.id.startsWith(p))) continue;
      if (kit !== 'k1' && !creatorOf.has(t.id)) continue;
      const layouts = t.layouts ? t.layouts.map((l) => l.id) : [undefined];
      for (const layout of layouts) {
        for (const f of setup(t, layout, kit).fields) {
          if (isOneLine(t.id, f)) {
            rows.push({ id: t.id, key: f.key, oneLine: true });
            continue;
          }
          if (!o.all && !takesEnter(t.id, f)) continue;
          for (const value of o.values ?? [undefined]) {
            const r = check(t, layout, f, kit, value);
            if (r) rows.push(r);
          }
        }
      }
    }
  }
  await kitStore.del();
  return rows;
}

(window as unknown as { enterLab: typeof run }).enterLab = run;

/** One whole design (every slide of a carousel) with these words, for a look by eye. */
async function shot(id: string, over: Record<string, string>, o: { layout?: string; kit?: keyof typeof FAKE_KITS; scale?: number; /** The moment, as a share of the whole length. */ at?: number; /** …or in seconds. */ sec?: number } = {}) {
  await loadCreatorFonts();
  const kit = o.kit ?? 'k1';
  await kitStore.put(FAKE_KITS[kit]);
  const t = TEMPLATES.find((x) => x.id === id)!;
  const s = setup(t, o.layout, kit);
  Object.keys(over).forEach((k) => items(s, k));
  const input = { ...s.input, text: { ...s.text, ...over } };
  const time = o.sec ?? (o.at === undefined ? STILL_TIME : inputSeconds(input) * o.at);
  const boxes = textBoxes(input, time);
  const d = designSize(t, layoutOf(t, o.layout));
  const c = document.createElement('canvas');
  c.width = d.w * (o.scale ?? 1);
  c.height = d.h * (o.scale ?? 1);
  renderFrame(c, input, time);
  await kitStore.del();
  return { url: c.toDataURL('image/png'), boxes: boxes.map((b) => [b.text, Math.round(b.x), Math.round(b.y), Math.round(b.w), Math.round(b.h)]) };
}
(window as unknown as { enterShot: typeof shot }).enterShot = shot;
