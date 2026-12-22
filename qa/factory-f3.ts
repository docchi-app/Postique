/* Page side of qa/factory-f3.mjs (factory F3): Day-1 truth, still = settle, privacy of the chat screenshots, before/after halves. */
import { DOCS } from '../src/templates/creator/docs/all';
import { compileDoc, withPerFrame } from '../src/engine/doc/compile';
import { markLog, type CreatorState, type FrameId, type Look } from '../src/creator/contract';
import { kitStore } from '../src/creator/kitStore';
import { loadCreatorFonts } from '../src/creator/fonts';
import { inputTiming, renderFrame, stillSeconds, STILL_TIME, type RenderInput } from '../src/engine/render';
import { designSize, type Template } from '../src/engine/types';
import { seqOfLength, seqPages } from '../src/engine/seq';
import { offeredFrames } from '../src/engine/doc/frames';
import { fxImg } from '../src/engine/doc/photofx';
import { CHAT_CROP } from '../src/engine/doc/chatLayouts';
import { jobDoc } from '../src/engine/doc/jobdoc';
import { pairLayersOf, pairLayoutsFor } from '../src/engine/doc/pairLayouts';
import { chatLayoutsFor } from '../src/engine/doc/chatLayouts';
import type { TemplateDoc } from '../src/engine/doc/types';
import { frameSeconds } from '../src/engine/doc/motion';
import '../src/templates/plugins/all';
import { FAKE_KITS } from './creator-kits';
import { baPhoto, chatShot } from './fixtures/photos';

type R = { name: string; pass: boolean; why?: string };
const cv = document.createElement('canvas');
const LOOK = (frame: FrameId): Look => ({ style: 'elegant', size: 'M', frame, swatch: 'tint' });

type Opt = { kit: 'k1' | 'k2' | 'k3'; items: number; per: number; frame: FrameId; layout?: Record<number, string>; hide?: boolean; day1?: boolean; scale?: number; mo?: import('../src/engine/doc/motion').MoClock; text?: Record<string, string> };

function post(doc: TemplateDoc, o: Opt) {
  const kit = FAKE_KITS[o.kit];
  const hi = kit.lang === 'hi';
  const base = compileDoc(doc);
  const tpl: Template = withPerFrame(base, o.per);
  const reel = !base.seq;
  const seq = reel ? [] : seqOfLength(base.seq!, o.items);
  const ids = reel ? Array.from({ length: o.items }, (_, i) => `b${i + 1}`) : seq.map((s) => s.id);
  const pair = doc.items.photo === 2;
  const raw = ids.flatMap((_, i) => (pair ? [baPhoto(i, false), baPhoto(i, true)] : [doc.job === 'cr-love' ? chatShot(i, hi ? 'hi' : kit.lang === 'hinglish' ? 'hinglish' : 'en') : baPhoto(i, true)]));
  const text: Record<string, string> = { ...(o.day1 ? jobDoc(doc.job)!.day1![hi ? 'hi' : 'en'] : Object.fromEntries((doc.fields ?? []).map((f) => [f.key, (f.placeholder ?? f.label)[hi ? 1 : 0]]))), ...(o.text ?? {}) };
  const state: CreatorState = { job: doc.job, fmt: doc.format, look: LOOK(o.frame), type: { pair: 'classic', size: 'M', case: 'normal', align: 'start' }, perFrame: o.per, show: o.hide ? { hideName: true } : {}, ...(o.layout ? { layout: o.layout } : {}) };
  const pages = reel ? 1 : seqPages(tpl.seq!, seq, text);
  const { w, h } = designSize(tpl, undefined, reel ? undefined : pages);
  const k = o.scale ?? 0.5;
  cv.width = Math.round(w * k);
  cv.height = Math.round(h * k);
  const input: RenderInput = { template: tpl, photos: raw, text, accent: tpl.accents[0], watermark: true, ...(reel ? {} : { seq }), creator: { kit, look: state.look, fmt: doc.format, sharp: raw.map(() => true), type: state.type, perFrame: o.per, show: state.show, ...(o.layout ? { layout: o.layout } : {}), ...(o.mo ? { mo: o.mo } : {}) } };
  markLog.marks.length = 0;
  markLog.on = true;
  try {
    renderFrame(cv, input, o.mo ? o.mo.lt : STILL_TIME);
  } finally {
    markLog.on = false;
  }
  return { marks: markLog.marks.slice(), pages, kit };
}

const rgb2lab = (r: number, g: number, b: number): [number, number, number] => {
  const f = (c: number) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const [R, G, B] = [f(r), f(g), f(b)];
  const X = (0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047;
  const Y = 0.2126 * R + 0.7152 * G + 0.0722 * B;
  const Z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883;
  const t = (v: number) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116);
  return [116 * t(Y) - 16, 500 * (t(X) - t(Y)), 200 * (t(Y) - t(Z))];
};
const dE = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const LAB_RED = rgb2lab(255, 0, 0);
const LAB_BLUE = rgb2lab(0, 0, 255);

function nearCount(): { red: number; blue: number } {
  const g = cv.getContext('2d')!;
  const d = g.getImageData(0, 0, cv.width, cv.height).data;
  let red = 0;
  let blue = 0;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 255) continue;
    // cheap gate first (a pixel far from pure red / blue in RGB cannot be within ΔE 10 of it)
    const r = d[i], gg = d[i + 1], b = d[i + 2];
    if (r > 180 && gg < 90 && b < 90) {
      if (dE(rgb2lab(r, gg, b), LAB_RED) <= 10) red++;
    } else if (b > 180 && r < 90 && gg < 90) {
      if (dE(rgb2lab(r, gg, b), LAB_BLUE) <= 10) blue++;
    }
  }
  return { red, blue };
}

const hash = () => {
  const d = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data;
  let h = 2166136261;
  for (let i = 0; i < d.length; i++) h = Math.imul(h ^ d[i], 16777619) >>> 0;
  return h;
};

export async function run(): Promise<R[]> {
  await loadCreatorFonts();
  await document.fonts.ready;
  const out: R[] = [];
  const ours = DOCS.filter((d) => d.job === 'cr-love' || d.job === 'cr-ba');
  out.push({ name: `new docs present: ${ours.map((d) => d.id).join(', ')}`, pass: ours.length === 4 });

  // ---- AC-N3 Day-1 truth
  for (const doc of ours) {
    const bad: string[] = [];
    for (const k of ['k1', 'k2', 'k3'] as const) {
      const kit = FAKE_KITS[k];
      await kitStore.put(kit);
      const per = doc.items.perPage.default;
      const { marks } = post(doc, { kit: k, items: Math.max(2, doc.items.min), per, frame: doc.frames[0], day1: true });
      const ok = (s: string) => s === kit.name || s === kit.handle || s === kit.city || /^\d+ \/ \d+$/.test(s) || (kit.wa && s.includes(kit.wa.number));
      const day1 = Object.values(jobDoc(doc.job)!.day1![kit.lang === 'hi' ? 'hi' : 'en']);
      for (const m of marks) {
        if (m.kind !== 'text' || !m.text) continue;
        const t = m.text.trim();
        if (ok(t) || day1.includes(t) || day1.some((x) => x.toLowerCase() === t.toLowerCase())) continue;
        if (/[\d₹]/.test(t) || /order on whatsapp|व्हाट्सऐप/i.test(t) === false) bad.push(`${k}: "${t}"`);
      }
    }
    out.push({ name: `AC-N3 Day-1 draft invents nothing: ${doc.id}`, pass: !bad.length, why: bad.join(' | ') });
  }

  // ---- AC-N5 motion None = still; t = 0 of the video is the settle pose (not empty)
  for (const doc of ours) {
    await kitStore.put(FAKE_KITS.k1);
    const o: Opt = { kit: 'k1', items: 2, per: doc.items.perPage.default, frame: doc.frames[0] };
    post(doc, o);
    const still = hash();
    // a cut reel's still is one of its own cuts: the None probe samples that moment (another cut shows another item), and again a few frames later
    const tpl = compileDoc(doc);
    const timing = inputTiming({ template: tpl });
    const at = tpl.beat && timing ? stillSeconds(tpl.beat, timing) : 0.5;
    post(doc, { ...o, mo: { lt: at, T: frameSeconds(2), first: true, level: 'none' } });
    const none = hash();
    let held = none;
    if (timing) {
      const cutOf = (f: number) => (f >= timing.outroFrame ? -1 : timing.cutFrames.filter((c) => c <= f).length);
      const f = Math.round(at * 30);
      const f2 = cutOf(f + 3) === cutOf(f) ? f + 3 : f - 3;
      if (cutOf(f2) !== cutOf(f)) held = 0;
      else {
        post(doc, { ...o, mo: { lt: f2 / 30, T: frameSeconds(2), first: true, level: 'none' } });
        held = hash();
      }
    }
    post(doc, { ...o, mo: { lt: 0, T: frameSeconds(2), first: true, level: 'lively' } });
    const g = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data;
    let paint = 0;
    for (let i = 0; i < g.length; i += 64) if (Math.abs(g[i] - g[0]) + Math.abs(g[i + 1] - g[1]) > 24) paint++;
    out.push({ name: `AC-N5 motion None = still, t=0 not empty: ${doc.id}`, pass: still === none && held === none && paint > 20, why: `still ${still} none ${none} held ${held} paint ${paint}` });
  }

  // ---- AC-N6 privacy of the chat screenshot
  for (const doc of ours.filter((d) => d.job === 'cr-love')) {
    const fails: string[] = [];
    let n = 0;
    for (const k of ['k1', 'k2', 'k3'] as const) {
      await kitStore.put(FAKE_KITS[k]);
      for (const per of doc.items.perPage.allowed)
        for (const l of chatLayoutsFor(per))
          for (const frame of offeredFrames(doc) as FrameId[])
            for (const hide of [false, true]) {
              post(doc, { kit: k, items: 3, per, frame, layout: { [per]: l.id }, hide, scale: 0.4 });
              const c = nearCount();
              n++;
              if (c.red || c.blue) fails.push(`${k} per${per} ${l.id} ${frame} hide=${hide}: red ${c.red} blue ${c.blue}`);
            }
    }
    out.push({ name: `AC-N6 no red/blue pixel of the screenshot bands (${n} draws): ${doc.id}`, pass: !fails.length && n > 0, why: fails.slice(0, 5).join(' | ') });
  }
  // a long price never covers the name: every before/after view, Post and Reel, 1 and 2 pairs
  for (const doc of DOCS.filter((d) => d.job === 'cr-ba' && (d.format === 'feed45' || d.format === 'reel916'))) {
    const fails: string[] = [];
    let n = 0;
    const name = 'हाथ से बना मिट्टी का बड़ा गमला';
    for (const price of ['₹12,500 से शुरू', '₹1,25,000 onwards', '₹12,500 per piece, free delivery', '₹1,25,000 per piece with free delivery'])
      for (const pairs of [1, 2])
        for (const l of pairLayoutsFor(doc.format === 'reel916' ? 1 : pairs)) {
          const per = doc.format === 'reel916' ? 1 : pairs;
          const text = Object.fromEntries(Array.from({ length: pairs }, (_, i) => [[`b${i + 1}.name`, name], [`b${i + 1}.price`, price]]).flat());
          const { marks } = post(doc, { kit: 'k2', items: pairs, per, frame: 'print', layout: { [per]: l.id }, text });
          const pills = marks.filter((m) => m.kind === 'opaque' && m.tag === 'price');
          const names = marks.filter((m) => m.kind === 'text' && m.tag !== 'price' && name.includes(m.text.replace(/…$/, '').trim()));
          n++;
          if (!pills.length || !names.length) fails.push(`${pairs} pair(s) ${l.id} ${price}: nothing to compare (${names.length} name, ${pills.length} price)`);
          else if (names.some((a) => pills.some((b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h))) fails.push(`${pairs} pair(s) ${l.id} ${price}`);
        }
    out.push({ name: `long price never covers the name (${n} draws): ${doc.id}`, pass: !fails.length && n > 0, why: fails.join(' | ') });
  }
  // the header is a fixed size on screen: on a short phone (9:16) it is taller than 12% of the picture and must still be gone
  {
    const left = ([[1080, 1920, 300], [1080, 2400, 300], [720, 1280, 200], [1080, 2400, 335], [1080, 1717, 292], [1080, 1620, 292], [1080, 1436, 292]] as const).map(([w, h, head]) => {
      const el = document.createElement('canvas');
      el.width = w;
      el.height = h;
      const g = el.getContext('2d')!;
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#ff0000';
      g.fillRect(0, 0, w, head);
      const o = fxImg({ el, w, h } as unknown as Parameters<typeof fxImg>[0], CHAT_CROP)!;
      const d = (o.el as HTMLCanvasElement).getContext('2d')!.getImageData(0, 0, 1, 1).data;
      return `${w}x${h}:${d[1] === 255 ? 'cut' : 'LEFT'}`;
    });
    out.push({ name: 'AC-N6 header cut at 9:16, 9:20 and screenshots trimmed at the bottom', pass: !left.some((x) => x.endsWith('LEFT')), why: left.join(' ') });
  }
  // the fixture really has the bands (a test that cannot fail is no test): the raw screenshot is full of red and blue
  {
    const s = chatShot(0, 'en');
    const g = (s.el as HTMLCanvasElement).getContext('2d')!;
    const top = g.getImageData(10, 10, 1, 1).data;
    const bot = g.getImageData(10, s.h - 10, 1, 1).data;
    out.push({ name: 'AC-N6 fixture: red top band, blue bottom band', pass: top[0] === 255 && top[1] === 0 && bot[2] === 255 && bot[0] === 0 });
  }
  // ...and the checker can fail: without the crop the same pixels would be counted
  {
    const fc = document.createElement('canvas');
    fc.width = 200;
    fc.height = 200;
    const g = fc.getContext('2d')!;
    g.fillStyle = '#ff0000';
    g.fillRect(0, 0, 200, 200);
    const keep = cv.width;
    const saved = document.createElement('canvas');
    saved.width = cv.width;
    saved.height = cv.height;
    cv.width = 200;
    cv.height = 200;
    cv.getContext('2d')!.drawImage(fc, 0, 0);
    const c = nearCount();
    cv.width = keep;
    out.push({ name: 'AC-N6 self-test: the counter sees a pure red picture', pass: c.red === 40000 });
  }

  // ---- AC-N7 pairs: same frame + zoom for both halves, split divider 4 px Paper at x 538..542
  {
    const bad: string[] = [];
    for (const n of [1, 2])
      for (const l of pairLayoutsFor(n)) {
        const ls = pairLayersOf(l.id, n, { x: 72, y: 150, w: 936, h: 1020 }, false, 'print');
        for (let i = 0; i < n; i++) {
          const a = ls.filter((x) => x.k === 'photo' && x.index === i && x.half === 0)[0];
          const b = ls.filter((x) => x.k === 'photo' && x.index === i && x.half === 1)[0];
          if (a?.k !== 'photo' || b?.k !== 'photo' || a.zoom !== b.zoom || JSON.stringify(a.frames) !== JSON.stringify(b.frames)) bad.push(`${l.id}/${n} pair ${i}`);
        }
      }
    out.push({ name: 'AC-N7 both halves of a pair: same frame and zoom, every pair layout', pass: !bad.length, why: bad.join(', ') });
    const split = pairLayersOf('split', 1, { x: 72, y: 150, w: 936, h: 1020 }, false).find((x) => x.k === 'shape' && x.shape === 'vrule');
    const okBox = split?.k === 'shape' && split.box.x === 538 && split.box.w === 4 && split.col === 'paper';
    const doc = DOCS.find((d) => d.id === 'cr-ba')!;
    await kitStore.put(FAKE_KITS.k1);
    post(doc, { kit: 'k1', items: 1, per: 1, frame: 'print', layout: { 1: 'split' }, scale: 3 }); // 3 px per design unit = the 1080 px export
    const px = (x: number) => Array.from(cv.getContext('2d')!.getImageData(x, 300, 1, 1).data.slice(0, 3));
    const paper = FAKE_KITS.k1.colour.paper.replace('#', '').match(/../g)!.map((h) => parseInt(h, 16));
    const near = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 12;
    out.push({ name: 'AC-N7 split divider: 4 px Paper at x 538..542 (pixels 538..541 paper, 536 and 543 photo)', pass: okBox && [538, 539, 540, 541].every((x) => near(px(x), paper)) && !near(px(536), paper) && !near(px(543), paper), why: `x538 ${px(538)} x541 ${px(541)} x536 ${px(536)} x543 ${px(543)} paper ${paper}` });
  }
  await kitStore.del();
  return out;
}
(window as unknown as { factoryF3: typeof run }).factoryF3 = run;
