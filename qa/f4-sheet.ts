/* Page side of qa/f4-sheet.mjs: renders a Creator doc (Product Reel, Festival) with SYNTHETIC photos (generated here, nothing committed) to a PNG for a look. */
import { TEMPLATES } from '../src/templates';
import { JOBS } from '../src/creator/jobs';
import { kitStore } from '../src/creator/kitStore';
import { loadCreatorFonts } from '../src/creator/fonts';
import { renderFrame, STILL_TIME, type RenderInput } from '../src/engine/render';
import { designSize, type Img, type Template } from '../src/engine/types';
import { seqOfLength, seqPages } from '../src/engine/seq';
import type { Fmt, JobId, Look } from '../src/creator/contract';
import { FAKE_KITS } from './creator-kits';

const HUES = [28, 340, 200, 95, 260];
async function photo(i: number, sharp: boolean): Promise<Img> {
  const c = document.createElement('canvas');
  c.width = 1600;
  c.height = 2000;
  const g = c.getContext('2d')!;
  const h = HUES[i % HUES.length];
  const bg = g.createLinearGradient(0, 0, 1600, 2000);
  bg.addColorStop(0, `hsl(${h} 60% 72%)`);
  bg.addColorStop(1, `hsl(${h + 30} 55% 38%)`);
  g.fillStyle = bg;
  g.fillRect(0, 0, 1600, 2000);
  g.fillStyle = `hsl(${h + 180} 50% 85%)`;
  g.beginPath();
  g.ellipse(800, 1000, 520, 430, 0, 0, 7);
  g.fill();
  g.fillStyle = `hsl(${h} 70% 30%)`;
  g.beginPath();
  g.ellipse(800, 900, 380, 300, 0, 0, 7);
  g.fill();
  g.fillStyle = '#fff8';
  g.font = '700 160px sans-serif';
  g.fillText('photo ' + (i + 1), 480, 1700);
  const b = await createImageBitmap(c);
  return { el: b, w: b.width, h: b.height, info: { ow: sharp ? 1800 : 900, oh: sharp ? 2250 : 1125, state: 'done', refine: 'none', kind: 'saliency', faces: [], focus: { x: 0.5, y: 0.5 } } };
}

export type Req = { job: JobId; fmt: Fmt; kit: 'k1' | 'k2' | 'k3'; n: number; words: Record<string, string>; look?: Partial<Look>; show?: Record<string, boolean>; times?: number[]; sharp?: boolean; perFrame?: number };

/** One PNG (data URL) per tile: each frame of the strip (still) or each time of a reel. */
export async function shots(r: Req): Promise<string[]> {
  await loadCreatorFonts();
  await document.fonts.ready;
  const kit = FAKE_KITS[r.kit];
  await kitStore.put(kit);
  const tpl = TEMPLATES.find((t) => t.id === JOBS[r.job].templateOf[r.fmt]) as Template;
  const sharp = r.sharp ?? true;
  const ph = await Promise.all(Array.from({ length: r.n }, (_, i) => photo(i, sharp)));
  const look: Look = { ...JOBS[r.job].defaults(kit), ...r.look };
  const seq = tpl.seq ? seqOfLength(tpl.seq, r.n) : undefined;
  const ids = seq ? seq.map((s) => s.id) : Array.from({ length: r.n }, (_, i) => `b${i + 1}`);
  const text: Record<string, string> = { ...r.words };
  const per = r.perFrame ?? tpl.seq?.perPage ?? 1;
  const pages = seq ? seqPages(tpl.seq!, seq, text) : 1;
  const { w, h } = designSize(tpl, undefined, seq ? pages : undefined);
  const slideW = w / pages;
  const H = Math.round((1080 * h) / slideW);
  const out: string[] = [];
  const times = !tpl.seq && r.times ? r.times : [STILL_TIME];
  for (const t of times)
    for (let s = 0; s < pages; s++) {
      const app = document.createElement('canvas');
      app.width = 1080;
      app.height = H;
      const input: RenderInput = { template: tpl, photos: ph, text, accent: tpl.accents[0], watermark: false, ...(seq ? { seq } : {}), creator: { kit, look, fmt: r.fmt, sharp: ph.map(() => sharp), perFrame: per, ...(r.show ? { show: r.show } : {}) } } as RenderInput;
      renderFrame(app, input, t, pages > 1 ? { x: s * slideW, w: slideW } : undefined);
      out.push(app.toDataURL('image/png'));
    }
  void ids;
  return out;
}
(window as unknown as { shots: typeof shots }).shots = shots;
