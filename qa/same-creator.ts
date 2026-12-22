/*
 * Page side of the Creator mode of qa/same.mjs (G1): draws EVERY cr-* template (all docs, all jobs) × 3 fake kits × item counts × every frame of the job ×
 * style {elegant, bold} × sizes × moments (still, 0.4 s, 1.2 s) and returns sha256 of the raw pixels. Two builds must agree byte for byte. The words are what
 * the job's sample copy gives (the thing a JobDoc port moves), plus a Day-1 draw with the template's own default words.
 */
import { TEMPLATES } from '../src/templates';
import { JOBS, jobOf } from '../src/creator/jobs';
import { kitStore } from '../src/creator/kitStore';
import { loadCreatorFonts } from '../src/creator/fonts';
import { renderFrame, STILL_TIME, type RenderInput } from '../src/engine/render';
import { designSize, type Img, type Template } from '../src/engine/types';
import { seqOfLength, seqPages } from '../src/engine/seq';
import type { Fmt, JobId, Look } from '../src/creator/contract';
import { FAKE_KITS } from './creator-kits';

function photo(i: number, ow: number): Img {
  const c = document.createElement('canvas');
  c.width = 1200;
  c.height = 1500;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 1200, 1500);
  grad.addColorStop(0, ['#d9b48a', '#b98a64', '#c9a58a', '#8aa9c9'][i % 4]);
  grad.addColorStop(1, '#6b4a33');
  g.fillStyle = grad;
  g.fillRect(0, 0, 1200, 1500);
  g.fillStyle = '#f1e4cf';
  g.beginPath();
  g.ellipse(600 + (i % 3) * 40, 800, 420 - (i % 2) * 60, 330, 0, 0, 7);
  g.fill();
  g.fillStyle = '#3a2a1e';
  g.fillRect(100 + i * 30, 120, 220, 60); // an off-centre mark, so a mirrored or shifted draw cannot hide
  return { el: c, w: c.width, h: c.height, info: { ow, oh: Math.round(ow * 1.25), state: 'done', refine: 'none', kind: 'none', faces: [], focus: { x: 0.5, y: 0.55 } } };
}

async function hashOf(c: HTMLCanvasElement): Promise<string> {
  const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', d));
  return Array.from(h.slice(0, 6), (b) => b.toString(16).padStart(2, '0')).join('');
}

const creatorTemplates = () => TEMPLATES.filter((t) => /^cr-/.test(t.id));

function jobFmt(tpl: Template): { job: JobId; fmt: Fmt } | undefined {
  for (const id of Object.keys(JOBS) as JobId[]) {
    const j = jobOf(id)!;
    for (const f of j.formats) if (j.templateOf[f] === tpl.id) return { job: id, fmt: f };
  }
  return undefined;
}

/** `planted` shifts one pixel of the first draw: the self-test (a gate that cannot fail proves nothing). */
export const sameCreator = {
  list: () => creatorTemplates().map((t) => ({ id: t.id, story: t.format !== 'carousel', pages: t.pages })),
  async init() {
    await loadCreatorFonts();
    await document.fonts.ready;
  },
  async run(opts: { only?: string; planted?: boolean } = {}) {
    const out: Record<string, string> = {};
    let planted = !!opts.planted;
    const app = document.createElement('canvas');
    for (const tpl of creatorTemplates()) {
      if (opts.only && tpl.id !== opts.only) continue;
      const jf = jobFmt(tpl);
      if (!jf) continue;
      const J = JOBS[jf.job];
      for (const kid of ['k1', 'k2', 'k3'] as const) {
        const kit = FAKE_KITS[kid];
        await kitStore.put(kit);
        const lang = kit.lang === 'hi' ? 'hindi' : kit.lang === 'hinglish' ? 'hinglish' : 'en';
        const counts = tpl.seq ? [...new Set([1, Math.min(3, tpl.seq.max), tpl.seq.def, tpl.seq.max])].filter((n) => n >= Math.max(1, tpl.seq!.min) || n === 1) : [3];
        const frames = J.options.frames;
        for (const n of counts) {
          const seq = tpl.seq ? seqOfLength(tpl.seq, n) : undefined;
          const ids = seq ? seq.map((s) => s.id) : Array.from({ length: n }, (_, i) => `b${i + 1}`);
          const fixed = tpl.seq?.fixed ?? 0;
          const slots = tpl.seq ? fixed + ids.length : Math.max(1, tpl.slots);
          const photos = Array.from({ length: slots }, (_, i) => photo(i, kit.photoOw));
          const base: Record<string, string> = Object.fromEntries(tpl.fields.map((f) => [f.key, f.value]));
          const day1 = { ...base };
          const text: Record<string, string> = { ...base, ...J.sample(kit) };
          if (tpl.seq) {
            const bank = tpl.seq.bank[lang];
            ids.forEach((id, i) => {
              for (const [k, v] of Object.entries(bank[i % bank.length] ?? {})) text[`${id}.${k}`] = v;
            });
          }
          const pages = seq ? seqPages(tpl.seq!, seq, text) : 1;
          const { w, h } = designSize(tpl, undefined, seq ? pages : undefined);
          const per = tpl.seq?.perPage ?? 1;
          app.width = 1080;
          app.height = Math.round((1080 * h) / w);
          for (const frame of frames)
            for (const style of ['elegant', 'bold'] as const)
              for (const size of (frame === frames[0] ? ['S', 'M', 'L'] : ['M']) as Look['size'][]) {
                const look: Look = { style, size, frame, swatch: 'tint' };
                const draw = async (key: string, words: Record<string, string>, at: number) => {
                  const input: RenderInput = { template: tpl, photos, text: words, accent: tpl.accents[0], watermark: true, ...(seq ? { seq } : {}), creator: { kit, look, fmt: jf.fmt, sharp: photos.map(() => kit.photoOw >= 1600), perFrame: per } };
                  (window as unknown as { __reseed?: () => void }).__reseed?.(); // seeded grain: equal drawings give equal bytes
                  renderFrame(app, input, at);
                  if (planted) {
                    planted = false;
                    const g = app.getContext('2d')!;
                    g.save();
                    g.resetTransform();
                    g.fillStyle = '#fe0101';
                    g.fillRect(500, 500, 1, 1);
                    g.restore();
                  }
                  out[`${tpl.id}|${kid}|n${n}|${frame}|${style}|${size}|${key}`] = await hashOf(app);
                };
                await draw('still', text, STILL_TIME);
                if (size === 'M' && style === 'elegant') {
                  await draw('day1', day1, STILL_TIME);
                  if (tpl.format !== 'carousel') {
                    await draw('t0.4', text, 0.4);
                    await draw('t1.2', text, 1.2);
                  }
                }
              }
        }
      }
    }
    return out;
  },
};
(window as unknown as { sameCreator: typeof sameCreator }).sameCreator = sameCreator;
