/*
 * A page the QA scripts drive with Playwright (see qa/safezones.mjs). It draws any story template at any moment,
 * with sample or real photos, any type style and long English or Hindi text, and runs the safe-zone lint.
 * Not part of the app: nothing in src/ imports it.
 */
import { TEMPLATES } from '../src/templates';
import { DRAFTS as DRAFTS0, DRAFT_COPY as COPY0 } from '../src/templates/wave0';
import { WAVE1, DRAFT_COPY as COPY1 } from '../src/templates/wave1';
import { DRAFT_COPY as COPY3 } from '../src/templates/wave3';
import { DRAFT_COPY as COPY5 } from '../src/templates/wave5';
import { shrinkLog } from '../src/templates/wave0/kit';
import { inputSeconds, inputSeqPages, inputTiming, renderFrame, STILL_TIME, type RenderInput } from '../src/engine/render';
import { stats as beatStats } from '../src/engine/beat/transitions';
import { autoFor } from '../src/engine/beat/auto';
import { activeAt } from '../src/engine/beat/transitions';
import { boundaries } from '../src/engine/beat/plan';
import type { Face } from '../src/engine/types';
import type { BeatSource, ReelLen, TransitionId } from '../src/engine/beat/types';
import { fontsReady } from '../src/engine/fonts';
import { clearSceneCache } from '../src/engine/scenes';
import { loadSamples, planTiers, sampleImg, sampleImgs, SAMPLES } from '../src/engine/samples';
import { probeSlots } from '../src/engine/softphotos';
import { placeholderImg } from '../src/engine/placeholder';
import { hit, hitSlot } from '../src/engine/luma';
import { SAMPLE_LIST } from '../src/engine/samples.data';
import { layoutOf, layoutSlots, resolveGrid, type GridStyle, type Layout } from '../src/engine/layout';
import { isStory, lintText, bandsOf, textBoxes, type SafePreset } from '../src/engine/safezones';
import { DEFAULT_TYPE, ensurePack, PACK_IDS, type PackId } from '../src/engine/typestyle';
import { designSize, isCarousel, pagesOf, type Img, type SeqSlide, type Template } from '../src/engine/types';
import { bankText, defaultSeq, nextSlide, samplesOf, seqFields, seqSlots, seqText, slotMap } from '../src/engine/seq';
import { addSlide, removeSlide } from '../src/ui/seqEdit';
import type { Draft } from '../src/ui/Editor';
import { SPLIT } from '../src/ui/homeSplit';
import { dateCopy, pinNow } from '../src/templates/datecopy';
import { currentRung, exportImages, exportSwipeVideo, exportVideo, OUT_H, OUT_W, probeLadder, probeWebCodecs, recordClip, swipeSeconds, videoFormat } from '../src/engine/export';
import { audioProbe, audioSync } from '../src/engine/audioTest';

/** The harness clock stands at 15 Dec 2026, noon in India, so default copy that follows the date is the same on every run (see src/templates/datecopy.ts). `qa.setNow` moves it. */
pinNow(Date.UTC(2026, 11, 15, 6, 30));

export const LONG_EN = 'Sunday chai with the whole gang at the beach cafe';
export const LONG_HI = 'दोस्तों के साथ श्रद्धा और क्षमा वाली रविवार की चाय, समुद्र किनारे';
/** Long Hindi that reads like a person wrote it: short values (years, times, numbers) stay as they are. For the contact sheets. */
const HI_PHRASES = ['छोटी-छोटी खुशियाँ और बड़ी यादें', 'दोस्तों के साथ श्रद्धा और क्षमा', 'रविवार की चाय, समुद्र किनारे', 'हमेशा साथ, हर मौसम में', 'यह हमारा सबसे प्यारा हिस्सा है', 'सुबह की धूप और ठंडी हवा'];
export type TextMode = 'default' | 'hinglish' | 'en' | 'hi' | 'realhi';

/** Wave 0 and wave 1 templates, and their Hinglish / Hindi example copy (the mockup and hardening scripts read these). */
const DRAFTS: Template[] = [...DRAFTS0, ...WAVE1];
const DRAFT_COPY = { ...COPY0, ...COPY1, ...COPY3, ...COPY5 };

const real = new Map<string, Img>();

/** `look`: the layout the text is for; a look with words of its own (the festive card's occasions) starts on those, as the editor does. */
function textFor(tpl: Template, mode: TextMode, look?: Layout, seq?: SeqSlide[]): Record<string, string> {
  const out: Record<string, string> = {};
  let n = 0;
  for (const f of seq && tpl.seq ? seqFields(tpl, seq) : tpl.fields) {
    const keep = f.value.length <= 8 || /^[\d\s.:/'’·%+,-]+$/.test(f.value);
    out[f.key] =
      mode === 'hinglish'
        ? look?.hinglish?.[f.key] ?? tpl.copy?.hinglish?.[f.key] ?? look?.text?.[f.key] ?? f.value
        : mode === 'default'
        ? look?.text?.[f.key] ?? f.value
        : mode === 'en'
        ? LONG_EN
        : mode === 'hi'
        ? LONG_HI
        : keep
        ? f.value
        : HI_PHRASES[n++ % HI_PHRASES.length];
  }
  return out;
}

type Args = {
  id: string;
  layout?: string;
  text?: TextMode | Record<string, string>;
  pack?: PackId;
  accent?: number;
  real?: boolean;
  bg?: GridStyle['bg'];
  /** Per slot: a photo added with addPhoto/makeBad (its key), or null for the template's own sample. */
  use?: (string | null)[];
  /** Time of the frame (seconds); the harness default is the still moment. */
  t?: number;
  /** Draw the "Made with Postique" mark, as a saved file does. */
  watermark?: boolean;
  /** Any accent colour (#RRGGBB), instead of one of the template's own. */
  color?: string;
  /** Variable-slide carousels: how many body slides (the template's default when missing). Ids b1…, variants in turn, like the editor's "+". */
  bodies?: number;
  /** Beat templates: length, transition and music timing. Missing = the Home card's input (Short, no music, no transitions). */
  reel?: { len: ReelLen; tr: TransitionId; music?: BeatSource };
};

/** The body slides of a variable-slide carousel with `n` bodies, made the way the editor's "+" makes them. */
export function seqOf(tpl: Template, n?: number): SeqSlide[] | undefined {
  if (!tpl.seq) return undefined;
  const seq = defaultSeq(tpl.seq).slice(0, n ?? tpl.seq.def);
  while (seq.length < (n ?? 0)) seq.push(nextSlide(tpl.seq, seq));
  return seq;
}

function tplOf(id: string) {
  const t = TEMPLATES.find((x) => x.id === id) ?? DRAFTS.find((x) => x.id === id);
  if (!t) throw new Error('no template ' + id);
  return t;
}

function photosFor(tpl: Template, useReal: boolean, seq?: SeqSlide[]): Img[] {
  const n = seq && tpl.seq ? seqSlots(tpl, seq) : tpl.slots;
  const samples = seq && tpl.seq ? samplesOf(tpl, seq) : tpl.samples;
  const out: Img[] = [];
  const seen: Record<string, number> = {};
  for (let i = 0; i < n; i++) {
    const name = samples[i % samples.length];
    // Real photos are filed by kind of scene (portrait, beach, ...), the sample's `fallback`.
    const kind = SAMPLES[name].fallback;
    const k = (seen[kind] = (seen[kind] ?? -1) + 1);
    const r = useReal ? real.get(kind + ':' + (k % 4)) ?? real.get(kind + ':0') : undefined;
    // A sample is its drawn cartoon until qa.loadSamples() has fetched the photos.
    out.push(r ?? sampleImg(name, 'full'));
  }
  return out;
}

function inputOf(a: Args): RenderInput {
  const tpl = tplOf(a.id);
  const seq = seqOf(tpl, a.bodies);
  // A record of some fields is laid over the defaults, so a test can change one word.
  const look = layoutOf(tpl, a.layout);
  const text = typeof a.text === 'object' ? { ...textFor(tpl, 'default', look, seq), ...a.text } : textFor(tpl, a.text ?? 'default', look, seq);
  const grid: GridStyle | undefined = tpl.layouts
    ? { layout: a.layout ?? tpl.layouts[0].id, spacing: 'thin', corners: 'round', bg: 'paper', ...tpl.gridDefault, ...(a.bg ? { bg: a.bg } : {}) }
    : undefined;
  if (grid && a.layout) grid.layout = a.layout;
  return {
    template: tpl,
    photos: photosFor(tpl, !!a.real, seq).map((p, i) => (a.use?.[i] === 'ph' ? placeholderImg(i) : a.use?.[i] ? real.get(a.use[i]!) ?? p : p)),
    text,
    accent: a.color ?? (a.accent === undefined && look?.accent ? look.accent : tpl.accents[a.accent ?? 0]),
    watermark: !!a.watermark,
    grid,
    type: { ...DEFAULT_TYPE, pack: a.pack ?? tpl.typeDefault ?? 'original' },
    seq,
    reel: a.reel,
  };
}

/** A fast hash of canvas pixels (FNV-1a over every byte), for "same pixels" checks. */
function hashPixels(cv: HTMLCanvasElement) {
  const d = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data;
  let hsh = 2166136261;
  for (let i = 0; i < d.length; i++) hsh = Math.imul(hsh ^ d[i], 16777619);
  return (hsh >>> 0).toString(16);
}

/** A canvas copy of a loaded sample photo, cut to the box (sx, sy, sw, sh as 0..1) and run through `paint`. */
function derive(id: string, box: [number, number, number, number], paint?: (g: CanvasRenderingContext2D, w: number, h: number) => void): Img {
  const src = sampleImg(id as never, 'full');
  const [bx, by, bw, bh] = box;
  const c = document.createElement('canvas');
  c.width = Math.round(src.w * bw);
  c.height = Math.round(src.h * bh);
  const g = c.getContext('2d')!;
  g.drawImage(src.el, src.w * bx, src.h * by, c.width, c.height, 0, 0, c.width, c.height);
  paint?.(g, c.width, c.height);
  return { el: c, w: c.width, h: c.height };
}

/**
 * Four coloured corner squares on grey (red top-left, green top-right, blue bottom-left, white bottom-right): a saved file that came out
 * mirrored, upside down or sideways shows it at once (qa/vrung.mjs, B-042a AC3).
 */
async function markerClip(a: { seconds?: number }) {
  const c = document.createElement('canvas');
  c.width = OUT_W;
  c.height = OUT_H;
  const g = c.getContext('2d')!;
  const sq = 240;
  const draw = () => {
    g.fillStyle = '#404040';
    g.fillRect(0, 0, OUT_W, OUT_H);
    for (const [x, y, col] of [[0, 0, '#f00'], [OUT_W - sq, 0, '#0f0'], [0, OUT_H - sq, '#00f'], [OUT_W - sq, OUT_H - sq, '#fff']] as const) {
      g.fillStyle = col;
      g.fillRect(x, y, sq, sq);
    }
  };
  try {
    const r = await recordClip(c, a.seconds ?? 2, draw, () => {});
    const bytes = new Uint8Array(await r.blob.arrayBuffer());
    let b64 = '';
    for (let i = 0; i < bytes.length; i += 0x8000) b64 += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return { bytes: r.blob.size, encoder: r.encoder, rung: currentRung(), b64: btoa(b64) };
  } finally {
    c.width = 0;
  }
}

const qa = {
  LONG_EN,
  LONG_HI,
  STILL_TIME,
  PACK_IDS: [...PACK_IDS] as PackId[],
  /** Moves the harness clock (an ISO date-time, e.g. '2027-01-02T06:30:00Z'); the date copy is worked out again. Returns what the templates now call today. */
  setNow(iso: string) {
    pinNow(Date.parse(iso));
    return dateCopy();
  },
  /**
   * Variable-slide posts under random "+" and "Remove": `cycles` random steps (seeded), checking after each that no two present body slides
   * share bank words, ids stay within the template's max and the bank's size, variants follow ids, and a removal leaves every other slide's
   * sample photos alone (no user photos). Then a removed slide's edited words come back with the slide. Returns the problems found.
   */
  seqCycles(id: string, seed: number, cycles: number) {
    const tpl = tplOf(id);
    const spec = tpl.seq!;
    let s = seed >>> 0;
    const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
    const mk = (seq: SeqSlide[]): Draft => ({ tpl, seq, raw: Array(seqSlots(tpl, seq)).fill(null), crop: Array(seqSlots(tpl, seq)).fill('auto'), text: seqText(tpl, seq, 'en') }) as unknown as Draft;
    let d = mk(defaultSeq(spec));
    const problems: string[] = [];
    const samplesById = (x: Draft) => {
      const all = samplesOf(tpl, x.seq!);
      return Object.fromEntries(slotMap(tpl, x.seq!).bodies.map((b) => [b.id, all.slice(b.start, b.start + b.count).join(',')]));
    };
    const bankSize = Math.min(spec.bank.en.length, spec.bank.hinglish.length, spec.bank.hindi.length);
    if (spec.max > bankSize) problems.push(`max ${spec.max} > bank ${bankSize}`);
    let adds = 0;
    let removes = 0;
    for (let i = 0; i < cycles; i++) {
      const before = d;
      const grow = d.seq!.length <= spec.min ? true : d.seq!.length >= spec.max ? false : rnd() < 0.5;
      if (grow) {
        const was = d.seq!.length;
        d = addSlide(d, 'en');
        adds++;
        const made = d.seq![d.seq!.length - 1];
        if (d.seq!.length !== was + 1) problems.push(`step ${i}: add did nothing`);
        if (made.v !== (parseInt(made.id.slice(1), 10) - 1) % spec.body.length) problems.push(`step ${i}: ${made.id} has variant ${made.v}`);
      } else {
        const at = d.seq![Math.floor(rnd() * d.seq!.length)];
        const was = samplesById(d);
        d = removeSlide(d, at.id);
        removes++;
        const now = samplesById(d);
        for (const k of Object.keys(now)) if (now[k] !== was[k]) problems.push(`step ${i}: removing ${at.id} changed the samples of ${k}: ${was[k]} → ${now[k]}`);
      }
      const ids = d.seq!.map((x) => x.id);
      if (new Set(ids).size !== ids.length) problems.push(`step ${i}: duplicate ids ${ids}`);
      for (const x of ids) if (parseInt(x.slice(1), 10) > spec.max) problems.push(`step ${i}: id ${x} over max ${spec.max}`);
      const words = ids.map((x) => JSON.stringify(bankText(spec, 'en', x)));
      if (new Set(words).size !== words.length) problems.push(`step ${i}: two slides share bank words (${ids})`);
      if (before.seq === d.seq) problems.push(`step ${i}: nothing changed`);
    }
    return { problems, adds, removes, ids: d.seq!.map((x) => x.id), bankSize, max: spec.max };
  },
  /** The ids on Home (Personal and Creator). */
  homeIds() {
    return [...new Set([...SPLIT.personal, ...SPLIT.creator].map((c) => c.t.id))];
  },
  /** Every template's default words (English and Hinglish, each look's own over them), for checks on stale copy. */
  defaultCopy() {
    return [...TEMPLATES, ...DRAFTS].map((t) => ({
      id: t.id,
      hidden: !!t.hidden,
      en: t.fields.map((f) => f.value),
      hinglish: t.fields.map((f) => t.copy?.hinglish?.[f.key] ?? f.value),
      looks: (t.layouts ?? []).flatMap((l) => [...Object.values(l.text ?? {}), ...Object.values(l.hinglish ?? {})]),
    }));
  },
  async init() {
    await fontsReady();
    await document.fonts.ready;
  },
  /** Redraws the sample pictures (their lettering uses web fonts, so they must not be cached from before the fonts came in). */
  resetScenes() {
    clearSceneCache();
  },
  /** Loads every sample photo at the full tier; shots after this use the real photos instead of the cartoons. */
  async loadSamples() {
    await loadSamples(SAMPLE_LIST.map((d) => d.id), 'full');
  },
  /** The sample photo sizes the editor would fetch for a template (its own dry run and byte budget), in KB. */
  tiers(a: Args) {
    const input = inputOf(a);
    const ids = input.seq ? samplesOf(input.template, input.seq) : input.template.samples;
    const thumbs = sampleImgs(ids, 'thumb');
    const p = probeSlots({ ...input, photos: thumbs });
    const tiers = planTiers(ids, p.scale.map((k, i) => k * thumbs[i].w * Math.max(1, thumbs[i].h / thumbs[i].w)));
    const kb = (i: number) => (tiers[i] === 'full' ? SAMPLES[ids[i]].kb : SAMPLES[ids[i]].tkb);
    return { ids, tiers, fullKB: Math.round(ids.reduce((n, _, i) => n + (tiers[i] === 'full' ? kb(i) : 0), 0)), totalKB: Math.round(ids.reduce((n, _, i) => n + kb(i), 0)) };
  },
  /** Variable-slide carousels: the fewest, default and most body slides, and the slide counts they make. */
  seqInfo(id: string) {
    const sp = tplOf(id).seq;
    if (!sp) throw new Error(id + ' has no seq');
    return { min: sp.min, def: sp.def, max: sp.max, head: sp.head.length, tail: sp.tail.length };
  },
  /** The body slides of a variable-slide carousel with `n` bodies, as the editor's "+" makes them (ids and variants). */
  seqOf(id: string, n: number) {
    return seqOf(tplOf(id), n);
  },
  /**
   * The longest swipe video any carousel can make: every look of every carousel, every slide count a variable post allows
   * (qa/video.mjs and qa/bitrate.mjs read it for the 15 MB size rule).
   */
  longestSwipe() {
    let best = { id: '', layout: '', bodies: 0, seconds: 0 };
    for (const t of [...TEMPLATES, ...DRAFTS].filter((x) => isCarousel(x))) {
      const looks = t.layouts?.map((l) => l.id) ?? [undefined];
      const counts = t.seq ? Array.from({ length: t.seq.max - t.seq.min + 1 }, (_, i) => t.seq!.min + i) : [undefined];
      for (const layout of looks)
        for (const bodies of counts) {
          const seconds = swipeSeconds(inputOf({ id: t.id, layout, bodies }));
          if (seconds > best.seconds) best = { id: t.id, layout: layout ?? '', bodies: bodies ?? 0, seconds };
        }
    }
    return best;
  },
  /** Wave 0 and wave 1 templates: ids, looks (layouts, with their slide counts), accents and their Hinglish / Hindi example copy. */
  drafts() {
    return DRAFTS.map((t) => ({
      id: t.id,
      pages: t.pages,
      slots: t.slots,
      name: t.name,
      accents: t.accents.length,
      layouts: t.layouts?.map((l) => ({ id: l.id, pages: pagesOf(t, l) })) ?? [],
      copy: DRAFT_COPY[t.id],
    }));
  },
  /** Default copy that had to shrink since the last call (wave-0 kit). Empties the list. */
  shrinks() {
    return shrinkLog.splice(0);
  },
  /**
   * Three "bad" photos made from the repo's own samples (call after loadSamples): `bad:dark` (an evening shot taken
   * down to a murky, noisy underexposure), `bad:busy` (a crowded market at full clutter) and `bad:wide` (a 4:1
   * panorama strip, the wrong shape for every slot).
   */
  makeBad() {
    real.set(
      'bad:dark',
      derive('friends-citylights', [0, 0, 1, 1], (g, w, h) => {
        g.fillStyle = 'rgba(4,4,10,0.78)';
        g.fillRect(0, 0, w, h);
        const d = g.getImageData(0, 0, w, h);
        for (let i = 0; i < d.data.length; i += 4) {
          const n = (Math.random() - 0.5) * 18;
          d.data[i] += n;
          d.data[i + 1] += n;
          d.data[i + 2] += n;
        }
        g.putImageData(d, 0, 0);
      }),
    );
    real.set('bad:busy', derive('market-spice', [0, 0, 1, 1]));
    real.set('bad:wide', derive('goa-beach-wide', [0, 0.38, 1, 0.19]));
    return ['bad:dark', 'bad:busy', 'bad:wide'];
  },
  /**
   * Which photo slot a tap would pick at each point (design units, whole strip), after drawing the template once with the given
   * photos (`use: ['ph', ...]` gives empty spots). -1 = nothing. For the tap-target checks (qa/wave0-taps.mjs).
   */
  hits(a: Args, pts: [number, number][], scale = 3) {
    const input = inputOf(a);
    const { w, h } = designSize(input.template, layoutOf(input.template, input.grid?.layout), inputSeqPages(input));
    const c = document.createElement('canvas');
    c.width = Math.round(w * scale);
    c.height = Math.round(h * scale);
    renderFrame(c, input, a.t ?? STILL_TIME);
    return pts.map(([x, y]) => (hitSlot(x * scale, y * scale), hit.slot));
  },
  /** Median milliseconds of `n` draws (no encoding) of the whole template at `scale` pixels per design unit, for the perf checks. */
  drawMs(a: Args, scale = 3, n = 7, slide?: number) {
    const input = inputOf(a);
    const { w, h } = designSize(input.template, layoutOf(input.template, input.grid?.layout), inputSeqPages(input));
    const c = document.createElement('canvas');
    // With `slide`, one carousel slide is drawn alone (the editor preview and the saved slide images do this); otherwise the whole design.
    const view = slide === undefined ? undefined : { x: slide * 360, w: 360 };
    c.width = Math.round((view ? 360 : w) * scale);
    c.height = Math.round(h * scale);
    renderFrame(c, input, a.t ?? STILL_TIME, view);
    const xs: number[] = [];
    for (let i = 0; i < n; i++) {
      const t0 = performance.now();
      renderFrame(c, input, a.t ?? STILL_TIME, view);
      c.getContext('2d')!.getImageData(0, 0, 1, 1); // forces the queued drawing to finish
      xs.push(performance.now() - t0);
    }
    return xs.sort((x, y) => x - y)[n >> 1];
  },
  /** A portrait that the face finder would have answered for (`info.kind === 'face'`, a face above the middle), key `face:portrait`. Call after loadSamples. */
  makeFace() {
    const im = derive('silhouette-window', [0, 0, 1, 1]);
    im.info = { ow: im.w, oh: im.h, state: 'done', refine: 'none', kind: 'face', faces: [{ x: 0.36, y: 0.2, w: 0.28, h: 0.2 }], focus: { x: 0.5, y: 0.3 } };
    real.set('face:portrait', im);
    return 'face:portrait';
  },
  /** A sample photo with a found face (a 0..1 box), as the face finder would answer, filed under `key` for `use` (qa/wave3.mjs panorama tests). Call after loadSamples. */
  withFace(id: string, key: string, face: { x: number; y: number; w: number; h: number }) {
    const im = derive(id, [0, 0, 1, 1]);
    im.info = { ow: im.w, oh: im.h, state: 'done', refine: 'none', kind: 'face', faces: [face], focus: { x: face.x + face.w / 2, y: face.y + face.h / 2 } };
    real.set(key, im);
    return key;
  },
  async pack(id: PackId) {
    return ensurePack(id);
  },
  /** `faces`: what the face finder would have found (0..1 boxes). `small`: hold a copy this much smaller, as the preview does. `bias`: the person's crop pick. */
  async addPhoto(key: string, b64: string, faces?: Face[], small = 1, bias?: Img['bias']) {
    const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const bmp = await createImageBitmap(new Blob([bin]));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * small);
    c.height = Math.round(bmp.height * small);
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
    const img: Img = { el: c, w: c.width, h: c.height, bias };
    if (faces) img.info = { ow: bmp.width, oh: bmp.height, state: 'done', refine: 'none', kind: 'face', faces, focus: { x: faces[0].x + faces[0].w / 2, y: faces[0].y + faces[0].h / 2 } };
    real.set(key, img);
  },
  /** Every story template (or every template with `all`) with its layouts and fields. */
  list(all = false) {
    return TEMPLATES.filter((t) => all || isStory({ template: t })).map((t) => ({
      id: t.id,
      name: t.name,
      hidden: !!t.hidden,
      format: t.format ?? 'story',
      pages: t.pages,
      slots: t.slots,
      duration: t.duration,
      beat: !!t.beat,
      layouts: t.layouts?.map((l) => l.id) ?? [],
      /** Each look's own slide and photo counts (the contact sheet's captions). */
      looks: Object.fromEntries((t.layouts ?? []).map((l) => [l.id, { pages: pagesOf(t, l), slots: layoutSlots(l) }])),
      fields: t.fields.map((f) => ({ key: f.key, value: f.value })),
      accents: t.accents.length,
      story: isStory({ template: t }),
    }));
  },
  /** Draws a story at time `t` and returns a PNG data URL; `overlay` adds the bands and the text boxes in them. */
  shot(a: Args & { t?: number; scale?: number; overlay?: SafePreset; slide?: number }) {
    const input = inputOf(a);
    const layout = layoutOf(input.template, input.grid?.layout);
    const { w, h } = designSize(input.template, layout, inputSeqPages(input));
    const s = a.scale ?? 1;
    const cv = document.createElement('canvas');
    // `slide`: only that slide of a carousel, drawn the way the editor preview and the saved slide images draw it (a view of the strip).
    cv.width = Math.round((a.slide === undefined ? w : 360) * s);
    cv.height = Math.round(h * s);
    renderFrame(cv, input, a.t ?? STILL_TIME, a.slide === undefined ? undefined : { x: a.slide * 360, w: 360 });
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
  /** What the Save sheet would make as an image: size in pixels, bytes and dimensions. */
  async exportImage(a: Args) {
    const [out] = await exportImages(inputOf({ ...a, real: a.real }));
    const bmp = await createImageBitmap(out.blob);
    return { name: out.name, bytes: out.blob.size, w: bmp.width, h: bmp.height, type: out.type };
  },
  /** Every image the Save sheet would save (a carousel: one per slide, a puzzle: one per tile), with `watermark` as asked. */
  async exportImageList(a: Args) {
    const outs = await exportImages(inputOf(a));
    const list = [];
    for (const o of outs) {
      const bmp = await createImageBitmap(o.blob);
      list.push({ name: o.name, bytes: o.blob.size, w: bmp.width, h: bmp.height, type: o.type });
    }
    return list;
  },
  /** Like exportImageList, plus the time and the peak JS heap while the files were made (the 10-slide memory check). */
  async exportImageStats(a: Args) {
    const mem = () => (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? 0;
    const before = mem();
    let peak = before;
    const timer = setInterval(() => (peak = Math.max(peak, mem())), 20);
    const t0 = performance.now();
    let outs;
    try {
      outs = await exportImages(inputOf(a));
    } finally {
      clearInterval(timer);
    }
    const ms = performance.now() - t0;
    const list = [];
    for (const o of outs) {
      const bmp = await createImageBitmap(o.blob);
      list.push({ name: o.name, bytes: o.blob.size, w: bmp.width, h: bmp.height });
      bmp.close();
    }
    return { list, ms, beforeMB: before / 1048576, peakMB: peak / 1048576 };
  },
  /** The video the Save sheet would make (a `swipe: true` carousel makes its swipe video). Reports the path used, time and peak JS heap. */
  async exportVideo(a: Args & { keep?: boolean; swipe?: boolean; music?: { b64: string; start: number; vol: number } }) {
    await probeLadder();
    const fmt = videoFormat();
    if (!fmt) return { error: 'no video format' };
    const mem = () => (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? 0;
    let peak = mem();
    const timer = setInterval(() => (peak = Math.max(peak, mem())), 100);
    const t0 = performance.now();
    const input = inputOf(a);
    let out;
    try {
      const song = a.music ? { src: Uint8Array.from(atob(a.music.b64), (c) => c.charCodeAt(0)).buffer, start: a.music.start, vol: a.music.vol } : undefined;
      out = await (a.swipe ? exportSwipeVideo(input, () => {}) : exportVideo(input, () => {}, song));
    } finally {
      clearInterval(timer);
    }
    const ms = performance.now() - t0;
    let b64: string | undefined;
    if (a.keep) {
      const bytes = new Uint8Array(await out.blob.arrayBuffer());
      let s = '';
      for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      b64 = btoa(s);
    }
    return { name: out.name, bytes: out.blob.size, type: out.type, fmt: fmt.mime, encoder: out.encoder, rung: currentRung(), audio: out.audio, audioWhy: out.audioWhy, seconds: a.swipe ? swipeSeconds(input) : inputSeconds(input), ms, peakHeapMB: peak / 1048576, b64 };
  },
  videoFormat() {
    return videoFormat();
  },
  /** The compiled beat plan of a beat template's input (frames at 30 fps), and the length in seconds. */
  plan(a: Args) {
    const input = inputOf(a);
    const t = inputTiming(input);
    return t ? { ...t, seconds: inputSeconds(input), auto: input.template.beat ? boundaries(t).map((_, i) => autoFor(input.template.beat!, t, i + 1, a.reel?.music?.energy)) : [] } : null;
  },
  /**
   * Frames `from`..`to` (video frame numbers) drawn at `w`×`h` through the same renderFrame path as an export. For each: a hash of its pixels,
   * its mean luma, and the mean absolute difference from the frame before it in the list (frame-diff energy). `png` also returns the frame as a data URL.
   */
  frames(a: Args & { from: number; to: number; w?: number; h?: number; png?: boolean }) {
    const input = inputOf(a);
    // The same frames with the transition off (tr 'cut'): `dev` is how far each frame is from its plain self (mean abs difference).
    const plain: RenderInput | null = input.reel ? { ...input, reel: { ...input.reel, tr: 'cut' } } : null;
    const w = a.w ?? 180;
    const h = a.h ?? Math.round((w * 16) / 9);
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const g = cv.getContext('2d', { willReadFrequently: true })!;
    const out: { f: number; hash: string; plain: string; dev: number; luma: number; diff: number; png?: string }[] = [];
    let prev: Uint8ClampedArray | null = null;
    for (let f = a.from; f <= a.to; f++) {
      let plainHash = '';
      let pd: Uint8ClampedArray | null = null;
      if (plain) {
        (window as unknown as { __reseed?: () => void }).__reseed?.();
      renderFrame(cv, plain, f / 30, undefined, undefined, true);
        pd = new Uint8ClampedArray(g.getImageData(0, 0, w, h).data);
        let ph = 2166136261;
        for (let i = 0; i < pd.length; i += 4) ph = Math.imul(ph ^ pd[i] ^ (pd[i + 1] << 8) ^ (pd[i + 2] << 16), 16777619);
        plainHash = (ph >>> 0).toString(16);
      }
      (window as unknown as { __reseed?: () => void }).__reseed?.();
      renderFrame(cv, input, f / 30, undefined, undefined, true);
      const d = g.getImageData(0, 0, w, h).data;
      let dev = 0;
      if (pd) for (let i = 0; i < d.length; i += 4) dev += Math.abs(d[i] - pd[i]) + Math.abs(d[i + 1] - pd[i + 1]) + Math.abs(d[i + 2] - pd[i + 2]);
      let hsh = 2166136261;
      let luma = 0;
      let diff = 0;
      for (let i = 0; i < d.length; i += 4) {
        hsh = Math.imul(hsh ^ d[i] ^ (d[i + 1] << 8) ^ (d[i + 2] << 16), 16777619);
        luma += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
        if (prev) diff += Math.abs(d[i] - prev[i]) + Math.abs(d[i + 1] - prev[i + 1]) + Math.abs(d[i + 2] - prev[i + 2]);
      }
      const px = d.length / 4;
      out.push({ f, hash: (hsh >>> 0).toString(16), plain: plainHash, dev: dev / (px * 3), luma: luma / px, diff: prev ? diff / (px * 3) : 0, png: a.png ? cv.toDataURL('image/png') : undefined });
      prev = new Uint8ClampedArray(d);
    }
    return out;
  },
  /**
   * Milliseconds each frame of a whole video takes to draw at the preview size (every frame, in order, one pixel read back so the browser
   * finishes the drawing), with whether the frame is inside a transition window. For the "no slower in a window" check (qa/editor-perf.mjs).
   */
  frameTimes(a: Args & { w?: number }) {
    const input = inputOf(a);
    const w = a.w ?? 540;
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = Math.round((w * 16) / 9);
    const g = cv.getContext('2d', { willReadFrequently: true })!;
    const n = Math.round(inputSeconds(input) * 30);
    const t = inputTiming(input);
    // Inside a window = a frame the transition actually changes (its own pre/post frames); the frame before it (where the incoming side is made ready) is outside.
    const spec = input.template.beat;
    const win = (f: number) => (t && spec && input.reel ? !!activeAt(spec, t, input.reel.tr, f, input.reel.music) : false);
    const out: { ms: number; inWin: boolean }[] = [];
    for (let f = 0; f < n; f++) {
      const t0 = performance.now();
      renderFrame(cv, input, f / 30, undefined, undefined, true);
      g.getImageData(0, 0, 1, 1);
      out.push({ ms: performance.now() - t0, inWin: win(f) });
    }
    return out;
  },
  /** Render counters (beat engine): live template draws and frozen ones since the last reset. */
  resetCounters() {
    beatStats.draws = beatStats.frozen = beatStats.copies = 0;
  },
  counters() {
    return { ...beatStats };
  },
  /** Draws every frame of the video once (as an export does, at a small size) and reports the counters, for the cost rule. */
  drawAll(a: Args & { w?: number }) {
    const input = inputOf(a);
    const w = a.w ?? 180;
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = Math.round((w * 16) / 9);
    const n = Math.round(inputSeconds(input) * 30);
    beatStats.draws = beatStats.frozen = beatStats.copies = 0;
    const frozenAt: number[] = [];
    for (let f = 0; f < n; f++) {
      const z = beatStats.frozen;
      renderFrame(cv, input, f / 30, undefined, undefined, true);
      if (beatStats.frozen !== z) frozenAt.push(f);
    }
    return { frames: n, ...beatStats, frozenAt, hash: hashPixels(cv) };
  },
  /** W3b (qa/audio-sync.mjs): a flash-and-click clip exported with music; what the browser can encode. */
  audioSync,
  audioProbe,
  markerClip,
  /** The ladder's pick and every answer it got (`?vrung=` forces a rung; qa/vrung.mjs stubs isConfigSupported). */
  async ladder() {
    const rung = await probeLadder();
    const music = await probeWebCodecs();
    const { S } = await import('../src/platform/measure');
    return { rung, music, note: S.ladder, transcode: S.transcode, format: videoFormat() };
  },
  /** The ladder line of the measure report and the Audio check's ladder lines (B-042a AC7). */
  async telemetry() {
    await probeLadder();
    const { report } = await import('../src/platform/measureReport');
    const { runAudioCheck } = await import('../src/platform/audioCheck');
    const ladderLine = (await report()).split('\n').find((l) => /H\.264 ladder/.test(l)) ?? '';
    const lines: string[] = [];
    await runAudioCheck(null, (l) => lines.push(l));
    return { ladderLine, audioCheck: lines };
  },
  /** Every piece of text of a story at time `t`, editable or not, with its box in design units. */
  boxes(a: Args & { t?: number }) {
    return textBoxes(inputOf(a), a.t ?? STILL_TIME);
  },
  /** Milliseconds per frame (median of 5 runs of `n` frames over the whole video) at the preview size, for a performance check. */
  bench(a: Args & { n?: number }) {
    const input = inputOf(a);
    const layout = layoutOf(input.template, input.grid?.layout);
    const { w, h } = designSize(input.template, layout, inputSeqPages(input));
    const cv = document.createElement('canvas');
    cv.width = Math.round(w * 1.5);
    cv.height = Math.round(h * 1.5);
    const n = a.n ?? 60;
    const runs: number[] = [];
    for (let r = 0; r < 5; r++) {
      const t0 = performance.now();
      for (let i = 0; i < n; i++) {
        renderFrame(cv, input, (i / n) * inputSeconds(input));
        // Reading a pixel back makes the browser finish the drawing, so the time is the real cost of a frame.
        cv.getContext('2d')!.getImageData(0, 0, 1, 1);
      }
      runs.push((performance.now() - t0) / n);
    }
    runs.sort((x, y) => x - y);
    return runs[2];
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
