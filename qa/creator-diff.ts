/* Page side of qa/creator-diff.mjs: draws one Creator post the way the app exports it and puts the mockup still next to it. */
import { TEMPLATES } from '../src/templates';
import { JOBS } from '../src/creator/jobs';
import { kitStore } from '../src/creator/kitStore';
import { creatorDraw } from '../src/creator/live';
import { loadCreatorFonts } from '../src/creator/fonts';
import { renderFrame, STILL_TIME, inputPages, type RenderInput } from '../src/engine/render';
import { seqOfLength, seqPages, seqSlots } from '../src/engine/seq';
import { withPerFrame } from '../src/engine/doc/compile';
import { designSize, type Img, type Template } from '../src/engine/types';
import type { Fmt, JobId, Look } from '../src/creator/contract';
import { FAKE_KITS } from './creator-kits';

export type Slot = { b64: string; fx?: number; fy?: number };
export type Job = { job: JobId; kit: 'k1' | 'k2' | 'k3'; fmt: Fmt; slide: number; photos: Slot[]; still: string | null; look?: Partial<Look>; label: string; /** Items on the page (default 1 = the D-A4 mockups); `items` are their words. */ n?: number; items?: { name: string; price: string }[] };

let ready: Promise<void> | null = null;
const prep = () =>
  (ready ??= (async () => {
    await loadCreatorFonts();
    await document.fonts.ready;
  })());

const bmp = async (b64: string) => createImageBitmap(await (await fetch('data:image/jpeg;base64,' + b64)).blob());

async function img(s: Slot): Promise<Img> {
  const b = await bmp(s.b64);
  return { el: b, w: b.width, h: b.height, info: { ow: b.width, oh: b.height, state: 'done', refine: 'none', kind: 'saliency', faces: [], focus: { x: (s.fx ?? 50) / 100, y: (s.fy ?? 50) / 100 } } };
}

/** Returns a JPEG (base64) of [mockup | app] at 540 px each, with a header line. */
export async function diff(j: Job): Promise<string> {
  await prep();
  const kit = FAKE_KITS[j.kit];
  await kitStore.put(kit);
  const J = JOBS[j.job];
  const n = j.n ?? 1;
  const base = TEMPLATES.find((t) => t.id === J.templateOf[j.fmt]) as Template;
  const tpl = base.seq ? withPerFrame(base, n) : base;
  const look: Look = { ...J.defaults(kit), ...j.look };
  // a doc template (S2) is a seq: the diff shows ONE item (the D-A4 mockups are one-item posts); its words live under `${id}.name|price`
  const seq = tpl.seq ? seqOfLength(tpl.seq, n) : undefined;
  const raw = await Promise.all(Array.from({ length: Math.max(1, seq ? seqSlots(tpl, seq) : tpl.slots) }, (_, i) => img(j.photos[i % j.photos.length])));
  const sample = J.sample(kit);
  const text: Record<string, string> = { ...Object.fromEntries(tpl.fields.map((f) => [f.key, f.value])), ...sample };
  if (seq) for (const k of ['name', 'price']) if (sample[k]) text[`${seq[0].id}.${k}`] = sample[k];
  if (seq && j.items) seq.forEach((b, i) => { text[`${b.id}.name`] = j.items![i % j.items!.length].name; text[`${b.id}.price`] = j.items![i % j.items!.length].price; });
  const input: RenderInput = { template: tpl, photos: raw, text, accent: tpl.accents[0], watermark: true, seq, creator: creatorDraw({ creator: { job: j.job, fmt: j.fmt, look, type: { pair: 'classic', size: 'M', case: 'normal', align: 'start' }, perFrame: n, show: {} }, raw }) };
  const W = 1080;
  const pages = seq ? seqPages(tpl.seq!, seq) : tpl.format === 'carousel' ? inputPages({ template: tpl }) : 1;
  const { w, h } = designSize(tpl, undefined, seq ? pages : undefined);
  const slideW = w / pages;
  const H = Math.round((W * h) / slideW);
  const app = document.createElement('canvas');
  app.width = W;
  app.height = H;
  renderFrame(app, input, STILL_TIME, pages > 1 ? { x: j.slide * slideW, w: slideW } : undefined);
  const S = 540;
  const out = document.createElement('canvas');
  const solo = !j.still && n > 1;
  out.width = solo ? S + 20 : S * 2 + 30;
  out.height = Math.round((S * H) / W) + 60;
  const g = out.getContext('2d')!;
  g.fillStyle = '#222';
  g.fillRect(0, 0, out.width, out.height);
  g.fillStyle = '#fff';
  g.font = '600 22px Inter Tight, sans-serif';
  g.fillText(solo ? `${j.label}   app` : `${j.label}   mockup | app`, 10, 30);
  if (solo) g.drawImage(app, 10, 50, S, (S * H) / W);
  else if (j.still) g.drawImage(await bmp(j.still), 10, 50, S, (S * H) / W);
  else {
    g.fillStyle = '#888';
    g.fillText('no mockup still', 120, 200);
  }
  if (!solo) g.drawImage(app, S + 20, 50, S, (S * H) / W);
  return out.toDataURL('image/jpeg', 0.85).split(',')[1];
}
(window as unknown as { creatorDiff: typeof diff }).creatorDiff = diff;
