/* Page side of qa/creator-diff.mjs: draws one Creator post the way the app exports it and puts the mockup still next to it. */
import { TEMPLATES } from '../src/templates';
import { JOBS } from '../src/creator/jobs';
import { kitStore } from '../src/creator/kitStore';
import { creatorDraw } from '../src/creator/live';
import { loadCreatorFonts } from '../src/creator/fonts';
import { renderFrame, STILL_TIME, inputPages, type RenderInput } from '../src/engine/render';
import { seqOfLength, seqPages } from '../src/engine/seq';
import { designSize, type Img, type Template } from '../src/engine/types';
import type { Fmt, JobId, Look } from '../src/creator/contract';
import { FAKE_KITS } from './creator-kits';

export type Slot = { b64: string; fx?: number; fy?: number };
export type Job = { job: JobId; kit: 'k1' | 'k2' | 'k3'; fmt: Fmt; slide: number; photos: Slot[]; still: string | null; look?: Partial<Look>; label: string };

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
  const tpl = TEMPLATES.find((t) => t.id === J.templateOf[j.fmt]) as Template;
  const raw = await Promise.all(Array.from({ length: Math.max(1, tpl.slots) }, (_, i) => img(j.photos[i % j.photos.length])));
  const look: Look = { ...J.defaults(kit), ...j.look };
  // a doc template (S2) is a seq: the diff shows ONE item (the D-A4 mockups are one-item posts); its words live under `${id}.name|price`
  const seq = tpl.seq ? seqOfLength(tpl.seq, 1) : undefined;
  const sample = J.sample(kit);
  const text: Record<string, string> = { ...Object.fromEntries(tpl.fields.map((f) => [f.key, f.value])), ...sample };
  if (seq) for (const k of ['name', 'price']) if (sample[k]) text[`${seq[0].id}.${k}`] = sample[k];
  const input: RenderInput = { template: tpl, photos: raw, text, accent: tpl.accents[0], watermark: true, seq, creator: creatorDraw({ creator: { job: j.job, fmt: j.fmt, look }, raw }) };
  const W = 1080;
  const { w, h } = designSize(tpl, undefined, undefined);
  const pages = seq ? seqPages(tpl.seq!, seq) : tpl.format === 'carousel' ? inputPages({ template: tpl }) : 1;
  const slideW = w / pages;
  const H = Math.round((W * h) / slideW);
  const app = document.createElement('canvas');
  app.width = W;
  app.height = H;
  renderFrame(app, input, STILL_TIME, pages > 1 ? { x: j.slide * slideW, w: slideW } : undefined);
  const S = 540;
  const out = document.createElement('canvas');
  out.width = S * 2 + 30;
  out.height = Math.round((S * H) / W) + 60;
  const g = out.getContext('2d')!;
  g.fillStyle = '#222';
  g.fillRect(0, 0, out.width, out.height);
  g.fillStyle = '#fff';
  g.font = '600 22px Inter Tight, sans-serif';
  g.fillText(`${j.label}   mockup | app`, 10, 30);
  if (j.still) g.drawImage(await bmp(j.still), 10, 50, S, (S * H) / W);
  else {
    g.fillStyle = '#888';
    g.fillText('no mockup still', 120, 200);
  }
  g.drawImage(app, S + 20, 50, S, (S * H) / W);
  return out.toDataURL('image/jpeg', 0.85).split(',')[1];
}
(window as unknown as { creatorDiff: typeof diff }).creatorDiff = diff;
