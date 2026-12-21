/* R1 fix-3 layout samples: renders the REAL doc engine (compileDoc + renderFrame) with a cr-newin doc whose items layer is replaced by the option's slot layers. Samples only. */
import { TEMPLATES } from '../src/templates';
import { JOBS } from '../src/creator/jobs';
import { kitStore } from '../src/creator/kitStore';
import { loadCreatorFonts } from '../src/creator/fonts';
import { renderFrame, STILL_TIME, type RenderInput } from '../src/engine/render';
import type { Img, Template } from '../src/engine/types';
import { designSize } from '../src/engine/types';
import { seqOfLength, seqPages } from '../src/engine/seq';
import { compileDoc } from '../src/engine/doc/compile';
import type { TemplateDoc } from '../src/engine/doc/types';
import type { FrameId, Look } from '../src/creator/contract';
import feed from '../src/templates/creator/docs/cr-newin.json';
import status from '../src/templates/creator/docs/cr-newin-status916.json';
import { FAKE_KITS } from './creator-kits';
import { layersOf, optionsFor, type Fmt } from './design-layouts-defs';

const DOCS = { feed45: feed, status916: status } as unknown as Record<Fmt, TemplateDoc>;
const bmp = async (b64: string) => createImageBitmap(await (await fetch('data:image/jpeg;base64,' + b64)).blob());
const WORDS = [['Chocolate truffle', '₹1,100'], ['Red velvet slice', '₹180'], ['Lotus Biscoff jar', '₹450'], ['Brown butter cookies', '₹480']];

const cache = new Map<string, Template>();
function tplFor(fmt: Fmt, n: number, optId: string): Template {
  const key = `${fmt}${n}${optId}`;
  let t = cache.get(key);
  if (t) return t;
  const base = DOCS[fmt];
  if (optId === 'now') t = TEMPLATES.find((x) => x.id === base.id) as Template;
  else {
    const opt = optionsFor(fmt)[n].find((o) => o.id === optId)!;
    const keep = base.body.filter((l) => l.k === 'ground' || l.k === 'wordmark' || l.k === 'plugin' || l.k === 'cta');
    const doc: TemplateDoc = { ...base, id: base.id, body: [...keep, ...opt.slots.flatMap((s, i) => layersOf(s, i, fmt === 'status916')), { k: 'counter', at: { x: 72, y: fmt === 'feed45' ? 1262 : 1630 } }] };
    // the items layer is required by validateDoc: an empty one (no items drawn for this n) keeps the doc valid
    doc.body.push({ k: 'items', layout: 'hero', area: { x: 0, y: 0, w: 0, h: 0 }, when: 'neverFilled' });
    t = compileDoc(doc);
  }
  cache.set(key, t);
  return t;
}

export type Tile = { fmt: Fmt; n: number; opt: string; frame: FrameId; label: string };
let ready: Img[] = [];
export async function init(photos: { b64: string; fx?: number; fy?: number }[]) {
  await loadCreatorFonts();
  await document.fonts.ready;
  const kit = FAKE_KITS.k1;
  await kitStore.put(kit);
  ready = await Promise.all(
    photos.map(async (s) => {
      const b = await bmp(s.b64);
      return { el: b, w: b.width, h: b.height, info: { ow: 1800, oh: 2250, state: 'done', refine: 'none', kind: 'saliency', faces: [], focus: { x: (s.fx ?? 50) / 100, y: (s.fy ?? 50) / 100 } } } as unknown as Img;
    }),
  );
}
function draw(t: Tile): HTMLCanvasElement {
  const kit = FAKE_KITS.k1;
  const tpl = tplFor(t.fmt, t.n, t.opt);
  const look: Look = { ...JOBS['cr-newin'].defaults(kit), frame: t.frame };
  const seq = seqOfLength(tpl.seq!, t.n);
  const ids = seq.map((s) => s.id);
  const text: Record<string, string> = { ...JOBS['cr-newin'].sample(kit) };
  ids.forEach((id, i) => ((text[`${id}.name`] = WORDS[i][0]), (text[`${id}.price`] = WORDS[i][1])));
  const photos = ids.map((_, i) => ready[i % ready.length]);
  const pages = seqPages(tpl.seq!, seq, text);
  const { w, h } = designSize(tpl, undefined, pages);
  const slideW = w / pages;
  const app = document.createElement('canvas');
  app.width = 1080;
  app.height = Math.round((1080 * h) / slideW);
  const input: RenderInput = { template: tpl, photos, text, accent: tpl.accents[0], watermark: false, seq, creator: { kit, look, fmt: t.fmt, sharp: photos.map(() => true), perFrame: t.n } };
  renderFrame(app, input, STILL_TIME, pages > 1 ? { x: 0, w: slideW } : undefined);
  return app;
}
/** A labelled grid: rows[r] = tiles of row r (row label on the left), tile width `S` px. Returns a PNG (base64). */
export async function sheet(title: string, rows: { head: string; tiles: Tile[] }[], S: number): Promise<string> {
  const th = (t: Tile) => Math.round((S * (t.fmt === 'feed45' ? 1350 : 1920)) / 1080);
  const rowH = rows.map((r) => th(r.tiles[0]) + 40);
  const cols = Math.max(...rows.map((r) => r.tiles.length));
  const LW = 150;
  const out = document.createElement('canvas');
  out.width = LW + (S + 12) * cols + 12;
  out.height = 54 + rowH.reduce((a, b) => a + b + 12, 0);
  const g = out.getContext('2d')!;
  g.fillStyle = '#1d1b19';
  g.fillRect(0, 0, out.width, out.height);
  g.fillStyle = '#fff';
  g.font = '700 22px Inter Tight, sans-serif';
  g.fillText(title, 12, 34);
  let y = 54;
  rows.forEach((r, ri) => {
    g.fillStyle = '#e9c46a';
    g.font = '800 26px Inter Tight, sans-serif';
    g.fillText(r.head, 12, y + 36);
    r.tiles.forEach((t, ci) => {
      const x = LW + 12 + ci * (S + 12);
      g.fillStyle = '#fff';
      g.font = '600 17px Inter Tight, sans-serif';
      g.fillText(t.label, x, y + 18);
      try {
        g.drawImage(draw(t), x, y + 28, S, th(t));
      } catch (e) {
        g.fillStyle = '#5a2a2a';
        g.fillRect(x, y + 28, S, th(t));
        g.fillStyle = '#fff';
        g.font = '600 15px Inter Tight, sans-serif';
        g.fillText('engine throws: ' + String((e as Error).message).slice(0, 38), x + 8, y + 60);
        console.error('tile failed', t.label, t.n, (e as Error).message);
      }
    });
    y += rowH[ri] + 12;
  });
  return out.toDataURL('image/png').split(',')[1];
}
export const options = optionsFor;
(window as unknown as Record<string, unknown>).dl = { init, sheet, options };
