/*
 * A page the QA scripts drive with Playwright (see qa/safezones.mjs). It draws any story template at any moment,
 * with sample or real photos, any type style and long English or Hindi text, and runs the safe-zone lint.
 * Not part of the app: nothing in src/ imports it.
 */
import { TEMPLATES } from '../src/templates';
import { renderFrame, STILL_TIME, type RenderInput } from '../src/engine/render';
import { fontsReady } from '../src/engine/fonts';
import { scene } from '../src/engine/scenes';
import { layoutOf, resolveGrid, type GridStyle } from '../src/engine/layout';
import { isStory, lintText, bandsOf, type SafePreset } from '../src/engine/safezones';
import { DEFAULT_TYPE, ensurePack, PACK_IDS, type PackId } from '../src/engine/typestyle';
import { designSize, type Img, type SceneName, type Template } from '../src/engine/types';

export const LONG_EN = 'Sunday chai with the whole gang at the beach cafe';
export const LONG_HI = 'दोस्तों के साथ श्रद्धा और क्षमा वाली रविवार की चाय, समुद्र किनारे';
/** Long Hindi that reads like a person wrote it: short values (years, times, numbers) stay as they are. For the contact sheets. */
const HI_PHRASES = ['छोटी-छोटी खुशियाँ और बड़ी यादें', 'दोस्तों के साथ श्रद्धा और क्षमा', 'रविवार की चाय, समुद्र किनारे', 'हमेशा साथ, हर मौसम में', 'यह हमारा सबसे प्यारा हिस्सा है', 'सुबह की धूप और ठंडी हवा'];
export type TextMode = 'default' | 'en' | 'hi' | 'realhi';

const real = new Map<string, Img>();

function textFor(tpl: Template, mode: TextMode): Record<string, string> {
  const out: Record<string, string> = {};
  let n = 0;
  for (const f of tpl.fields) {
    const keep = f.value.length <= 8 || /^[\d\s.:/'’·%+,-]+$/.test(f.value);
    out[f.key] = mode === 'default' ? f.value : mode === 'en' ? LONG_EN : mode === 'hi' ? LONG_HI : keep ? f.value : HI_PHRASES[n++ % HI_PHRASES.length];
  }
  return out;
}

type Args = { id: string; layout?: string; text?: TextMode | Record<string, string>; pack?: PackId; accent?: number; real?: boolean; bg?: GridStyle['bg'] };

function tplOf(id: string) {
  const t = TEMPLATES.find((x) => x.id === id);
  if (!t) throw new Error('no template ' + id);
  return t;
}

function photosFor(tpl: Template, useReal: boolean): Img[] {
  const n = tpl.slots;
  const out: Img[] = [];
  const seen: Record<string, number> = {};
  for (let i = 0; i < n; i++) {
    const name = tpl.samples[i % tpl.samples.length] as SceneName;
    const k = (seen[name] = (seen[name] ?? -1) + 1);
    const r = useReal ? real.get(name + ':' + (k % 4)) ?? real.get(name + ':0') : undefined;
    out.push(r ?? scene(name));
  }
  return out;
}

function inputOf(a: Args): RenderInput {
  const tpl = tplOf(a.id);
  const text = typeof a.text === 'object' ? a.text : textFor(tpl, a.text ?? 'default');
  const grid: GridStyle | undefined = tpl.layouts
    ? { layout: a.layout ?? tpl.layouts[0].id, spacing: 'thin', corners: 'round', bg: 'paper', ...tpl.gridDefault, ...(a.bg ? { bg: a.bg } : {}) }
    : undefined;
  if (grid && a.layout) grid.layout = a.layout;
  return {
    template: tpl,
    photos: photosFor(tpl, !!a.real),
    text,
    accent: tpl.accents[a.accent ?? 0],
    watermark: false,
    grid,
    type: { ...DEFAULT_TYPE, pack: a.pack ?? tpl.typeDefault ?? 'original' },
  };
}

const qa = {
  LONG_EN,
  LONG_HI,
  STILL_TIME,
  PACK_IDS: [...PACK_IDS] as PackId[],
  async init() {
    await fontsReady();
    await document.fonts.ready;
  },
  async pack(id: PackId) {
    return ensurePack(id);
  },
  async addPhoto(key: string, b64: string) {
    const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const bmp = await createImageBitmap(new Blob([bin]));
    const c = document.createElement('canvas');
    c.width = bmp.width;
    c.height = bmp.height;
    c.getContext('2d')!.drawImage(bmp, 0, 0);
    real.set(key, { el: c, w: c.width, h: c.height });
  },
  /** Every story template with its layouts and fields. */
  list() {
    return TEMPLATES.filter((t) => isStory({ template: t })).map((t) => ({
      id: t.id,
      duration: t.duration,
      layouts: t.layouts?.map((l) => l.id) ?? [],
      fields: t.fields.map((f) => ({ key: f.key, value: f.value })),
      accents: t.accents.length,
    }));
  },
  /** Draws a story at time `t` and returns a PNG data URL; `overlay` adds the bands and the text boxes in them. */
  shot(a: Args & { t?: number; scale?: number; overlay?: SafePreset }) {
    const input = inputOf(a);
    const layout = layoutOf(input.template, input.grid?.layout);
    const { w, h } = designSize(input.template, layout);
    const s = a.scale ?? 1;
    const cv = document.createElement('canvas');
    cv.width = Math.round(w * s);
    cv.height = Math.round(h * s);
    renderFrame(cv, input, a.t ?? STILL_TIME);
    if (a.overlay) {
      const g = cv.getContext('2d')!;
      g.setTransform(1, 0, 0, 1, 0, 0);
      for (const b of bandsOf(a.overlay)) {
        g.fillStyle = b.id === 'right' ? 'rgba(255,80,160,0.22)' : 'rgba(255,60,60,0.28)';
        g.fillRect(b.x * cv.width, b.y * cv.height, b.w * cv.width, b.h * cv.height);
        g.strokeStyle = 'rgba(255,255,255,0.8)';
        g.lineWidth = Math.max(1, s);
        g.strokeRect(b.x * cv.width, b.y * cv.height, b.w * cv.width, b.h * cv.height);
      }
      for (const t of lintText(input, a.overlay, { at: a.t ?? STILL_TIME })) {
        g.strokeStyle = '#ffe000';
        g.lineWidth = Math.max(1, s);
        g.strokeRect(t.x * s, t.y * s, t.w * s, t.h * s);
      }
    }
    return cv.toDataURL('image/png');
  },
  /** The text that sits in a band of the preset at time `t`. `fixed` adds small fixed labels. `min` is the share of a box that must lie in a band. */
  lint(a: Args & { preset: SafePreset; t?: number; fixed?: boolean; min?: number }) {
    return lintText(inputOf(a), a.preset, { at: a.t ?? STILL_TIME, fixed: a.fixed, min: a.min });
  },
  /** Cells of a layout, for checking that photos stay generous. */
  cells(a: Args) {
    const i = inputOf(a);
    return i.grid ? resolveGrid(i.template, i.grid)?.cells ?? [] : [];
  },
};

declare global {
  interface Window {
    qa: typeof qa;
  }
}
window.qa = qa;
