/* B1 dev harness (not app code): draws a Creator template for a fake kit at 1080 px and returns PNG data URLs. window.crRender(job) */
import { TEMPLATES } from '../../src/templates';
import { renderFrame } from '../../src/engine/render';
import { loadFile } from '../../src/engine/photo';
import { fontsReady } from '../../src/engine/fonts';
import { loadCreatorFonts } from '../../src/creator/fonts';
import { oklchToHex } from '../../src/creator/oklch';
import { NEUTRAL_KIT } from '../../src/creator/neutral';
import { JOBS } from '../../src/creator/jobs';
import { designSize, type Template } from '../../src/engine/types';
import type { CreatorDraw, Kit, KitColour } from '../../src/creator/contract';

const ok = (L: number, C: number, H: number) => oklchToHex(L, C, H);
const col = (seed: [number, number, number], tint: [number, number, number], mid: [number, number, number], deep: [number, number, number]): KitColour => ({
  seed: ok(...seed), tint: ok(...tint), mid: ok(...mid), deep: ok(...deep), bold: ok(...seed), ink: '#1B1714', paper: '#F6F1E9',
});
export const KITS: Record<string, Kit> = {
  k1: { ...NEUTRAL_KIT, name: 'Gulmohar Bakes', kind: 'food', lang: 'hinglish', signature: 'scallop', city: 'Pune', wa: { number: '98765 43210', app: 'wa' },
    colour: col([0.5, 0.15, 8], [0.958, 0.016, 20], [0.86, 0.065, 12], [0.255, 0.06, 8]) },
  k2: { ...NEUTRAL_KIT, name: 'Neel Threads', kind: 'clothes', lang: 'en', signature: 'print', city: 'Jaipur', wa: { number: '98290 12345', app: 'wa' },
    colour: col([0.4, 0.14, 268], [0.957, 0.012, 255], [0.86, 0.05, 262], [0.25, 0.012, 60]) },
  k3: { ...NEUTRAL_KIT, name: 'मेहर स्टूडियो', kind: 'beauty', lang: 'hi', signature: 'cameo', city: 'लखनऊ', wa: { number: '94150 67890', app: 'wa' },
    colour: col([0.47, 0.095, 122], [0.958, 0.018, 105], [0.87, 0.065, 108], [0.255, 0.045, 128]) },
};

async function img(url: string) {
  const b = await (await fetch(url)).blob();
  return loadFile(new File([b], 'p.jpg', { type: 'image/jpeg' }), 2048);
}

export type Job = { tpl: string; kit: string; photo: string; look?: Partial<CreatorDraw['look']>; text?: Record<string, string>; sharp?: boolean; fmt: CreatorDraw['fmt']; kitPatch?: Partial<Kit> };

(window as unknown as { crRender: (j: Job) => Promise<string[]> }).crRender = async (j) => {
  await fontsReady();
  await loadCreatorFonts();
  await document.fonts.load('500 20px "Inter Tight"');
  await document.fonts.load('600 20px "Inter Tight"');
  await document.fonts.load('400 20px "Tiro Devanagari Hindi"', 'आ');
  const t = TEMPLATES.find((x) => x.id === j.tpl) as Template;
  const kit = { ...KITS[j.kit], ...(j.kitPatch ?? {}) } as Kit;
  const job = (j.tpl.startsWith('cr-newin') ? 'cr-newin' : j.tpl.startsWith('cr-restock') ? 'cr-restock' : j.tpl.startsWith('cr-offer') ? 'cr-offer' : 'cr-prices') as keyof typeof JOBS;
  const look = { ...JOBS[job].defaults(kit), ...(j.look ?? {}) };
  const photo = await img(j.photo);
  const creator: CreatorDraw = { kit, look, fmt: j.fmt, sharp: [j.sharp ?? true] };
  const { w, h } = designSize(t);
  const pages = t.pages ?? 1;
  const out: string[] = [];
  const text: Record<string, string> = {};
  for (const f of t.fields) text[f.key] = f.value;
  Object.assign(text, j.text ?? {});
  for (let i = 0; i < pages; i++) {
    const cv = document.createElement('canvas');
    cv.width = 1080;
    cv.height = Math.round((1080 * (t.format === 'carousel' ? 450 : h)) / (t.format === 'carousel' ? 360 : w));
    renderFrame(cv, { template: t, photos: [photo], text, accent: '#000', watermark: false, creator }, 99, t.format === 'carousel' ? { x: i * 360, w: 360 } : undefined);
    out.push(cv.toDataURL('image/png'));
  }
  return out;
};
(window as unknown as { crReady: boolean }).crReady = true;
