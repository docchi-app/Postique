/* Page side of qa/photo-pan.mjs (part `pixels`): a hash of every template's frames, so two builds can be compared pixel for pixel.
   Imports only what both sides of the comparison have, so the same file runs on an older commit. */
import { TEMPLATES } from '../../src/templates';
import { ALL_VARIANTS, JOBS } from '../../src/creator/jobs';
import { creatorDraw } from '../../src/creator/live';
import { loadCreatorFonts } from '../../src/creator/fonts';
import { kitStore } from '../../src/creator/kitStore';
import { fontsReady } from '../../src/engine/fonts';
import { renderFrame, STILL_TIME, inputPages, type RenderInput } from '../../src/engine/render';
import { designSize, type Img, type Template } from '../../src/engine/types';
import { FAKE_KITS } from '../creator-kits';

const TIMES = [0.2, 1.7, 4.4, STILL_TIME];
const names = ['beach-run', 'chai', 'city-dusk', 'couple-hills'];

async function run(only?: string) {
  await Promise.all([fontsReady(), loadCreatorFonts()]);
  const list = (await (await fetch('/__photos')).json()) as string[];
  const bmps = await Promise.all(list.slice(0, names.length * 2).map(async (n) => createImageBitmap(await (await fetch('/samples/full/' + n)).blob())));
  const img = (i: number): Img => {
    const b = bmps[i % bmps.length];
    return { el: b, w: b.width, h: b.height, info: { ow: b.width, oh: b.height, state: 'done', refine: 'none', kind: 'saliency', faces: [], focus: { x: 0.3, y: 0.35 } } };
  };
  const kit = FAKE_KITS.k1;
  await kitStore.put(kit);
  const jobs: { key: string; input: () => RenderInput; tpl: Template }[] = TEMPLATES.filter((t) => !ALL_VARIANTS.some((v) => v.id === t.id)).map((t) => ({
    key: t.id,
    tpl: t,
    input: () => ({ template: t, photos: Array.from({ length: Math.max(1, t.slots) }, (_, i) => img(i)), text: Object.fromEntries(t.fields.map((f) => [f.key, f.value])), accent: t.accents[0], watermark: true }),
  }));
  for (const v of ALL_VARIANTS) {
    const t = TEMPLATES.find((x) => x.id === v.id);
    if (!t) continue;
    const J = JOBS[v.job];
    jobs.push({
      key: 'creator:' + v.id,
      tpl: t,
      input: () => {
        const photos = Array.from({ length: Math.max(1, t.slots) }, (_, i) => img(i));
        const look = J.defaults(kit);
        return { template: t, photos, text: { ...Object.fromEntries(t.fields.map((f) => [f.key, f.value])), ...J.sample(kit) }, accent: t.accents[0], watermark: true, creator: creatorDraw({ creator: { job: v.job, fmt: v.fmt, look, type: { pair: 'classic', size: 'M', case: 'normal', align: 'start' }, perFrame: 1, show: {} }, raw: photos }) };
      },
    });
  }
  const out: Record<string, string[]> = {};
  const c = document.createElement('canvas');
  const g = c.getContext('2d', { willReadFrequently: true })!;
  for (const j of jobs) {
    if (only && !j.key.includes(only)) continue;
    const pages = j.tpl.format === 'carousel' ? inputPages({ template: j.tpl }) : 1;
    const { w, h } = designSize(j.tpl);
    c.width = 540;
    c.height = Math.round((540 * h) / (w / pages)) || 960;
    if (pages > 1) c.width = 270 * pages, (c.height = Math.round((270 * pages * h) / w));
    const draw = (t: number) => renderFrame(c, j.input(), t);
    try {
      // Warm-up: a face or a sprite used for the first time loads after the first draw.
      for (const t of TIMES) draw(t);
      await document.fonts.ready;
      await new Promise((r) => setTimeout(r, 30));
      out[j.key] = [];
      for (const t of TIMES) {
        draw(t);
        const d = new Uint32Array(g.getImageData(0, 0, c.width, c.height).data.buffer);
        let x = 2166136261;
        for (let i = 0; i < d.length; i++) x = Math.imul(x ^ d[i], 16777619);
        out[j.key].push((x >>> 0).toString(16));
      }
    } catch (e) {
      out[j.key] = ['ERR ' + String(e).slice(0, 80)];
    }
  }
  return out;
}
(window as unknown as { run: typeof run }).run = run;
