/* Page side of qa/f6-sheet.mjs (factory F6 evidence): contact sheets of the 4 new jobs x kits on a synthetic UGLY photo set (real samples, degraded here; nothing committed), profile-grid crops, perf. */
import { DOCS } from '../src/templates/creator/docs/all';
import { compileDoc, withPerFrame } from '../src/engine/doc/compile';
import { markLog, type CreatorState, type FrameId, type Look, type Mark } from '../src/creator/contract';
import { kitStore } from '../src/creator/kitStore';
import { loadCreatorFonts } from '../src/creator/fonts';
import { renderFrame, STILL_TIME, type RenderInput } from '../src/engine/render';
import { designSize, type Img, type Template } from '../src/engine/types';
import { seqOfLength, seqPages } from '../src/engine/seq';
import { jobDoc, sampleOf } from '../src/engine/doc/jobdoc';
import { JOBS } from '../src/creator/jobs';
import { TEMPLATES } from '../src/templates';
import '../src/templates/plugins/all';
import { FAKE_KITS } from './creator-kits';
import { chatShot } from './fixtures/photos';

const UGLY = ['cake-candles.dc1616', 'biryani.66f779', 'chaat.f3d2e7', 'bangles-hands.15f17f', 'bottle-steel.580ea3', 'dupatta-turned.3c1b69', 'mithai.254583', 'thali.87e867', 'mehendi-hands.dbcc4d', 'kulhad-chai.8d6dc6', 'market-spice.cb7c95', 'dosa-breakfast.8ab676'];
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const cache = new Map<string, Img>();
/** A budget-phone shot: dark, low-res (upscaled), noisy, a striped bedsheet strip, clutter blobs, a tilt. */
async function ugly(i: number): Promise<Img> {
  const name = UGLY[i % UGLY.length];
  if (cache.has(name)) return cache.get(name)!;
  const blob = await (await fetch(`/samples/full/${name}.jpg`)).blob();
  const src = await createImageBitmap(blob);
  const W = 1000, H = 1250;
  const small = document.createElement('canvas');
  small.width = 300; small.height = 375;
  const sg = small.getContext('2d')!;
  const r = Math.max(300 / src.width, 375 / src.height);
  sg.filter = 'brightness(0.5) contrast(0.8) saturate(0.7)';
  sg.drawImage(src, (300 - src.width * r) / 2, (375 - src.height * r) / 2, src.width * r, src.height * r);
  sg.filter = 'none';
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = true;
  g.save(); g.translate(W / 2, H / 2); g.rotate((rnd() - 0.5) * 0.12); g.drawImage(small, -W * 0.55, -H * 0.55, W * 1.1, H * 1.1); g.restore();
  // bedsheet: stripes on the bottom third; clutter blobs
  for (let y = H * 0.68; y < H; y += 18) { g.fillStyle = `hsla(${(i * 47) % 360} 30% ${30 + rnd() * 20}% / .45)`; g.fillRect(0, y, W, 9); }
  for (let k = 0; k < 7; k++) { g.fillStyle = `hsla(${rnd() * 360} 30% ${20 + rnd() * 30}% / .55)`; g.beginPath(); g.ellipse(rnd() * W, rnd() * H, 30 + rnd() * 90, 20 + rnd() * 70, rnd() * 3, 0, 7); g.fill(); }
  const d = g.getImageData(0, 0, W, H);
  for (let p = 0; p < d.data.length; p += 4) { const n = (rnd() - 0.5) * 40; d.data[p] += n; d.data[p + 1] += n; d.data[p + 2] += n; }
  g.putImageData(d, 0, 0);
  const im: Img = { el: c, w: W, h: H, info: { ow: 1000, oh: 1250, state: 'done', refine: 'none', kind: 'none', faces: [], focus: { x: 0.5, y: 0.5 } } } as Img;
  cache.set(name, im);
  return im;
}

const LOOK = (frame: FrameId): Look => ({ style: 'elegant', size: 'M', frame, swatch: 'tint' });
type Req = { doc: string; kit: 'k1' | 'k2' | 'k3'; items: number; times?: number[]; frame?: number; scale?: number; day1?: boolean; plain?: boolean };
type Rendered = { canvases: HTMLCanvasElement[]; marks: Mark[][]; w: number; h: number };

async function photosFor(doc: (typeof DOCS)[number], n: number, kit: (typeof FAKE_KITS)['k1'], plain?: boolean): Promise<Img[]> {
  const hi = kit.lang === 'hi';
  const out: Img[] = [];
  for (let i = 0; i < n; i++) {
    if (doc.job === 'cr-love') out.push(chatShot(i, hi ? 'hi' : kit.lang === 'hinglish' ? 'hinglish' : 'en'));
    else if (doc.items.photo === 2) out.push(await ugly(i * 2), await ugly(i * 2 + 1));
    else out.push(await ugly(i));
  }
  void plain;
  return out;
}

const ITEMW: Record<'en' | 'hi', [string, string][]> = { en: [['Chocolate truffle', '₹1,100'], ['Red velvet slice', '₹180'], ['Lotus Biscoff jar', '₹450'], ['Brownie box', '₹380']], hi: [['फ़ज ब्राउनीज़ का डिब्बा', '₹380'], ['इंडिगो बांधनी दुपट्टा', '₹1,450'], ['दिसंबर की दुल्हन बुकिंग', '₹5,100 से'], ['हाथ की मेहंदी', '₹600']] };

async function draw(r: Req, perf = false): Promise<Rendered> {
  await loadCreatorFonts();
  await document.fonts.ready;
  const doc = DOCS.find((d) => d.job + '-' + d.format === r.doc)!;
  const kit = FAKE_KITS[r.kit];
  await kitStore.put(kit);
  const hi = kit.lang === 'hi';
  const base = compileDoc(doc);
  const per = doc.items.perPage.default;
  const tpl: Template = withPerFrame(base, per);
  const reel = !base.seq;
  const seq = reel ? [] : seqOfLength(base.seq!, r.items);
  const ids = reel ? Array.from({ length: r.items }, (_, i) => `b${i + 1}`) : seq.map((s) => s.id);
  const raw = await photosFor(doc, r.items, kit);
  const jd = jobDoc(doc.job)!;
  const words = r.day1 ? { ...(jd.day1?.[hi ? 'hi' : 'en'] ?? {}) } : { ...Object.fromEntries((doc.fields ?? []).map((f) => [f.key, (f.placeholder ?? f.label)[hi ? 1 : 0]])), ...sampleOf(jd, kit) };
  if (!r.day1 && r.items > 1 && !doc.items.photo || (!r.day1 && doc.job === 'cr-fest' && r.items > 1)) ids.forEach((id, i) => { const w = ITEMW[hi ? 'hi' : 'en'][i % 4]; words[`${id}.name`] = w[0]; words[`${id}.price`] = w[1]; });
  const frame = (doc.frames[r.frame ?? 0] ?? doc.frames[0]) as FrameId;
  const state: CreatorState = { job: doc.job, fmt: doc.format, look: LOOK(frame), type: { pair: 'classic', size: 'M', case: 'normal', align: 'start' }, perFrame: per, show: {} };
  const pages = reel ? 1 : seqPages(tpl.seq!, seq, words);
  const { w, h } = designSize(tpl, undefined, reel ? undefined : pages);
  const slideW = w / pages;
  const times = reel ? r.times ?? [0.4, 1.2, 2.0, 5.5] : [STILL_TIME];
  const canvases: HTMLCanvasElement[] = [];
  const marks: Mark[][] = [];
  for (const t of times)
    for (let s = 0; s < pages; s++) {
      const cv = document.createElement('canvas');
      cv.width = 1080;
      cv.height = Math.round((1080 * h) / slideW);
      const input: RenderInput = { template: tpl, photos: raw, text: words, accent: tpl.accents[0], watermark: true, ...(reel ? {} : { seq }), creator: { kit, look: state.look, fmt: doc.format, sharp: raw.map(() => false), type: state.type, perFrame: per, show: state.show } } as RenderInput;
      markLog.marks.length = 0;
      markLog.on = !perf;
      try { renderFrame(cv, input, t, pages > 1 ? { x: s * slideW, w: slideW } : undefined); } finally { markLog.on = false; }
      canvases.push(cv);
      marks.push(markLog.marks.slice());
    }
  return { canvases, marks, w: slideW, h };
}

/** Cheap lint on the logged marks (design px): text under the 26 px floor, text boxes that overlap each other, text boxes outside the canvas. */
function lint(m: Mark[], W: number, H: number) {
  const tx = m.filter((x) => x.kind === 'text' && x.text && x.text.trim());
  const bad: string[] = [];
  for (const t of tx) {
    const s = (t.px ?? 0);
    if (s && s < 26) bad.push(`floor ${Math.round(s)}px "${t.text!.slice(0, 18)}"`);
    if (t.x < -2 || t.y < -2 || t.x + t.w > W + 2 || t.y + t.h > H + 2) bad.push(`outside "${t.text!.slice(0, 18)}"`);
  }
  for (let i = 0; i < tx.length; i++) for (let j = i + 1; j < tx.length; j++) {
    const a = tx[i], b = tx[j];
    const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
    const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    if (ox > 4 && oy > 4) bad.push(`overlap "${a.text!.slice(0, 14)}" x "${b.text!.slice(0, 14)}"`);
  }
  return bad;
}

const JPEG = (c: HTMLCanvasElement) => c.toDataURL('image/jpeg', 0.82).split(',')[1];

/** A contact sheet: a row of tiles per (items, kit) request; caption + lint under each. */
export async function sheet(title: string, reqs: Req[]): Promise<{ b64: string; lint: string[] }> {
  const rows: { cap: string; r: Rendered }[] = [];
  for (const r of reqs) rows.push({ cap: `${r.doc} ${r.kit}${r.kit === 'k3' ? ' (Hindi)' : ''} · ${r.day1 ? 'Day-1 empty draft' : r.items + ' item' + (r.items > 1 ? 's' : '')}`, r: await draw(r) });
  const pad = 16, cap = 34;
  const K = 0.4;
  const widths = rows.map((x) => x.r.canvases.reduce((a, c) => a + c.width * K + pad, pad));
  const W = Math.max(...widths, 700);
  const heights = rows.map((x) => cap + Math.max(...x.r.canvases.map((c) => c.height * K)) + pad);
  const out = document.createElement('canvas');
  out.width = W; out.height = 44 + heights.reduce((a, b) => a + b, 0);
  const g = out.getContext('2d')!;
  g.fillStyle = '#d9d6d0'; g.fillRect(0, 0, out.width, out.height);
  g.fillStyle = '#111'; g.font = '700 24px sans-serif'; g.fillText(title, pad, 30);
  const L: string[] = [];
  let y = 44;
  rows.forEach((x, ri) => {
    g.fillStyle = '#111'; g.font = '600 18px sans-serif'; g.fillText(x.cap, pad, y + 22);
    let px = pad;
    x.r.canvases.forEach((c, ci) => { g.drawImage(c, px, y + cap, c.width * K, c.height * K); px += c.width * K + pad; const l = lint(x.r.marks[ci], c.width, c.height); if (l.length) L.push(`${x.cap} [tile ${ci + 1}]: ${[...new Set(l)].join('; ')}`); });
    y += heights[ri];
  });
  return { b64: JPEG(out), lint: L };
}

/** Profile grid: the cover (first frame) of each feed45 post cropped to 3:4 about the centre, dimmed outside; reports text marks the crop would cut. */
export async function profileGrid(docs: string[]): Promise<{ b64: string; lint: string[] }> {
  const tiles: { cap: string; c: HTMLCanvasElement; cut: string[] }[] = [];
  const L: string[] = [];
  for (const d of docs) for (const kit of ['k1', 'k2', 'k3'] as const) {
    const r = await draw({ doc: d, kit, items: 2 });
    const c = r.canvases[0];
    const cw = Math.round(c.height * 0.75), x0 = Math.round((c.width - cw) / 2);
    const cut = r.marks[0].filter((m) => m.kind === 'text' && m.text?.trim() && (m.x < x0 || m.x + m.w > x0 + cw)).map((m) => m.text!.slice(0, 20));
    const t = document.createElement('canvas');
    t.width = c.width; t.height = c.height;
    const g = t.getContext('2d')!;
    g.drawImage(c, 0, 0);
    g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 0, x0, c.height); g.fillRect(x0 + cw, 0, c.width - x0 - cw, c.height);
    g.strokeStyle = '#0f0'; g.lineWidth = 2; g.strokeRect(x0, 1, cw, c.height - 2);
    if (cut.length) L.push(`${d} ${kit}: 3:4 crop cuts "${cut.join('", "')}"`);
    const sm = document.createElement('canvas');
    sm.width = Math.round(t.width * 0.4); sm.height = Math.round(t.height * 0.4);
    sm.getContext('2d')!.drawImage(t, 0, 0, sm.width, sm.height);
    tiles.push({ cap: `${d} ${kit}`, c: sm, cut });
  }
  const pad = 14, cols = 3, cw = tiles[0].c.width, ch = tiles[0].c.height;
  const rows = Math.ceil(tiles.length / cols);
  const out = document.createElement('canvas');
  out.width = pad + cols * (cw + pad); out.height = 40 + rows * (ch + 30 + pad);
  const g = out.getContext('2d')!;
  g.fillStyle = '#d9d6d0'; g.fillRect(0, 0, out.width, out.height);
  g.fillStyle = '#111'; g.font = '700 22px sans-serif'; g.fillText('Profile grid: 4:5 feed cover, green = the 3:4 crop (sides dimmed)', pad, 28);
  tiles.forEach((t, i) => { const x = pad + (i % cols) * (cw + pad), y = 40 + Math.floor(i / cols) * (ch + 30 + pad); g.fillStyle = '#111'; g.font = '600 16px sans-serif'; g.fillText(t.cap + (t.cut.length ? '  CUT TEXT' : ''), x, y + 18); g.drawImage(t.c, x, y + 26); });
  return { b64: JPEG(out), lint: L };
}

/** AC-N3 stand-in (no qa/day1-true.mjs): an empty Day-1 draft per job x kit, exported frame; every text mark with a digit or a price must be the kit's own. */
export async function day1() {
  const out: string[] = [];
  for (const d of DOCS.filter((x) => /^(cr-love|cr-ba|cr-reel|cr-fest)$/.test(x.job)))
    for (const k of ['k1', 'k2', 'k3'] as const) {
      const kit = FAKE_KITS[k];
      const r = await draw({ doc: d.job + '-' + d.format, kit: k, items: Math.max(1, d.items.min), day1: true });
      const dd = Object.values(jobDoc(d.job)!.day1?.[kit.lang === 'hi' ? 'hi' : 'en'] ?? {});
      const ok = (s: string) => s === kit.name || s === kit.handle || s === kit.city || /^\d+ \/ \d+$/.test(s) || (kit.wa && s.includes(kit.wa.number)) || dd.includes(s);
      for (const ms of r.marks) for (const m of ms) if (m.kind === 'text' && m.text && /[\d₹]/.test(m.text) && !ok(m.text.trim())) out.push(`${d.id} ${k}: "${m.text.trim()}"`);
    }
  return out;
}

const median = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const p95 = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length * 0.95)];
/** Draw time (p95 ms of `n` draws, after warm-up) of every variant: the 4 older jobs by template, the new docs by doc. Called with CPU x4 on. */
export async function perf(n = 30) {
  await loadCreatorFonts();
  await document.fonts.ready;
  const kit = FAKE_KITS.k1;
  await kitStore.put(kit);
  const raw = await Promise.all([0, 1, 2].map((i) => ugly(i)));
  const look: Look = LOOK('print');
  const time = (f: () => void) => { for (let i = 0; i < 4; i++) f(); const xs: number[] = []; for (let i = 0; i < n; i++) { const t = performance.now(); f(); xs.push(performance.now() - t); } return Math.round(p95(xs) * 10) / 10; };
  const res: Record<string, number> = {};
  const cv = document.createElement('canvas');
  for (const job of ['cr-newin', 'cr-offer', 'cr-restock', 'cr-prices'] as const)
    for (const fmt of JOBS[job].formats) {
      const tpl = TEMPLATES.find((t) => t.id === JOBS[job].templateOf[fmt]) as Template;
      const count = job === 'cr-offer' ? 3 : 1;
      const seq = tpl.seq ? seqOfLength(tpl.seq, count) : undefined;
      const ids = seq ? seq.map((s) => s.id) : ['b1'];
      const text: Record<string, string> = { ...JOBS[job].sample(kit) };
      ids.forEach((id) => { text[`${id}.name`] = 'Truffle cake'; text[`${id}.price`] = '₹450'; });
      const pages = seq ? seqPages(tpl.seq!, seq, text) : 1;
      const { w, h } = designSize(tpl, undefined, seq ? pages : undefined);
      res[`${job}/${fmt}`] = time(() => { cv.width = 432; cv.height = Math.round((432 * h) / (w / pages)); renderFrame(cv, { template: tpl, photos: raw.slice(0, Math.max(count, 1)), text, accent: tpl.accents[0], watermark: false, ...(seq ? { seq } : {}), creator: { kit, look, fmt, sharp: [false, false, false], perFrame: tpl.seq?.perPage ?? 1 } } as RenderInput, STILL_TIME, pages > 1 ? { x: 0, w: w / pages } : undefined); });
    }
  for (const d of DOCS.filter((x) => /^(cr-love|cr-ba|cr-reel|cr-fest)$/.test(x.job))) {
    const base = compileDoc(d);
    const tpl = withPerFrame(base, d.items.perPage.default);
    const reel = !base.seq;
    const count = d.job === 'cr-fest' ? 1 : 3;
    const seq = reel ? undefined : seqOfLength(base.seq!, count);
    const ids = seq ? seq.map((s) => s.id) : ['b1', 'b2', 'b3'].slice(0, count);
    const ph = await photosFor(d, count, kit);
    const text: Record<string, string> = { ...Object.fromEntries((d.fields ?? []).map((f) => [f.key, (f.placeholder ?? f.label)[0]])), ...sampleOf(jobDoc(d.job)!, kit) };
    ids.forEach((id) => { text[`${id}.name`] = 'Truffle cake'; text[`${id}.price`] = '₹450'; });
    const pages = seq ? seqPages(tpl.seq!, seq, text) : 1;
    const { w, h } = designSize(tpl, undefined, seq ? pages : undefined);
    res[`NEW ${d.id}`] = time(() => { cv.width = 432; cv.height = Math.round((432 * h) / (w / pages)); renderFrame(cv, { template: tpl, photos: ph, text, accent: tpl.accents[0], watermark: false, ...(seq ? { seq } : {}), creator: { kit, look: LOOK(d.frames[0] as FrameId), fmt: d.format, sharp: ph.map(() => false), perFrame: d.items.perPage.default } } as RenderInput, reel ? 2.0 : STILL_TIME, pages > 1 ? { x: 0, w: w / pages } : undefined); });
  }
  const old = Object.entries(res).filter(([k]) => !k.startsWith('NEW')).map(([, v]) => v);
  return { res, oldMedian: median(old) };
}
const W = window as unknown as Record<string, unknown>;
W.sheet = sheet; W.profileGrid = profileGrid; W.day1 = day1; W.perf = perf;
W.dbg = async () => { const r = await draw({ doc: 'cr-fest-feed45', kit: 'k1', items: 1 }); return { w: r.w, h: r.h, cw: r.canvases[0].width, m: r.marks[0].filter((m) => m.kind === 'text').map((m) => [m.text, Math.round(m.x), Math.round(m.y), Math.round(m.w), Math.round(m.h), m.px]) }; };
