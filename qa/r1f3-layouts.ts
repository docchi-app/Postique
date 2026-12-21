/* R1 fix-3 self-check (page side): every photos-per-frame count x layout x frame x both aspects, drawn by the REAL doc engine (compileDoc + renderFrame, creator.layout) and run through
 * the creator rules (26 px floor, safe zone, text on text, text on photo, covered, loud) plus: no slot ratio < 0.5, nothing outside the canvas, photos not tiny, header/foot clear. */
import { markLog, type CreatorState, type CreatorType, type Fmt, type FrameId, type Look } from '../src/creator/contract';
import { kitStore } from '../src/creator/kitStore';
import { loadCreatorFonts } from '../src/creator/fonts';
import { renderFrame, STILL_TIME, type RenderInput } from '../src/engine/render';
import { designSize, type Img } from '../src/engine/types';
import { seqOfLength, seqPages } from '../src/engine/seq';
import { compileDoc, withPerFrame } from '../src/engine/doc/compile';
import { offeredFrames } from '../src/engine/doc/frames';
import type { TemplateDoc } from '../src/engine/doc/types';
import { defaultLayout, layoutsFor, pickLayout, skipOf, slotsOf } from '../src/engine/doc/layouts';
import { FAKE_KITS, LONG_NAME } from './creator-kits';
import { checkMarks } from './creator-rules';
import '../src/templates/plugins/all';
import feed from '../src/templates/creator/docs/cr-newin.json';
import ofeed from '../src/templates/creator/docs/offer-feed45.json';
import ostatus from '../src/templates/creator/docs/offer-status916.json';
import oreel from '../src/templates/creator/docs/offer-reel916.json';
import status from '../src/templates/creator/docs/cr-newin-status916.json';
import rfeed from '../src/templates/creator/docs/cr-restock-feed45.json';
import rstatus from '../src/templates/creator/docs/cr-restock.json';

const skipOfDoc = (d: TemplateDoc) => {
  const l = d.body.find((x) => x.k === 'items' && x.layouts);
  return l && l.k === 'items' ? skipOf(l) : [];
};
const DOCS = [feed, status, rfeed, rstatus, ofeed, ostatus, oreel] as unknown as TemplateDoc[];
const NAMES = { en: ['Dark chocolate truffle', 'Gulkand pista tart', 'Red velvet slice', 'Lotus Biscoff jar', 'Walnut brownie box'], hi: ['दुल्हन मेहंदी', 'अरेबिक मेहंदी', 'हाथ की मेहंदी', 'फ़ेशियल', 'थ्रेडिंग'] };
const PRICES = ['₹1,100', '₹450 / kg', '₹90', '₹2,100', '₹60'];
const type: CreatorType = { pair: 'classic', size: 'M', case: 'normal', align: 'start' };
const canvas = document.createElement('canvas');

function photo(i: number): Img {
  const c = document.createElement('canvas');
  c.width = 1200;
  c.height = 1500;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 1200, 1500);
  grad.addColorStop(0, ['#d9b48a', '#b98a64', '#c9a58a'][i % 3]);
  grad.addColorStop(1, '#6b4a33');
  g.fillStyle = grad;
  g.fillRect(0, 0, 1200, 1500);
  g.fillStyle = '#f1e4cf';
  g.beginPath();
  g.ellipse(600, 800, 420, 330, 0, 0, 7);
  g.fill();
  return { el: c, w: 1200, h: 1500, info: { ow: 2000, oh: 2500, state: 'done', refine: 'none', kind: 'none', faces: [], focus: { x: 0.5, y: 0.55 } } } as unknown as Img;
}

export type Combo = { doc: TemplateDoc; per: number; items: number; layout: string | undefined; frame: FrameId; kit: string; long: boolean; bold: boolean };
export function drawOne(c: Combo, scale = 0.3) {
  const kit = FAKE_KITS[c.kit as 'k1'];
  const hi = kit.lang === 'hi';
  const doc = c.doc;
  const tall = doc.format !== 'feed45';
  const base = compileDoc(doc);
  const tpl = withPerFrame(base, c.per);
  const reel = doc.format === 'reel916'; // one page, every item on it: no seq, items are b1..bN
  const seq = reel ? undefined : seqOfLength(base.seq!, c.items);
  const ids = seq ? seq.map((s) => s.id) : Array.from({ length: c.items }, (_, i) => `b${i + 1}`);
  const look: Look = { style: c.bold ? 'bold' : 'elegant', size: 'M', frame: c.frame, swatch: 'tint' };
  const layout = c.layout ? { [c.per]: c.layout } : undefined;
  const raw = ids.map((_, i) => photo(i));
  const text: Record<string, string> = {};
  for (const f of doc.fields ?? []) if (!f.optional) text[f.key] = (f.placeholder ?? f.label)[hi ? 1 : 0];
  ids.forEach((id, i) => {
    const names = hi ? NAMES.hi : NAMES.en;
    text[`${id}.name`] = c.long && i === 0 ? (hi ? LONG_NAME.hi : LONG_NAME.en) : names[i % names.length];
    text[`${id}.price`] = PRICES[i % PRICES.length];
  });
  const pages = seq ? seqPages(tpl.seq!, seq, text) : 1;
  const { w, h } = designSize(tpl, undefined, pages);
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const state: CreatorState = { job: doc.job, fmt: doc.format as Fmt, look, type, perFrame: c.per, show: {}, ...(layout ? { layout } : {}) };
  const input: RenderInput = { template: tpl, photos: raw, text, accent: tpl.accents[0], watermark: false, ...(seq ? { seq } : {}), creator: { kit, look, fmt: state.fmt, sharp: raw.map(() => true), type, perFrame: c.per, ...(layout ? { layout } : {}), show: {} } };
  markLog.marks.length = 0;
  markLog.on = true;
  try {
    renderFrame(canvas, input, STILL_TIME);
  } finally {
    markLog.on = false;
  }
  const marks = markLog.marks.slice();
  const fails: string[] = [];
  const noFull = skipOfDoc(doc);
  const full = pickLayout(layout, c.per, tall, noFull) === 'full' && c.items >= 1;
  const v = checkMarks(marks, state.fmt, pages);
  // full bleed: the name sits on the photo by design (under the bottom shade); every other layout must keep words off the photos
  for (const f of v.fails) if (!(full && /^text on photo/.test(f))) fails.push(f);
  const H = tall ? 1920 : 1350;
  for (const m of marks) {
    if (m.w <= 0 || m.h <= 0) continue;
    const slideX = Math.min(pages - 1, Math.max(0, Math.floor((m.x + m.w / 2) / 1080))) * 1080;
    if (m.x < slideX - 1 || m.x + m.w > slideX + 1081 || m.y < -1 || m.y + m.h > H + 1) if (m.kind !== 'shade') fails.push(`outside canvas: ${m.kind} ${m.tag ?? ''} [${m.x | 0},${m.y | 0},${(m.w) | 0},${(m.h) | 0}]`);
  }
  // Restock: the round stamp must be whole inside its slide and clear of every word, price and the wordmark (it may sit on photos)
  const st = marks.find((m) => m.tag === 'stamp' || m.tag === 'number disc');
  if (st) {
    const inside = (m: { x: number; y: number; w: number; h: number }) => m.x >= st.x - 1 && m.y >= st.y - 1 && m.x + m.w <= st.x + st.w + 1 && m.y + m.h <= st.y + st.h + 1;
    const sx = Math.floor((st.x + st.w / 2) / 1080) * 1080;
    if (st.x < sx + 40 || st.x + st.w > sx + (state.fmt === 'reel916' ? 906 : 1040) || st.y < 40 || st.y + st.h > H - 40) fails.push(`stamp near/outside the canvas edge [${st.x | 0},${st.y | 0},${st.w | 0}]`);
    for (const m of marks) {
      if (m === st || m.w <= 0 || m.h <= 0 || inside(m)) continue;
      if (m.tag !== 'stamp' && Math.abs(m.x + m.w / 2 - (st.x + st.w / 2)) < 20 && Math.abs(m.y + m.h / 2 - (st.y + st.h / 2)) < 20) continue; // the ring text's own box (a little wider than the disc)
      if (!['text', 'label', 'logo', 'opaque'].includes(m.kind)) continue;
      if (m.x < st.x + st.w && st.x < m.x + m.w && m.y < st.y + st.h && st.y < m.y + m.h) fails.push(`stamp overlaps ${m.kind} ${m.tag ?? ''} [${m.x | 0},${m.y | 0},${m.w | 0},${m.h | 0}]`);
    }
  }
  // Offer: the number disc (at its peak pulse size, ring included) covers at most 25 % of any product photo
  if (st && st.tag === 'number disc') {
    const r = (st.w / 2) * 1.0764;
    const cxm = st.x + st.w / 2;
    const cym = st.y + st.h / 2;
    for (const m of marks) {
      if (m.kind !== 'photo' || m.tag === 'breakout' || m.w <= 0 || m.h <= 0) continue;
      let a = 0;
      for (let x = Math.max(m.x, cxm - r) + 2; x < Math.min(m.x + m.w, cxm + r); x += 4) {
        const h = Math.sqrt(Math.max(0, r * r - (x - cxm) ** 2));
        a += 4 * Math.max(0, Math.min(m.y + m.h, cym + h) - Math.max(m.y, cym - h));
      }
      const share = a / (m.w * m.h);
      if (share > 0.25) fails.push(`number disc covers ${Math.round(share * 100)}% of a photo [${m.x | 0},${m.y | 0},${m.w | 0}x${m.h | 0}]`);
    }
    if (st.x + st.w / 2 + r > sx0(st) + (state.fmt === 'reel916' ? 906 : 1040)) fails.push('number disc at its pulse peak passes the right limit');
  }
  // body pages only (the order-steps tail page shows a small recap photo by design)
  const body = Math.ceil(c.items / c.per);
  const ph = marks.filter((m) => m.kind === 'photo' && m.x + m.w / 2 < body * 1080);
  const flaggedDoc = doc.body.some((l) => l.k === 'items' && (l as { layouts?: boolean }).layouts);
  for (const m of ph) if (flaggedDoc && !full && Math.min(m.w, m.h) < 190) fails.push(`photo tiny ${Math.round(m.w)}x${Math.round(m.h)}`);
  return { fails, minPx: v.minPx, pages, marks };
}

/** Pure geometry: no slot thinner than 0.5, per layout x aspect x count. */
export function geometry() {
  const bad: string[] = [];
  let n = 0;
  for (const tall of [false, true])
    for (const per of [1, 2, 3, 4])
      for (const o of layoutsFor(per, tall)) {
        n++;
        const A = tall ? { x: 72, y: 380, w: 936, h: 1160 } : { x: 72, y: 150, w: 936, h: 1000 };
        for (const s of slotsOf(o.id, per, tall, A)) {
          if (s.p === 'full') continue;
          const r = Math.min(s.p.w / s.p.h, s.p.h / s.p.w);
          if (r < 0.5) bad.push(`${tall ? 'status' : 'feed'} ${per}/${o.id} slot ratio ${r.toFixed(2)}`);
          if (s.p.x < 72 - 1 || s.p.x + s.p.w > 1008 + 1) bad.push(`${per}/${o.id} slot outside the margins`);
        }
      }
  return { n, bad, defaults: [1, 2, 3, 4].map((p) => [defaultLayout(p, false), defaultLayout(p, true)]) };
}

export async function run() {
  await loadCreatorFonts();
  await document.fonts.ready;
  const t0 = performance.now();
  const fails: { where: string; fails: string[] }[] = [];
  const stat = { drawn: 0, minPx: 999 };
  for (const doc of DOCS) {
    const tall = doc.format !== 'feed45';
    const frames = offeredFrames(doc).filter((f) => doc.job === 'cr-offer' || !['circle', 'scallopc', 'ticket', 'stamp'].includes(f));
    for (const per of [1, 2, 3, 4]) {
      const flagged = doc.body.some((l) => l.k === 'items' && (l as { layouts?: boolean }).layouts);
      const noFull = skipOfDoc(doc);
      const opts = layoutsFor(per, tall, noFull).filter((o) => flagged || o.id === defaultLayout(per, tall));
      for (const o of opts) {
        for (const frame of frames) {
          // a full page of `per` items, and a post with a short last page (per+1 items)
          for (const items of doc.format === 'reel916' ? [per] : [per, per + 1]) {
            const kitN = (stat.drawn % 3) + 1;
            const kit = `k${kitN}`;
            await kitStore.put(FAKE_KITS[kit as 'k1']);
            const c: Combo = { doc, per, items, layout: o.id, frame, kit, long: stat.drawn % 4 === 0, bold: stat.drawn % 2 === 1 };
            let r;
            try {
              r = drawOne(c);
            } catch (e) {
              fails.push({ where: `${doc.id} ${per}/${o.id} ${frame} items ${items}`, fails: ['engine threw: ' + String((e as Error).message).slice(0, 120)] });
              stat.drawn++;
              continue;
            }
            stat.drawn++;
            stat.minPx = Math.min(stat.minPx, r.minPx);
            if (r.fails.length) fails.push({ where: `${doc.id} ${per}/${o.id} ${frame} items ${items} ${kit}${c.long ? ' long' : ''}${c.bold ? ' bold' : ''}`, fails: r.fails.slice(0, 4) });
          }
        }
      }
    }
  }
  return { ...stat, fails, ms: Math.round(performance.now() - t0) };
}
/** Contact sheet: rows = counts, cols = layouts (frame per row), or `frames` = the default layout across 8 frames. PNG base64. */
export async function sheet(fmt: 'feed45' | 'status916' | 'reel916', mode: 'layouts' | 'frames', S: number, offer = false) {
  await loadCreatorFonts();
  await document.fonts.ready;
  await kitStore.put(FAKE_KITS.k1);
  const doc = offer ? DOCS[fmt === 'feed45' ? 4 : fmt === 'status916' ? 5 : 6] : DOCS[fmt === 'feed45' ? 0 : 1];
  const ex = skipOfDoc(doc);
  const tall = fmt !== 'feed45';
  const ROW = (offer ? ['ticket', 'scallopc', 'stamp', 'circle'] : ['print', 'scallop', 'cameo', 'stack']) as FrameId[];
  const FR = (offer ? ['scallopc', 'circle', 'ticket', 'stamp', 'print', 'deckle', 'cameo', 'scallop'] : ['print', 'deckle', 'cameo', 'scallop', 'stack', 'tag', 'roundel', 'garland']) as FrameId[];
  const rows = [1, 2, 3, 4].map((per) => ({ per, cells: mode === 'layouts' ? layoutsFor(per, tall, ex).map((o) => ({ label: `${o.name}${o.id === defaultLayout(per, tall) ? ' (default)' : ''} · ${ROW[per - 1]}`, layout: o.id, frame: ROW[per - 1] })) : FR.map((f) => ({ label: `${defaultLayout(per, tall)} · ${f}`, layout: defaultLayout(per, tall), frame: f })) }));
  const th = Math.round((S * (tall ? 1920 : 1350)) / 1080);
  const cols = Math.max(...rows.map((r) => r.cells.length));
  const LW = 110;
  const out = document.createElement('canvas');
  out.width = LW + (S + 12) * cols + 12;
  out.height = 50 + rows.length * (th + 52);
  const g = out.getContext('2d')!;
  g.fillStyle = '#1d1b19';
  g.fillRect(0, 0, out.width, out.height);
  g.fillStyle = '#fff';
  g.font = '700 20px Inter Tight, sans-serif';
  g.fillText(`${offer ? 'Offer ' : ''}${fmt === 'feed45' ? 'Post 4:5' : fmt === 'status916' ? 'Status 9:16' : 'Reel 9:16'} · real app engine (creator.layout) · ${mode === 'layouts' ? 'every layout per photos-per-frame' : 'default layout x 8 frames'}`, 12, 32);
  let y = 50;
  for (const r of rows) {
    g.fillStyle = '#e9c46a';
    g.font = '800 22px Inter Tight, sans-serif';
    g.fillText(`${r.per} per frame`, 12, y + 40);
    r.cells.forEach((c, ci) => {
      const x = LW + 12 + ci * (S + 12);
      g.fillStyle = '#fff';
      g.font = '600 15px Inter Tight, sans-serif';
      g.fillText(c.label, x, y + 16);
      const o = drawOne({ doc, per: r.per, items: r.per, layout: c.layout, frame: c.frame, kit: 'k1', long: false, bold: false }, 0.5);
      g.drawImage(canvas, 0, 0, canvas.width / o.pages, canvas.height, x, y + 24, S, th); // the first slide only
    });
    y += th + 52;
  }
  return out.toDataURL('image/png').split(',')[1];
}
(window as unknown as Record<string, unknown>).r1f3 = { run, geometry, drawOne, sheet };

const sx0 = (m: { x: number; w: number }) => Math.floor((m.x + m.w / 2) / 1080) * 1080;
