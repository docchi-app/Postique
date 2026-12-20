/* Page side of qa/creator-diff-docs.mjs: a doc-backed post (Offer, Price list) at 1 and 3 items (Price list: 3 and 12 rows) beside the approved mockup still. */
import { TEMPLATES } from '../src/templates';
import { JOBS } from '../src/creator/jobs';
import { kitStore } from '../src/creator/kitStore';
import { loadCreatorFonts } from '../src/creator/fonts';
import { renderFrame, STILL_TIME, type RenderInput } from '../src/engine/render';
import { designSize, type Img, type Template } from '../src/engine/types';
import { seqOfLength, seqPages } from '../src/engine/seq';
import type { Fmt, JobId, Look } from '../src/creator/contract';
import { FAKE_KITS } from './creator-kits';

export type Slot = { b64: string; fx?: number; fy?: number };
export type Sheet = { job: JobId; kit: 'k1' | 'k2' | 'k3'; fmt: Fmt; photos: Slot[]; still: string | null; counts: number[]; look?: Partial<Look>; label: string; /** Devanagari item names (the item-name role must fall back to the Devanagari face). */ hindi?: boolean; /** A Reel's moments (s) to draw, one tile each. */ times?: number[] };

const bmp = async (b64: string) => createImageBitmap(await (await fetch('data:image/jpeg;base64,' + b64)).blob());
async function img(s: Slot, ow: number): Promise<Img> {
  const b = await bmp(s.b64);
  return { el: b, w: b.width, h: b.height, info: { ow, oh: Math.round(ow * 1.25), state: 'done', refine: 'none', kind: 'saliency', faces: [], focus: { x: (s.fx ?? 50) / 100, y: (s.fy ?? 50) / 100 } } };
}

/** The kit's price list as item words: a name with no price is a heading, a line break starts the note (the kit list's own convention). */
const rowWords = (k: (typeof FAKE_KITS)['k1'], ids: string[]) => {
  const out: Record<string, string> = {};
  const rows = k.priceLists[0].items.filter((i) => i.name.trim());
  ids.forEach((id, i) => {
    const [first, ...rest] = (rows[i]?.name ?? '').split('\n');
    out[`${id}.name`] = first.trim();
    out[`${id}.price`] = (rows[i]?.price ?? '').trim();
    out[`${id}.note`] = rest.join(' ').trim();
  });
  return out;
};

/** An Offer's items' own words (the small items show name + price): Latin, or Devanagari with `hindi`. */
const ITEM_WORDS = { en: [['Chocolate truffle', '₹1,100'], ['Red velvet slice', '₹180'], ['Lotus Biscoff jar', '₹450']], hi: [['फ़ज ब्राउनीज़ का डिब्बा', '₹380'], ['इंडिगो बांधनी दुपट्टा', '₹1,450'], ['दिसंबर की दुल्हन बुकिंग', '₹5,100 से']] };
const itemWords = (j: Sheet, ids: string[]) => (j.job === 'cr-offer' ? Object.fromEntries(ids.flatMap((id, i) => [[`${id}.name`, ITEM_WORDS[j.hindi ? 'hi' : 'en'][i % 3][0]], [`${id}.price`, ITEM_WORDS[j.hindi ? 'hi' : 'en'][i % 3][1]]])) : {});

function render(tpl: Template, j: Sheet, n: number, slide: number, ready: Img[], at = STILL_TIME): HTMLCanvasElement {
  const kit = FAKE_KITS[j.kit];
  const prices = j.job === 'cr-prices';
  const look: Look = { ...JOBS[j.job].defaults(kit), ...j.look };
  const reel = !tpl.seq;
  const seq = reel ? undefined : seqOfLength(tpl.seq!, n);
  const ids = seq ? seq.map((s) => s.id) : Array.from({ length: n }, (_, i) => `b${i + 1}`);
  const fixed = tpl.seq?.fixed ?? 0;
  const photos = prices ? ready.slice(0, fixed) : [...ready.slice(0, fixed), ...ids.map((_, i) => ready[i % ready.length])];
  const text: Record<string, string> = { ...JOBS[j.job].sample(kit), ...(prices ? rowWords(kit, ids) : itemWords(j, ids)) };
  const per = tpl.seq?.perPage ?? 1;
  const pages = seq ? seqPages(tpl.seq!, seq, text) : 1;
  const { w, h } = designSize(tpl, undefined, seq ? pages : undefined);
  const slideW = w / pages;
  const H = Math.round((1080 * h) / slideW);
  const app = document.createElement('canvas');
  app.width = 1080;
  app.height = H;
  const input: RenderInput = { template: tpl, photos, text, accent: tpl.accents[0], watermark: true, ...(seq ? { seq } : {}), creator: { kit, look, fmt: j.fmt, sharp: photos.map(() => kit.photoOw >= 1600), perFrame: per } };
  renderFrame(app, input, at, pages > 1 ? { x: slide * slideW, w: slideW } : undefined);
  return app;
}

/** [mockup | app at each count (a count with several frames shows each)] as a JPEG (base64). */
export async function sheet(j: Sheet): Promise<string> {
  await loadCreatorFonts();
  await document.fonts.ready;
  const kit = FAKE_KITS[j.kit];
  await kitStore.put(kit);
  const tpl = TEMPLATES.find((t) => t.id === JOBS[j.job].templateOf[j.fmt]) as Template;
  const ready = await Promise.all(j.photos.map((p) => img(p, kit.photoOw)));
  const tiles: { c: HTMLCanvasElement; cap: string }[] = [];
  const have = j.job === 'cr-prices' ? kit.priceLists[0].items.filter((i) => i.name.trim()).length : 99;
  // a Price list count is PRICED rows (headings come with them, never count): the entries up to the c-th priced row
  const entriesFor = (c: number) => {
    const all = kit.priceLists[0].items.filter((i) => i.name.trim());
    let priced = 0;
    let n = 0;
    for (const it of all) {
      if (it.price.trim() && ++priced > c) break;
      n++;
    }
    return n;
  };
  for (const n of j.counts.map((c) => (j.job === 'cr-prices' ? entriesFor(c) : Math.min(c, have)))) {
    const seq = tpl.seq ? seqOfLength(tpl.seq, n) : undefined;
    const words: Record<string, string> = seq ? { ...JOBS[j.job].sample(kit), ...(j.job === 'cr-prices' ? rowWords(kit, seq.map((b) => b.id)) : itemWords(j, seq.map((b) => b.id))) } : {};
    const pages = seq ? seqPages(tpl.seq!, seq, words) : 1;
    if (!tpl.seq && j.times) for (const t of j.times) tiles.push({ c: render(tpl, j, n, 0, ready, t), cap: `${n} ${n === 1 ? 'item' : 'items'} · ${t}s` });
    else for (let s = 0; s < pages; s++) tiles.push({ c: render(tpl, j, n, s, ready), cap: `${n} ${j.job === 'cr-prices' ? 'lines' : n === 1 ? 'item' : 'items'}${pages > 1 ? ` · frame ${s + 1}/${pages}` : ''}` });
  }
  const S = 420;
  const H0 = Math.round((S * tiles[0].c.height) / 1080);
  const out = document.createElement('canvas');
  out.width = 10 + (S + 10) * (tiles.length + 1);
  out.height = H0 + 70;
  const g = out.getContext('2d')!;
  g.fillStyle = '#222';
  g.fillRect(0, 0, out.width, out.height);
  g.fillStyle = '#fff';
  g.font = '600 20px Inter Tight, sans-serif';
  g.fillText(j.label, 10, 26);
  g.font = '500 16px Inter Tight, sans-serif';
  g.fillText('mockup', 10, 56);
  if (j.still) g.drawImage(await bmp(j.still), 10, 66, S, H0);
  tiles.forEach((t, i) => {
    g.fillText(t.cap, 10 + (S + 10) * (i + 1), 56);
    g.drawImage(t.c, 10 + (S + 10) * (i + 1), 66, S, H0);
  });
  return out.toDataURL('image/jpeg', 0.88).split(',')[1];
}
(window as unknown as { creatorSheet: typeof sheet }).creatorSheet = sheet;

/** The Offer Reel on the beat engine: a contact sheet of `times` (s), 3 photos as items, to see the drop, the photo changes and the end card. */
export async function reelSheet(kitId: 'k1' | 'k2' | 'k3', photos: Slot[], times: number[], look?: Partial<Look>): Promise<string> {
  await loadCreatorFonts();
  await document.fonts.ready;
  const kit = FAKE_KITS[kitId];
  await kitStore.put(kit);
  const tpl = TEMPLATES.find((t) => t.id === 'cr-offer-reel916') as Template;
  const ready = await Promise.all(photos.map((p) => img(p, kit.photoOw)));
  const lk: Look = { ...JOBS['cr-offer'].defaults(kit), ...look };
  const S = 300;
  const out = document.createElement('canvas');
  out.width = 10 + (S + 10) * times.length;
  out.height = Math.round((S * 1920) / 1080) + 40;
  const g = out.getContext('2d')!;
  g.fillStyle = '#222';
  g.fillRect(0, 0, out.width, out.height);
  g.fillStyle = '#fff';
  g.font = '500 16px Inter Tight, sans-serif';
  for (const [i, t] of times.entries()) {
    const app = document.createElement('canvas');
    app.width = 540;
    app.height = 960;
    const input: RenderInput = { template: tpl, photos: ready, text: { ...JOBS['cr-offer'].sample(kit), 'b1.name': 'A', 'b2.name': 'B', 'b3.name': 'C' }, accent: tpl.accents[0], watermark: false, creator: { kit, look: lk, fmt: 'reel916', sharp: ready.map(() => kit.photoOw >= 1600), perFrame: 4 } };
    renderFrame(app, input, t);
    g.drawImage(app, 10 + (S + 10) * i, 30, S, Math.round((S * 1920) / 1080));
    g.fillText(`${t.toFixed(1)} s`, 10 + (S + 10) * i, 20);
  }
  return out.toDataURL('image/jpeg', 0.85).split(',')[1];
}
(window as unknown as { creatorReel: typeof reelSheet }).creatorReel = reelSheet;
