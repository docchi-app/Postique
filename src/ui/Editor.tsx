import { Fragment, useDeferredValue, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { applyFilter, FILTERS, loadFile, loadFiles, PREVIEW_SIDE, resize, thumb, type FilterId } from '../engine/photo';
import { useBack } from '../platform/back';
import { defaultGrid, layoutOf, layoutSlots, suggestLayout, type GridStyle, type Layout } from '../engine/layout';
import { placeholderImg } from '../engine/placeholder';
import { PROFILE_SIZE } from '../engine/profile';
import { loadSample, onSamples, planTiers, releaseSamples, sampleImg, sampleImgs, sampleVersion, type Tier } from '../engine/samples';
import { chipFamily, chipText, COLOURS, DEFAULT_TYPE, EFFECTS, loadChipFonts, loadPack, MOTIONS, normalizeType, PACKS, packLoaded, type Effect, type Motion, type PackId, type TextColour, type TypeSel } from '../engine/typestyle';
import { onMeasured } from '../engine/quality';
import { probeSlots, verdictsOf } from '../engine/softphotos';
import { refineFaces, wouldBenefit } from '../engine/focus';
import { bandsOf, isStory, lintText, SAFE_PRESETS, textBoxes, type SafePreset } from '../engine/safezones';
import { STRIP_VIEW } from '../engine/strip';
import { slotBoxes } from '../engine/luma';
import './editor-v2.css';
import { mock, mockFiles } from './mock';
import { KB_H, MockKeyboard } from './MockKeyboard';
import { designSize, isCarousel, isPuzzle, SLIDE_H, SLIDE_W, STORY_H, type CropBias, type Img, type SeqSlide, type Template } from '../engine/types';
import { inputPages } from '../engine/render';
import { type CountWarn, countWarnings, defaultSeq, seqFields, seqRange, seqText, slideList, slotMap, slideOfKey } from '../engine/seq';
import { addSlide, canAdd, canRemove, draftSamples, emptySpots, growFor, maxSlots, placeSpare, removeSlide, setOf, type Spare } from './seqEdit';
import { sameEdits } from './draftEdits';
import type { Lang, Strings } from '../i18n';
import { GUIDES } from '../templates/guides';
import { LiveCanvas } from './LiveCanvas';
import { useFiltered } from './useFiltered';
import { haptic, reducedMotion } from './motion';
import { toast } from '../platform/toast';
import { Thumb } from './Thumb';

export type Draft = {
  tpl: Template;
  /** One entry per slot. Empty means the sample picture is used. */
  raw: (Img | null)[];
  filter: FilterId;
  strength: number;
  text: Record<string, string>;
  accent: string;
  watermark: boolean;
  /** Templates with layouts: the layout and style. While `auto` is true the layout follows the photos. */
  grid?: GridStyle & { auto: boolean };
  /** Type style, text effect, text colour and text animation. */
  type: TypeSel;
  /** Per photo: which part to show when the photo is taller or wider than its spot. `auto` keeps faces in frame. */
  crop: CropBias[];
  /** Variable-slide carousels: the body slides (id + variant, fixed when the slide was made). `raw` and `crop` follow the slot order of `slotMap`. */
  seq?: SeqSlide[];
  /** Photos of slides the person removed, kept so none is lost: "Not in your post" in the Photos tab. Never saved. */
  spare?: Spare[];
};

export function newDraft(tpl: Template): Draft {
  return {
    tpl,
    seq: tpl.seq ? defaultSeq(tpl.seq) : undefined,
    raw: Array(tpl.slots).fill(null),
    filter: 'original',
    strength: 70,
    text: Object.fromEntries(tpl.fields.map((f) => [f.key, f.value])),
    accent: tpl.accents[0],
    watermark: true,
    grid: defaultGrid(tpl),
    type: { ...DEFAULT_TYPE, pack: tpl.typeDefault ?? 'original' },
    crop: Array(tpl.slots).fill('auto'),
  };
}

let releaseTimer = 0;
/** A template is about to open: the previous editor's delayed release of full-size samples must not hit its preloaded photos. */
export const keepSamples = () => clearTimeout(releaseTimer);

/** Which size to load each sample photo at: a dry run of the template tells which spots are big enough for the full picture. */
const tiersOf = new WeakMap<Draft, Tier[]>();
export function sampleTiers(d: Draft): Tier[] {
  const hit = tiersOf.get(d);
  if (hit) return hit;
  const ids = draftSamples(d);
  const thumbs = sampleImgs(ids, 'thumb');
  const p = probeSlots({ template: d.tpl, photos: thumbs, text: d.text, accent: d.accent, watermark: false, grid: d.grid, type: d.type, seq: d.seq });
  const out = planTiers(ids, p.scale.map((k, i) => k * thumbs[i].w * Math.max(1, thumbs[i].h / thumbs[i].w)));
  tiersOf.set(d, out);
  return out;
}

/** A draft saved before type styles existed has no `type`; this fills it in. */
export function withType(d: Omit<Draft, 'type' | 'crop'> & { type?: Partial<TypeSel> | null; crop?: CropBias[] }): Draft {
  return { ...d, type: normalizeType(d.type), crop: d.crop ?? Array(d.raw.length).fill('auto') };
}

/** How many photo slots the current layout shows. */
export function visibleSlots(d: Draft) {
  // A variable-slide carousel has exactly the spots its slides have.
  if (d.seq) return d.raw.length;
  const l = layoutOf(d.tpl, d.grid?.layout);
  return l ? layoutSlots(l) : d.tpl.slots;
}

/** While the layout is on auto, it follows the photos the user has added. */
export function applyAuto(d: Draft): Draft {
  if (!d.grid?.auto) return d;
  const id = suggestLayout(d.tpl, d.raw.filter((r): r is Img => !!r));
  return id === d.grid.layout ? d : { ...d, grid: { ...d.grid, layout: id } };
}

/**
 * The picture each slot shows: the person's photo; a sample photo until they add their first one; after that an
 * empty spot (the grey "+"). `tiers` says which size of sample to use per slot (small ones are fine for small spots).
 */
export function slotImages(d: Draft, tiers?: Tier[], samples = draftSamples(d)): Img[] {
  const user = d.raw.some(Boolean);
  return d.raw.map((r, i) => r ?? (user ? placeholderImg(i) : sampleImg(samples[i % samples.length], tiers?.[i] ?? 'thumb')));
}

/** Lets the Save sheet open the photo picker from a tap, which the browser only allows straight from a tap. */
export const picker = { open: null as null | (() => void) };

/** Which example-copy set the text is on: one of the template's sets as it stands, or `custom` once any word was changed. */
type CopySet = 'en' | 'hinglish' | 'custom';

/**
 * The text of one example-copy set: every field's English default, with the set's own words laid over it. A look that has
 * its own words (the festive card's occasions, `Layout.text` / `Layout.hinglish`) lays them over the template's. A
 * variable-slide carousel's words come from its slides (`seq`).
 */
function copyText(tpl: Template, set: 'en' | 'hinglish', look?: Layout, seq?: SeqSlide[]): Record<string, string> {
  if (tpl.seq && seq) return seqText(tpl, seq, set);
  const en = { ...Object.fromEntries(tpl.fields.map((f) => [f.key, f.value])), ...look?.text };
  return set === 'en' ? en : { ...en, ...tpl.copy?.hinglish, ...look?.hinglish };
}

/** Every field of the post, in reading order: the template's own, or for a variable-slide carousel the ones its slides have. */
const fieldsOf = (d: Draft) => (d.tpl.seq && d.seq ? seqFields(d.tpl, d.seq) : d.tpl.fields);

function copySetOf(tpl: Template, text: Record<string, string>, look?: Layout, seq?: SeqSlide[]): CopySet {
  const fields = tpl.seq && seq ? seqFields(tpl, seq) : tpl.fields;
  const same = (a: Record<string, string>) => fields.every((f) => (text[f.key] ?? '') === (a[f.key] ?? ''));
  return same(copyText(tpl, 'en', look, seq)) ? 'en' : same(copyText(tpl, 'hinglish', look, seq)) ? 'hinglish' : 'custom';
}

/**
 * Moves the words from one look's defaults to another's, field by field: a field still holding the old look's default (in the
 * English or the Hinglish set, whichever the text mostly is) takes the new look's; any other field is the person's and stays.
 */
function swapLookText(tpl: Template, text: Record<string, string>, from: Layout | undefined, to: Layout): Record<string, string> {
  const en = copyText(tpl, 'en', from);
  const hi = copyText(tpl, 'hinglish', from);
  const differ = tpl.fields.map((f) => f.key).filter((k) => en[k] !== hi[k]);
  const hinglish = differ.filter((k) => text[k] === hi[k]).length > differ.filter((k) => text[k] === en[k]).length;
  const old = hinglish ? hi : en;
  const next = copyText(tpl, hinglish ? 'hinglish' : 'en', to);
  // Spread over the existing text, so any key that is not a field here is kept as it is.
  return { ...text, ...Object.fromEntries(tpl.fields.filter((f) => (text[f.key] ?? '') === (old[f.key] ?? '')).map((f) => [f.key, next[f.key]])) };
}

type Tab = 'photos' | 'layout' | 'filter' | 'text' | 'colour';
type Tool = 'photos' | 'words' | 'look' | 'colour' | 'type';
type Sub = 'layout' | 'filter' | 'colour' | 'type';
type Step = 'photos' | 'words' | 'look';

/** v2 prototype strings (English | Hindi). */
const V2S = {
  en: {
    tool: { photos: 'Photos', words: 'Words', look: 'Look', colour: 'Colour', type: 'Type' } as Record<Tool, string>,
    save: 'Save',
    add: 'Add',
    replace: 'Replace',
    resize: 'Resize panel',
    replay: 'Replay',
    spare: (n: number) => `${n} spare`,
    keep: 'Keep samples',
    seeAll: 'See all',
    allPhotos: 'All photos',
    rmEnds: "The cover and the last slide can't be removed",
    prev: 'Previous box',
    next: 'Next box',
    tools: 'Tools',
    coach: 'Tap a photo or a word to change it',
    nextTo: (x: string) => `Next: ${x}`,
    progress: (n: number) => `${n} of 3 steps`,
    how: 'How to use',
    crop: 'Crop',
    back: 'Back',
    howShort: 'How to',
    howGot: 'Got it',
    howBest: 'Works best with',
    howGeneric: ['Add your photos: tap Photos, then Add.', 'Tap a word on the card to type your own.', 'Try a look, then Save.'],
    coachA: 'Tap a photo or a word on the card to change it. ? shows how.',
    more: 'More room',
    less: 'Less room',
    allPhotosOpen: 'All photos',
    grid: 'Photo grid',
    moveL: 'Move earlier',
    moveR: 'Move later',
    remove: 'Remove',
    removed: 'Photo removed',
    place: 'Tap a spare to place it',
    notInPost: 'Not in your post',
    add2: 'Add photos',
    sampleOnly: 'Sample picture. Add yours to crop or move.',
    safeOff: 'Safe area off',
    safeOn: 'Safe area on',
    previewAs: 'Preview as',
    nudge: { photos: 'Nice! Now add photos ›', words: 'Photos in. Now your words ›', look: 'Looking good. Pick a look ›', save: 'All set. Save it ›' },
  },
  hi: {
    tool: { photos: 'फ़ोटो', words: 'शब्द', look: 'लुक', colour: 'रंग', type: 'फ़ॉन्ट' } as Record<Tool, string>,
    save: 'सेव',
    add: 'जोड़ें',
    replace: 'बदलें',
    resize: 'पैनल का आकार',
    replay: 'फिर चलाएँ',
    spare: (n: number) => `${n} अलग`,
    keep: 'ये फ़ोटो रखें',
    seeAll: 'सब देखें',
    allPhotos: 'सभी फ़ोटो',
    rmEnds: 'पहली और आख़िरी स्लाइड हटाई नहीं जा सकतीं',
    prev: 'पिछला बॉक्स',
    next: 'अगला बॉक्स',
    tools: 'औज़ार',
    coach: 'फ़ोटो या शब्द पर टैप करके बदलें',
    nextTo: (x: string) => `आगे: ${x}`,
    progress: (n: number) => `3 में से ${n} कदम`,
    how: 'कैसे इस्तेमाल करें',
    crop: 'क्रॉप',
    back: 'वापस',
    howShort: 'मदद',
    howGot: 'समझ गया',
    howBest: 'इनके लिए सबसे अच्छा',
    howGeneric: ['फ़ोटो जोड़ने के लिए फ़ोटो खोलें, फिर जोड़ें।', 'अपने शब्द लिखने के लिए कार्ड पर शब्द पर टैप करें।', 'एक लुक चुनें, फिर सेव करें।'],
    coachA: 'कार्ड पर फ़ोटो या शब्द पर टैप करके बदलें। ? में तरीका है।',
    more: 'ज़्यादा जगह',
    less: 'कम जगह',
    allPhotosOpen: 'सभी फ़ोटो',
    grid: 'फ़ोटो ग्रिड',
    moveL: 'पहले करें',
    moveR: 'बाद में करें',
    remove: 'हटाएँ',
    removed: 'फ़ोटो हटाई गई',
    place: 'अलग फ़ोटो पर टैप करके लगाएँ',
    notInPost: 'पोस्ट में नहीं है',
    add2: 'फ़ोटो जोड़ें',
    sampleOnly: 'नमूना तस्वीर। क्रॉप या जगह बदलने के लिए अपनी जोड़ें।',
    safeOff: 'सेफ़ एरिया बंद',
    safeOn: 'सेफ़ एरिया चालू',
    previewAs: 'ऐसे देखें',
    nudge: { photos: 'बढ़िया! अब फ़ोटो जोड़ें ›', words: 'फ़ोटो लग गए। अब शब्द ›', look: 'अच्छा लग रहा है। लुक चुनें ›', save: 'सब तैयार। सेव करें ›' },
  },
};

const ICO: Record<string, string> = {
  photos: 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm2 11 3.5-4.5 2.5 3 2-2.5L19 16zM8.5 9.2a1.2 1.2 0 1 0 0 .01',
  words: 'M4 6h16M4 12h10M4 18h14',
  look: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM18 15l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8z',
  colour: 'M12 3.5s6 6.2 6 10.5a6 6 0 0 1-12 0C6 9.700 12 3.500 12 3.500z',
  type: 'M5 6V4h14v2M12 4v16M9 20h6',
  plus: 'M12 5v14M5 12h14',
  check: 'M5 12.500l4.500 4.500L19 7.500',
};
function Ico({ n }: { n: string }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={ICO[n]} />
    </svg>
  );
}


type Props = {
  d: Draft;
  set: (fn: (d: Draft) => Draft) => void;
  s: Strings;
  lang: Lang;
  onBack: () => void;
  onExport: () => void;
  /** Changes when the Save sheet asks to look at the photos again. */
  reviewKey?: number;
};

export function Editor({ d, set, s, lang, onBack, onExport, reviewKey }: Props) {
  const [tab, setTab] = useState<Tab>('photos');
  const dir = useMemo(() => mock.dir ?? new URLSearchParams(location.search).get('dir') ?? 'a', []);
  const v2 = dir !== '0';
  /** Direction C is the recommended one: the Design DA's fixes apply to it only (A and B stay as the earlier options). */
  const isC = dir === 'c';
  const isA = dir === 'a';
  /** The Design DA fixes (keyboard zoom, honest ticks, one replay, DPR cap, ...) are built into A (the owner's pick) and C; B stays an earlier option. */
  const fx = isA || isC;
  const [warm, setWarm] = useState(false);
  const [strengthOpen, setStrengthOpen] = useState(false);
  useEffect(() => {
    if (reviewKey) setTab('photos');
  }, [reviewKey]);
  const [holding, setHolding] = useState(false);
  const [busy, setBusy] = useState<number[]>([]);
  const [loadError, setLoadError] = useState(false);
  // The slot whose "may look soft" note is open.
  const [note, setNote] = useState<number | null>(null);
  // Story safe zones: a preview-only overlay of where the apps put their own buttons. The choice is remembered.
  const [safe, setSafe] = useState<SafePreset | null>(() => {
    try {
      const v = localStorage.getItem('postique.safe');
      return SAFE_PRESETS.includes(v as SafePreset) ? (v as SafePreset) : null;
    } catch {
      return null;
    }
  });
  const [safePreset, setSafePreset] = useState<SafePreset>(() => {
    try {
      const v = localStorage.getItem('postique.safe.preset');
      return SAFE_PRESETS.includes(v as SafePreset) ? (v as SafePreset) : 'story';
    } catch {
      return 'story';
    }
  });
  const saveSafe = (on: boolean, preset: SafePreset) => {
    try {
      localStorage.setItem('postique.safe', on ? preset : '');
      localStorage.setItem('postique.safe.preset', preset);
    } catch {
      // Private window: the choice just is not remembered.
    }
  };
  const [slide, setSlide] = useState(0);
  // Phones start on one large slide; wide screens have room for the whole strip.
  const [whole, setWhole] = useState(() => window.matchMedia?.('(min-width: 900px)').matches ?? false);
  const guide = GUIDES[d.tpl.id];
  const guideKey = 'postique.guide.' + d.tpl.id;
  // The guide opens by itself the first time a template is used.
  const [guideOpen, setGuideOpen] = useState(() => !!guide && !localStorage.getItem(guideKey));
  const closeGuide = () => {
    localStorage.setItem(guideKey, '1');
    setGuideOpen(false);
  };
  // Phone back closes the soft-photo note and the filter strength panel before it leaves the editor.
  // The how-to guide is inline, not an overlay: back skips it (owner 2026-12-14).
  const noteShown = note !== null && !!d.raw[note]?.info;
  const strengthShown = tab === 'filter' && strengthOpen;
  useBack(noteShown, () => setNote(null));
  useBack(strengthShown, () => setStrengthOpen(false));
  const multiRef = useRef<HTMLInputElement>(null);
  const oneRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    picker.open = () => multiRef.current?.click();
    return () => void (picker.open = null);
  }, []);
  const slotRef = useRef(0);

  const carousel = isCarousel(d.tpl);
  const puzzle = isPuzzle(d.tpl);
  const layout = layoutOf(d.tpl, d.grid?.layout);
  const pages = carousel ? inputPages({ template: d.tpl, grid: d.grid, seq: d.seq }) : 1;
  const tabs: Tab[] = d.tpl.layouts ? ['photos', 'layout', 'filter', 'text', 'colour'] : ['photos', 'filter', 'text', 'colour'];
  const shown = visibleSlots(d);
  const [profile, setProfile] = useState(false);

  // Type styles load on demand. The pack is applied to the draft once its fonts are in, so the
  // preview never flashes a fallback face; the chip shows a small spinner meanwhile.
  const [loadingPack, setLoadingPack] = useState<PackId | null>(null);
  const [packError, setPackError] = useState(false);
  const wanted = useRef<PackId>(d.type.pack);
  useEffect(() => {
    // A template that suggests a style opens with its fonts already on the way.
    if (!packLoaded(d.type.pack)) void loadPack(d.type.pack);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (tab === 'text') void loadChipFonts();
  }, [tab]);
  const setType = (patch: Partial<TypeSel>) => set((x) => ({ ...x, type: { ...x.type, ...patch } }));
  async function pickPack(id: PackId) {
    haptic();
    setPackError(false);
    wanted.current = id;
    if (packLoaded(id)) {
      setLoadingPack(null);
      setType({ pack: id });
      return;
    }
    setLoadingPack(id);
    const ok = await loadPack(id);
    // The person may have tapped another style while this one was loading.
    if (wanted.current !== id) return;
    setLoadingPack(null);
    if (ok) setType({ pack: id });
    else setPackError(true);
  }

  const userCount = d.raw.filter(Boolean).length;
  // Until the person adds a photo, real sample photos show (a sample is never saved). Each slot loads only the size it needs:
  // a dry run of the template tells which spots are big enough for the full picture, within a byte budget.
  const sampling = userCount === 0;
  const samples = useMemo(() => draftSamples(d), [d.tpl, d.seq]); // eslint-disable-line react-hooks/exhaustive-deps
  const tiers = useMemo(() => (sampling ? sampleTiers(d) : samples.map((): Tier => 'thumb')), [sampling, d.tpl, d.grid?.layout, d.seq]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (sampling) tiers.forEach((t, i) => void loadSample(samples[i], t));
  }, [sampling, tiers, samples]);
  // Full-size sample canvases go when the editor closes: Home only ever holds thumbnails.
  // Released a moment later and cancelled if the editor mounts again at once (React's development double-mount would otherwise
  // blank canvases the first render still holds).
  useEffect(() => {
    clearTimeout(releaseTimer);
    return () => {
      releaseTimer = window.setTimeout(() => releaseSamples('full'), 300);
    };
  }, []);
  // A photo that finished loading changes a canvas in place; copies made from it (filters) look again.
  const sampleVer = useSyncExternalStore(onSamples, sampleVersion);
  const seen = sampling ? sampleVer : 0;

  // Smaller copies for the live preview keep filtering fast on phones.
  const base = useMemo(() => slotImages(d, tiers, samples).map((i) => ({ ...i, ...resize(i.el, i.w, i.h, fx ? 1280 : PREVIEW_SIDE) })), [d.raw, d.tpl, d.seq, tiers, seen]); // eslint-disable-line react-hooks/exhaustive-deps
  const strength = useDeferredValue(d.strength);
  // Only the photos the layout uses are filtered; the others wait until a layout needs them.
  const { photos: filtered, look } = useFiltered(base, d.filter, strength, shown);
  // The filter chips are made only when the Filter tab is first opened, so opening a template does not pay for them.
  const filterSeenRef = useRef(false);
  /** The person's own words, kept while they try an example-copy set (see the Text tab's "Example words"). */
  const mineRef = useRef<Record<string, string> | null>(null);
  if (tab === 'filter' || (fx && warm)) filterSeenRef.current = true;
  const filterSeen = filterSeenRef.current;
  const firstThumb = useMemo(() => (filterSeen ? thumb(base[Math.max(0, d.raw.findIndex(Boolean))], 256) : null), [base, filterSeen]); // eslint-disable-line react-hooks/exhaustive-deps
  const filterThumbs = useMemo(() => (firstThumb ? FILTERS.map((f) => ({ ...f, img: applyFilter(firstThumb, f.id, 80) })) : []), [firstThumb]);
  // A new object only when the look changes: that is what triggers the crossfade.
  // A puzzle changes shape with its rows, so it crossfades instead of gliding.
  const shapeKey = puzzle ? d.grid?.layout : 0;
  const fadeKey = useMemo(() => ({}), [look, d.accent, holding, base, shapeKey]);

  // Once the person has added a photo, empty spots show as grey "+" boxes (in the preview only).
  // Until then the sample photos show, so the template looks good from the start.
  const previewPhotos = useMemo(() => {
    const src = holding ? base : filtered;
    // The person's crop pick rides on a light copy, so changing it never redoes the filter or fades the preview.
    const pick = (im: Img, i: number) => (d.crop?.[i] && d.crop[i] !== 'auto' ? { ...im, bias: d.crop[i] } : im);
    return userCount > 0 ? src.map((im, i) => (d.raw[i] ? pick(im, i) : placeholderImg(i))) : src;
  }, [holding, base, filtered, userCount, d.raw, d.crop]);
  // Which photos may look soft where they sit, found by a quick dry run of the template (not the live canvas).
  // Sharpness arrives a moment after the photo (it is measured in a worker), so look again when it does.
  const [measured, bumpMeasured] = useReducer((n: number) => n + 1, 0);
  useEffect(() => onMeasured(bumpMeasured), []);
  const probed = useMemo(
    () => probeSlots({ template: d.tpl, photos: base, text: d.text, accent: d.accent, watermark: false, grid: d.grid, type: d.type, seq: d.seq }),
    [base, d.tpl, d.grid, d.raw, d.seq], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const verdicts = useMemo(() => verdictsOf(probed, d.raw), [probed, d.raw, measured]);
  // Without a browser face finder, the bigger one is downloaded (about 2 MB) only when a photo would gain from it:
  // a portrait or square photo whose spot crops away a good part of its height. It starts once the browser is idle.
  useEffect(() => {
    d.raw.forEach((r, i) => {
      if (r?.info && i < shown && wouldBenefit(r.info, probed.vcrop[i] ?? 0)) refineFaces(r.info, r);
    });
  }, [probed, d.raw, shown, measured]);
  const story = isStory({ template: d.tpl });
  const safeOn = story && safe !== null;
  // Text that sits under the apps' buttons, found by a dry run at the moment stills are taken.
  const deferredText = useDeferredValue(d.text);
  const lint = useMemo(
    () =>
      safeOn
        ? lintText({ template: d.tpl, photos: base, text: deferredText, accent: d.accent, watermark: false, grid: d.grid, type: d.type, seq: d.seq }, safePreset)
        : [],
    [safeOn, safePreset, d.tpl, base, deferredText, d.accent, d.grid, d.type, d.seq],
  );
  const softSlots = verdicts.flatMap((v, i) => (v.soft && i < shown ? [i] : []));
  const filledShown = d.raw.slice(0, shown).filter(Boolean).length;
  // Photos in slots the layout does not show are kept, in case the user switches back.
  const cap = d.grid?.auto ? d.tpl.slots : shown;
  // A post of many slides holds many photos at once: each is kept a little smaller. `n` is the number of photo spots the post will have.
  const sideFor = (n: number) => (d.seq ? (n >= 12 ? 1280 : n >= 6 ? 1536 : PREVIEW_SIDE) : d.tpl.slots >= 6 ? 1536 : PREVIEW_SIDE);
  const pickSide = sideFor(d.raw.length);

  // ── Variable-slide carousels: add / remove a slide, and the one-step undo.
  const seqOn = !!d.tpl.seq && !!d.seq;
  const spec = d.tpl.seq;
  const placed = useMemo(() => (seqOn ? slideList(d.tpl, d.seq!) : []), [seqOn, d.tpl, d.seq]);
  const cur = placed[slide];
  const onBody = cur?.kind === 'body';
  // Photo spots in the order the person reads the post (cover, pages, end): the Photos tab and a multi-pick follow it.
  const order = useMemo(() => (seqOn ? slotMap(d.tpl, d.seq!).reading : Array.from({ length: shown }, (_, i) => i)), [seqOn, d.tpl, d.seq, shown]);
  /** Which word set new slides take: Hinglish while the post is on it, Hindi when the cover is in Devanagari, else English. */
  const wordSet = (x: Draft) => setOf(x, copySetOf(x.tpl, x.text, layoutOf(x.tpl, x.grid?.layout), x.seq) === 'hinglish');
  // Anything keyed by photo spot (busy shimmers, the soft-photo note) means something else once slides come or go.
  const clearSlotState = () => {
    setBusy([]);
    setNote(null);
  };
  // `run` turns the draft as it is now into the one the undo goes back to (the saved one, or the one without the slides a pick added).
  const [undo, setUndo] = useState<{ run: (x: Draft) => Draft; label: string; slide: number; base?: Draft; sel?: number } | null>(null);
  // The undo offer goes as soon as anything else is edited (putting the old draft back would throw that edit away), and after a few seconds.
  useEffect(() => {
    if (!undo) return;
    if (!undo.base) setUndo((u) => (u && !u.base ? { ...u, base: d } : u));
    else if (!sameEdits(d, undo.base)) setUndo(null);
  }, [d, undo]);
  useEffect(() => {
    if (!undo) return;
    const id = window.setTimeout(() => setUndo(null), 6000);
    return () => clearTimeout(id);
  }, [undo?.run]); // eslint-disable-line react-hooks/exhaustive-deps
  const addOne = () => {
    if (!spec || !canAdd(d)) return;
    haptic();
    clearSlotState();
    setUndo(null);
    const at = spec.head.length + d.seq!.length;
    set((x) => addSlide(x, wordSet(x)));
    setSlide(at);
  };
  const removeOne = () => {
    if (!spec || !cur || !onBody || !canRemove(d)) return;
    haptic();
    clearSlotState();
    const id = cur.id!;
    const bodiesLeft = d.seq!.length - 1;
    set((x) => removeSlide(x, id));
    // Stay on the page that took its place; after the last page, go to the one before.
    setSlide(slide < spec.head.length + bodiesLeft ? slide : slide - 1);
    {
      const prev = d;
      setUndo({ run: () => prev, label: s.slideRemoved(slide + 1), slide });
    }
  };
  const undoNow = () => {
    if (!undo) return;
    haptic();
    clearSlotState();
    const { run, slide: at, sel: sl } = undo;
    set(run);
    setSlide(at);
    if (sl !== undefined) setSel(sl);
    setUndo(null);
  };
  const putSpare = (k: number) => {
    const r = placeSpare(d, k, wordSet(d));
    if (!r) return toast(s.spareNoRoom);
    haptic();
    clearSlotState();
    set(() => r);
    const changed = r.raw.findIndex((x, i) => x !== d.raw[i]);
    const at = slideList(r.tpl, r.seq!).findIndex((p) => p.slots.includes(changed));
    if (at >= 0) setSlide(at);
  };
  const dropSpare = (k: number) => {
    haptic();
    set((x) => ({ ...x, spare: (x.spare ?? []).filter((_, i) => i !== k) }));
  };

  /** Which slide a photo spot belongs to (the cover and end by name, a page by id): a late photo only goes in if its spot still does. */
  const ownerOf = (x: Draft, slot: number) => (x.seq ? (slideList(x.tpl, x.seq).find((p) => p.slots.includes(slot)) as { id?: string; kind: string } | undefined) : undefined);
  const ownerKey = (x: Draft, slot: number) => {
    const o = ownerOf(x, slot);
    return o ? (o.id ?? o.kind) : '';
  };

  async function addMany(files: File[]) {
    if (!files.length) return;
    // A variable-slide post grows to hold the photos (up to its most slides): "Added 2 slides for your photos · Undo".
    let at = d;
    let added: string[] = [];
    if (seqOn) {
      const g = growFor(d, Math.min(files.length, maxSlots(d)), wordSet(d));
      at = g.d;
      added = g.ids;
      // From the latest draft, not the one this render saw.
      if (added.length) set((x) => growFor(x, Math.min(files.length, maxSlots(x)), wordSet(x)).d);
    }
    // Photos beyond the spots the post can offer are kept as "Not in your post", never laid over a photo already placed.
    const list = files.slice(0, seqOn ? maxSlots(at) : cap);
    const reading = seqOn ? slotMap(at.tpl, at.seq!).reading : d.raw.map((_, i) => i).filter((i) => i < cap);
    // A post whose pages hold no photo (Tips: one avatar) has a fixed set of spots: a new pick replaces them in order, and the photo it
    // replaces is kept as spare. Otherwise a variable-slide pick fills empty spots only, and the rest waits as spare.
    const fixedSpots = !!d.tpl.seq && d.tpl.seq.body.every((b) => !b.slots);
    const fill = (rd: number[], raw: (Img | null)[]) => {
      const empty = rd.filter((i) => !raw[i]);
      return seqOn && !fixedSpots ? empty.slice(0, list.length) : [...empty, ...rd.filter((i) => !empty.includes(i))].slice(0, list.length);
    };
    setBusy(fill(reading, at.raw));
    setLoadError(false);
    try {
      // A photo that fails to open is skipped; the rest still go in. A few at a time, so the full-size decodes do not pile up.
      const imgs = await loadFiles(list, sideFor(at.raw.length));
      if (imgs.some((i) => !i)) setLoadError(true);
      set((x) => {
        const raw = [...x.raw];
        const crop = [...(x.crop ?? [])];
        // Slides may have come or gone while the photos were opening: work the spots out again from the draft as it is now.
        const targets = fill(x.seq ? slotMap(x.tpl, x.seq).reading : reading, x.raw);
        const rest: Spare[] = [];
        imgs.forEach((img, k) => {
          if (!img) return;
          const slot = targets[k];
          if (slot !== undefined && slot < raw.length) {
            if (seqOn && raw[slot]) rest.push({ img: raw[slot]!, crop: crop[slot] ?? 'auto' });
            raw[slot] = img;
            crop[slot] = 'auto';
          } else if (seqOn) rest.push({ img, crop: 'auto' });
        });
        return applyAuto({ ...x, raw, crop, ...(rest.length ? { spare: [...(x.spare ?? []), ...rest] } : {}) });
      });
      if (added.length) {
        const ids = added;
        // Undo takes the added slides back out (their photos wait in "Not in your post"); photos in spots that were already empty stay.
        setUndo({ run: (x) => ids.reduce((y, id) => removeSlide(y, id), x), label: s.slidesAdded(ids.length), slide });
      }
    } finally {
      setBusy([]);
    }
  }

  async function replaceOne(files: File[]) {
    const f = files[0];
    if (!f) return;
    const i = slotRef.current;
    const owner = ownerKey(d, i);
    setBusy([i]);
    setLoadError(false);
    try {
      const img = await loadFile(f, pickSide).catch(() => null);
      if (!img) {
        setLoadError(true);
        return;
      }
      set((x) => {
        // The spot may belong to another slide by now (one was added or removed while the photo opened): then the photo is set aside instead.
        if (i >= x.raw.length || ownerKey(x, i) !== owner) return x.seq ? { ...x, spare: [...(x.spare ?? []), { img, crop: 'auto' as const }] } : x;
        const raw = [...x.raw];
        const crop = [...(x.crop ?? [])];
        raw[i] = img;
        crop[i] = 'auto';
        return applyAuto({ ...x, raw, crop });
      });
    } finally {
      setBusy([]);
    }
  }

  function swap(i: number, j: number) {
    haptic();
    set((x) => {
      // Only what the person added moves. (Swapping the sample pictures used to turn them into "photos":
      // the counter jumped to "2 of 4" and the layout changed by itself.)
      const raw = [...x.raw];
      const crop = [...(x.crop ?? [])];
      [raw[i], raw[j]] = [raw[j], raw[i]];
      [crop[i], crop[j]] = [crop[j] ?? 'auto', crop[i] ?? 'auto'];
      return applyAuto({ ...x, raw, crop });
    });
  }

  /** A: take a photo out of its spot (the sample shows again); the one-step undo brings it back. */
  function removePhoto(i: number) {
    haptic();
    const prev = d;
    setSel(null);
    set((x) => {
      const raw = [...x.raw];
      const crop = [...(x.crop ?? [])];
      raw[i] = null;
      crop[i] = 'auto';
      return applyAuto({ ...x, raw, crop });
    });
    setUndo({ run: () => prev, label: t2.removed, slide, sel: i });
  }

  function pickFilter(id: FilterId) {
    haptic();
    if (id === d.filter && id !== 'original') {
      setStrengthOpen(true);
      return;
    }
    setStrengthOpen(false);
    set((x) => ({ ...x, filter: id, strength: 70 }));
  }

  const go = (n: number) => {
    const next = Math.max(0, Math.min(pages - 1, n));
    if (next !== slide) haptic();
    setSlide(next);
  };
  // A layout with fewer slides can leave the person past the end.
  useEffect(() => {
    if (slide > pages - 1) setSlide(Math.max(0, pages - 1));
  }, [pages, slide]);

  // Tapping a spot on the preview opens the photo picker for that slot.
  const openSlot = (slot: number) => {
    if (slot < 0 || slot >= shown) return;
    haptic();
    slotRef.current = slot;
    oneRef.current?.click();
  };

  // The cover or the end slide says a number that the post no longer has ("Your cover says 3; you have 4 tips").
  // The words' shape only changes with the template, the slides or the text, not with every keystroke elsewhere.
  const fields = useMemo(() => fieldsOf(d), [d.tpl, d.seq]); // eslint-disable-line react-hooks/exhaustive-deps
  const copySet = useMemo(() => copySetOf(d.tpl, d.text, layout, d.seq), [d.tpl, d.text, layout, d.seq]);
  const warns = useMemo(() => (seqOn ? countWarnings(d.tpl, d.seq!, d.text) : []), [seqOn, d.tpl, d.seq, d.text]);
  const countWarnText = (w: CountWarn) => {
    const end = placed[slideOfKey(d.tpl, d.seq!, w.key)]?.kind === 'tail';
    const one = w.have === 1;
    const noun = w.noun === 'photos' ? (one ? s.photoWord : s.photosWord) : d.tpl.seq!.unit[lang === 'hi' ? 'hi' : 'en'][one ? 0 : 1].toLowerCase();
    return s.countWarn(end, w.said, w.have, noun);
  };
  // The Text tab opens at the words of the slide the person is on.
  useEffect(() => {
    if (!seqOn || tab !== 'text') return;
    const el = document.querySelector<HTMLElement>(`.fields [data-slide="${slide}"]`);
    el?.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' });
  }, [seqOn, tab, slide]);

  const name = lang === 'hi' ? d.tpl.nameHi : d.tpl.name;
  const tabLabel = (k: Tab) =>
    k === 'photos' ? s.tabPhotos : k === 'layout' ? s.tabLayout : k === 'filter' ? s.tabFilter : k === 'text' ? s.tabText : s.tabColour;
  const setGrid = (patch: Partial<GridStyle & { auto: boolean }>) => set((x) => (x.grid ? { ...x, grid: { ...x.grid, ...patch } } : x));
  /** A look chip: the layout, and (looks with their own colour or words) the new look's defaults where the person has not changed the old look's. */
  const chooseLayout = (l: Layout) =>
    set((x) => {
      if (!x.grid) return x;
      const was = layoutOf(x.tpl, x.grid.layout);
      let next: Draft = { ...x, grid: { ...x.grid, layout: l.id, auto: false } };
      if (l.text || l.hinglish) next = { ...next, text: swapLookText(x.tpl, x.text, was, l) };
      if (l.accent && x.accent === (was?.accent ?? x.tpl.accents[0])) next = { ...next, accent: l.accent };
      return next;
    });
  const tweak = (patch: Partial<GridStyle>) => {
    haptic();
    setGrid(patch);
  };
  const suggested = userCount > 0 && d.tpl.layouts && !d.tpl.noAuto ? suggestLayout(d.tpl, d.raw.filter((r): r is Img => !!r)) : '';
  // Width / height of what the preview shows, so it can size itself.
  const frameAr = profile ? PROFILE_SIZE.w / PROFILE_SIZE.h : designSize(d.tpl, layout).w / designSize(d.tpl, layout).h;
  const filterName = (id: FilterId) => {
    const f = FILTERS.find((x) => x.id === id);
    return (lang === 'hi' ? f?.nameHi : f?.name) ?? '';
  };

  // ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  // v2 DESIGN PROTOTYPE (throwaway, branch design/editor-v2 only). `?dir=a|b|c` picks a direction; `?dir=0` is today's editor.
  // The shell never scrolls: header, a preview that scales to the room left, and a dock at the thumb. Same controls as today.
  const t2 = V2S[lang === 'hi' ? 'hi' : 'en'];
  const [tool, setToolState] = useState<Tool>('photos');
  const [open, setOpen] = useState(true);
  const [detent, setDetent] = useState<'half' | 'full'>('half');
  const [sub, setSub] = useState<Sub>(d.tpl.layouts ? 'layout' : 'filter');
  const [sel, setSel] = useState<number | null>(null);
  const [wordKey, setWordKey] = useState<string | null>(null);
  const [replay, setReplay] = useState({ k: 0, from: 0 });
  const [desktop, setDesktop] = useState(() => window.matchMedia?.('(min-width: 900px)').matches ?? false);
  const [vv, setVv] = useState({ h: window.innerHeight, top: 0 });
  const [kb0, setKb] = useState(false);
  const [fakeKb, setFakeKb] = useState(false);
  const kb = mock.on ? fakeKb : kb0;
  const [coach, setCoach] = useState(true);
  /** A: the "How to use" card lives in the sheet (the preview stays in view); "?" in the header opens it. */
  const [howOpen, setHowOpen] = useState(false);
  const [cropOpen, setCropOpen] = useState(false);
  /** A, full detent on a story: the Preview-as row steps aside (↻ moves to the header) so the card keeps its floor with a taller sheet. */
  const rowHidden = isA && !desktop && open && detent === 'full' && !carousel;
  /** Under 380 px wide: ↔ moves into the sheet header, the card gets a lower floor. */
  const [narrow, setNarrow] = useState(() => window.innerWidth < 380);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 379px)');
    const on = () => setNarrow(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  /** A: the grabber bounces the first two times the sheet opens, so the detents get found. */
  const [grabPulse] = useState(() => {
    if (!isA) return false;
    if (mock.on) return true;
    try {
      const n = Number(localStorage.getItem('postique.grab') || 0);
      localStorage.setItem('postique.grab', String(n + 1));
      return n < 2;
    } catch {
      return true;
    }
  });
  const [nudge, setNudge] = useState<{ text: string; to: Tool | 'save' } | null>(null);
  const [ticked, setTicked] = useState<Record<Step, boolean>>({ photos: false, words: false, look: false });
  const [pulse, setPulse] = useState(0);
  const [hint, setHint] = useState<string | null>(null);
  const [seeAll, setSeeAll] = useState(false);
  const [activeBox, setActiveBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [introBoxes, setIntroBoxes] = useState<{ x: number; y: number; w: number; h: number }[]>([]);
  const [introPhotos, setIntroPhotos] = useState<CSSProperties[]>([]);
  // The coach mark shows at most twice per phone (always in the mockup).
  const [coachOk] = useState(() => {
    if (!fx || mock.on) return true;
    try {
      const n = Number(localStorage.getItem('postique.coach') || 0);
      localStorage.setItem('postique.coach', String(n + 1));
      return n < 2;
    } catch {
      return true;
    }
  });
  const rt = useRef(0);
  const hintTimer = useRef(0);
  const flash = (text: string) => {
    setHint(text);
    clearTimeout(hintTimer.current);
    hintTimer.current = window.setTimeout(() => setHint(null), 3200);
  };
  useEffect(() => () => (clearTimeout(rt.current), clearTimeout(hintTimer.current)), []);
  /** One replay, 400 ms after the last change (C); a newer change cancels the one waiting. Reduced motion shows the settled frame instead. */
  const queueReplay = (from: number, before?: () => void) => {
    clearTimeout(rt.current);
    rt.current = window.setTimeout(
      () => {
        before?.();
        replayAt(reducedMotion() ? d.tpl.duration : from);
      },
      fx ? 400 : from > 0.5 ? 500 : 320,
    );
  };
  const lastEdit = useRef<string | null>(null);
  const focusAfter = useRef<string | null>(null);
  const replayAt = (from: number) => setReplay((r) => ({ k: r.k + 1, from }));
  const editText = (key: string, value: string) => {
    lastEdit.current = key;
    set((x) => ({ ...x, text: { ...x.text, [key]: value } }));
  };
  useEffect(() => {
    if (!v2) return;
    const mq = window.matchMedia('(min-width: 900px)');
    const on = () => setDesktop(mq.matches);
    mq.addEventListener('change', on);
    const vp = window.visualViewport;
    let base = window.innerHeight;
    const measure = () => {
      const h = vp?.height ?? window.innerHeight;
      if (h > base) base = h;
      const ae = document.activeElement;
      const typing = !!ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA');
      setVv({ h, top: vp?.offsetTop ?? 0 });
      setKb(typing && h < base - 140);
    };
    measure();
    vp?.addEventListener('resize', measure);
    vp?.addEventListener('scroll', measure);
    window.addEventListener('resize', measure);
    document.addEventListener('focusin', measure);
    document.addEventListener('focusout', measure);
    return () => {
      mq.removeEventListener('change', on);
      vp?.removeEventListener('resize', measure);
      vp?.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
      document.removeEventListener('focusin', measure);
      document.removeEventListener('focusout', measure);
    };
  }, [v2]);
  // Mock mode: the picker hands out sample photos, and a drawn keyboard rises while a box is focused.
  const live = useRef({ addMany, replaceOne, shown });
  live.current = { addMany, replaceOne, shown };
  useEffect(() => {
    if (!mock.on) return;
    const m = multiRef.current;
    const o = oneRef.current;
    if (m) m.click = () => void mockFiles(Math.min(8, Math.max(2, live.current.shown))).then((f) => live.current.addMany(f));
    if (o) o.click = () => void mockFiles(1).then((f) => live.current.replaceOne(f));
    const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA') && !!t.closest('.v2');
    const on = (e: FocusEvent) => {
      if (!typing(e.target)) return;
      setFakeKb(true);
      // The first key replaces the words, as a tap on a box with a select-all would.
      const el = e.target as HTMLInputElement;
      window.setTimeout(() => el.select?.(), 30);
    };
    const off = () =>
      window.setTimeout(() => {
        const ae = document.activeElement;
        if (!(ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA'))) setFakeKb(false);
      }, 80);
    document.addEventListener('focusin', on);
    document.addEventListener('focusout', off);
    return () => {
      document.removeEventListener('focusin', on);
      document.removeEventListener('focusout', off);
    };
  }, []);
  // The words that change play again, from the moment they show: a carousel jumps to that slide first.
  const skipText = useRef(true);
  useEffect(() => {
    if (skipText.current) {
      skipText.current = false;
      return;
    }
    queueReplay(0.8, () => {
      const k = lastEdit.current;
      if (k && seqOn) {
        const at = slideOfKey(d.tpl, d.seq!, k);
        if (at >= 0) setSlide(at);
      }
    });
  }, [d.text]); // eslint-disable-line react-hooks/exhaustive-deps
  // A photo, filter, colour, type or layout change: a quick replay.
  const skipLook = useRef(true);
  useEffect(() => {
    if (skipLook.current) {
      skipLook.current = false;
      return;
    }
    queueReplay(0.3);
  }, [d.raw, d.filter, d.strength, d.accent, d.type, d.grid]); // eslint-disable-line react-hooks/exhaustive-deps
  // Progress: photos → words → look. Nothing is locked: it only counts.
  const init = useRef({ filter: d.filter, accent: d.accent, type: JSON.stringify(d.type), grid: JSON.stringify(d.grid) });
  // C: a step ticks when it was opened and seen for 1.5 s, or any option in it was tapped (the current one too). Photos: adding photos or "keep samples".
  const stepDone: Record<Step, boolean> = fx
    ? { photos: userCount > 0 || ticked.photos, words: ticked.words, look: ticked.look }
    : {
        photos: userCount > 0,
        words: copySet === 'custom',
        look: d.filter !== init.current.filter || d.accent !== init.current.accent || JSON.stringify(d.type) !== init.current.type || (!!d.grid && !d.grid.auto && init.current.grid !== JSON.stringify(d.grid)),
      };
  const doneN = (stepDone.photos ? 1 : 0) + (stepDone.words ? 1 : 0) + (stepDone.look ? 1 : 0);
  const nudged = useRef(new Set<Step>());
  useEffect(() => {
    if (!v2 || fx) return;
    const order: Step[] = ['photos', 'words', 'look'];
    const st = order.find((x) => stepDone[x] && !nudged.current.has(x));
    if (!st) return;
    let id = 0;
    const check = () => {
      const ae = document.activeElement;
      // Never while the person is still typing.
      if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA')) {
        id = window.setTimeout(check, 1000);
        return;
      }
      nudged.current.add(st);
      haptic();
      const to = order.find((x) => !stepDone[x]);
      setNudge(to ? { text: t2.nudge[to], to } : { text: t2.nudge.save, to: 'save' });
      id = window.setTimeout(() => setNudge(null), 6000);
    };
    id = window.setTimeout(check, 1400);
    return () => clearTimeout(id);
  }, [stepDone.photos, stepDone.words, stepDone.look]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!fx || !open || (tool !== 'words' && tool !== 'look')) return;
    const t = tool as Step;
    const id = window.setTimeout(() => setTicked((x) => (x[t] ? x : { ...x, [t]: true })), 1500);
    return () => clearTimeout(id);
  }, [fx, open, tool]);
  const optionTap = (e: React.PointerEvent) => {
    if (!fx || (tool !== 'words' && tool !== 'look')) return;
    if ((e.target as HTMLElement).closest('button, input, textarea, .seg, .filter, .layout, .swatch, .tchip')) setTicked((x) => (x[tool as Step] ? x : { ...x, [tool as Step]: true }));
  };
  // The next button pulses once when a step is done (instead of a floating pill).
  const doneKey = `${stepDone.photos}${stepDone.words}${stepDone.look}`;
  const firstPulse = useRef(true);
  useEffect(() => {
    if (!isC) return;
    if (firstPulse.current) {
      firstPulse.current = false;
      return;
    }
    setPulse((n) => n + 1);
  }, [doneKey]); // eslint-disable-line react-hooks/exhaustive-deps
  // The filter thumbnails are made while the phone is idle after the photos arrive, so Look opens with them ready.
  useEffect(() => {
    if (!fx || userCount === 0) return;
    const w = window as unknown as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (n: number) => void };
    const id = w.requestIdleCallback ? w.requestIdleCallback(() => setWarm(true), { timeout: 1500 }) : window.setTimeout(() => setWarm(true), 600);
    return () => (w.cancelIdleCallback ? w.cancelIdleCallback(id) : clearTimeout(id));
  }, [fx, userCount > 0]); // eslint-disable-line react-hooks/exhaustive-deps
  const toolTab = (t: Tool, sb: Sub): Tab => (t === 'photos' ? 'photos' : t === 'words' || t === 'type' ? 'text' : t === 'colour' ? 'colour' : dir === 'c' && !desktop ? (sb === 'layout' ? 'layout' : sb === 'filter' ? 'filter' : sb === 'colour' ? 'colour' : 'text') : 'filter');
  const pickTool = (t: Tool, again = true) => {
    haptic();
    setCoach(false);
    setNudge(null);
    if (t === tool && open && again && !desktop && !howOpen) {
      setOpen(false);
      setDetent('half');
      return;
    }
    setHowOpen(false);
    if (t !== tool) setDetent('half');
    setToolState(t);
    setOpen(true);
    setStrengthOpen(false);
    setTab(toolTab(t, sub));
  };
  const pickSub = (sb: Sub) => {
    haptic();
    setSub(sb);
    setStrengthOpen(false);
    setTab(sb === 'layout' ? 'layout' : sb === 'filter' ? 'filter' : sb === 'colour' ? 'colour' : 'text');
  };
  useBack(v2 && open && !desktop, () => (setOpen(false), setDetent('half'), setHowOpen(false)));
  useBack(isA && open && !desktop && detent === 'full', () => setDetent('half'));
  useBack(isA && howOpen, () => setHowOpen(false));
  const toolList: Tool[] = dir === 'c' ? ['photos', 'words', 'look'] : ['photos', 'words', 'look', 'colour', 'type'];
  const wordKeys = useMemo(() => fieldsOf(d).map((f) => f.key), [d.tpl, d.seq]); // eslint-disable-line react-hooks/exhaustive-deps
  const wordKeyOk = wordKey && wordKeys.includes(wordKey) ? wordKey : (wordKeys[0] ?? null);
  const focusWord = (k: string) => {
    setWordKey(k);
    if (seqOn) {
      const at = slideOfKey(d.tpl, d.seq!, k);
      if (at >= 0 && at !== slide) setSlide(at);
    }
  };
  const moveWord = (delta: number) => {
    haptic();
    const i = wordKeys.indexOf(wordKeyOk ?? '');
    const nk = wordKeys[(i + delta + wordKeys.length) % wordKeys.length];
    focusAfter.current = nk;
    focusWord(nk);
  };
  useEffect(() => {
    const k = focusAfter.current;
    if (!k) return;
    focusAfter.current = null;
    document.querySelector<HTMLElement>(`.v2 [data-key="${k}"]`)?.focus();
  });
  // Swiping to another slide while on Words moves the box to that slide's words.
  useEffect(() => {
    if (!v2 || !seqOn || tool !== 'words') return;
    const f = fieldsOf(d).find((x) => slideOfKey(d.tpl, d.seq!, x.key) === slide);
    if (f && f.key !== wordKey) setWordKey(f.key);
  }, [slide]); // eslint-disable-line react-hooks/exhaustive-deps
  // A tap on the picture: on a word it opens Words at that box; on a photo, Photos with that photo picked (an empty spot goes straight to the picker).
  const tapWords = (ux: number, uy: number) => {
    if (!v2) return false;
    const norm = (x: string) => x.replace(/[“”"✦…\s]+/g, ' ').trim().toLowerCase();
    const boxes = textBoxes({ template: d.tpl, photos: base, text: d.text, accent: d.accent, watermark: false, grid: d.grid, type: d.type, seq: d.seq });
    const pad = 6;
    const b = boxes.find((t) => t.user && ux >= t.x - pad && ux <= t.x + t.w + pad && uy >= t.y - pad && uy <= t.y + t.h + pad);
    if (!b) return false;
    const n = norm(b.text);
    const flist = fieldsOf(d);
    const f = flist.find((x) => norm(d.text[x.key] ?? '') === n) ?? flist.find((x) => n.length > 1 && norm(d.text[x.key] ?? '').includes(n));
    if (!f) return false;
    haptic();
    pickTool('words', false);
    focusAfter.current = f.key;
    focusWord(f.key);
    return true;
  };
  const tapSlot = (slot: number, empty: boolean) => {
    if (slot < 0 || slot >= shown) return;
    setCoach(false);
    if (empty || !d.raw[slot]) return openSlot(slot);
    setSel(slot);
    pickTool('photos', false);
  };
  // C: the box of the words being edited, outlined on the card in every state and zoomed to while the keyboard is up.
  const normTxt = (x: string) => x.replace(/[“”"✦…\s]+/g, ' ').trim().toLowerCase();
  useEffect(() => {
    if (!fx || !open || tool !== 'words') {
      setActiveBox(null);
      return;
    }
    const id = window.setTimeout(() => {
      const f = fieldsOf(d).find((x) => x.key === wordKeyOk);
      const val = normTxt(d.text[f?.key ?? ''] ?? '');
      if (!f || !val) return setActiveBox(null);
      const boxes = textBoxes({ template: d.tpl, photos: base, text: d.text, accent: d.accent, watermark: false, grid: d.grid, type: d.type, seq: d.seq }).filter((t) => t.user);
      const b = boxes.find((t) => normTxt(t.text) === val) ?? boxes.find((t) => normTxt(t.text).length > 1 && val.includes(normTxt(t.text))) ?? boxes.find((t) => normTxt(t.text).includes(val));
      setActiveBox(b ? { x: b.x, y: b.y, w: b.w, h: b.h } : null);
    }, 280);
    return () => clearTimeout(id);
  }, [fx, open, tool, wordKeyOk, d.text, slide, kb]); // eslint-disable-line react-hooks/exhaustive-deps
  // First open: a dashed pulse around the words that can be tapped.
  useEffect(() => {
    if (!fx || !coachOk) return;
    const id = window.setTimeout(() => {
      // Photos first: the words hit-test below runs a dry render that rewrites the photo spots.
      const cv = document.querySelector<HTMLCanvasElement>('.v2 .preview-canvas');
      if (cv && cv.width) setIntroPhotos(slotBoxes().slice(0, 3).map((b) => ({ left: (b.x0 / cv.width) * 100 + '%', top: (b.y0 / cv.height) * 100 + '%', width: ((b.x1 - b.x0) / cv.width) * 100 + '%', height: ((b.y1 - b.y0) / cv.height) * 100 + '%' })));
      const boxes = textBoxes({ template: d.tpl, photos: base, text: d.text, accent: d.accent, watermark: false, grid: d.grid, type: d.type, seq: d.seq }).filter((t) => t.user);
      setIntroBoxes(boxes.slice(0, 3).map((b) => ({ x: b.x, y: b.y, w: b.w, h: b.h })));
      window.setTimeout(() => (setIntroBoxes([]), setIntroPhotos([])), 3600);
    }, 1800);
    return () => clearTimeout(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // The picture's box: the room the stage has, and the widest preview that fits it.
  const stageRef = useRef<HTMLDivElement>(null);
  const outerRef = useRef<HTMLDivElement>(null);
  const pagerRef = useRef<HTMLDivElement>(null);
  const prevRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = stageRef.current;
    const outer = outerRef.current;
    if (!v2 || !el) return;
    const m = () => {
      if (fx && outer) setBox({ w: outer.clientWidth, h: outer.clientHeight - (pagerRef.current?.offsetHeight ?? 0) - 18 });
      else setBox({ w: el.clientWidth, h: el.clientHeight - 18 });
    };
    m();
    const ro = new ResizeObserver(m);
    ro.observe(fx && outer ? outer : el);
    if (pagerRef.current) ro.observe(pagerRef.current);
    return () => ro.disconnect();
  }, [v2, fx, carousel, kb, rowHidden]);
  // View geometry in design units: a story/puzzle shows the whole frame; a carousel shows one slide with a peek of its neighbours.
  const fz = designSize(d.tpl, layout);
  const vw = carousel ? STRIP_VIEW.w : fz.w;
  const vh = carousel ? STRIP_VIEW.h : fz.h;
  const vx = carousel ? slide * SLIDE_W + SLIDE_W / 2 - vw / 2 : 0;
  const vy = carousel ? SLIDE_H / 2 - vh / 2 : 0;
  // C: the empty bands above and below one slide are cut off, so the slide sits at the top of the stage.
  const cropU = fx && carousel && !whole ? 27 : 0;
  const fitAr = carousel ? vw / (vh - 2 * cropU) : frameAr;
  const pw = box.w ? Math.max(72, Math.min(box.w - (carousel ? 0 : 24), box.h * fitAr)) : 0;
  // C, keyboard up: the card zooms to the words being edited (full width, 1.25 to 2.4 times), the rest dimmed.
  const zoomOn = fx && kb && !!activeBox && !whole && !profile && pw > 0;
  let pwShown = pw;
  let zoomL = 0;
  let zoomT = 0;
  if (zoomOn && activeBox) {
    const k1 = pw / vw;
    const z = Math.max(1.25, Math.min(2.4, (box.w - 32) / Math.max(1, activeBox.w * k1)));
    pwShown = pw * z;
    const k2 = k1 * z;
    const cx = (activeBox.x + activeBox.w / 2 - vx) * k2;
    const cy = (activeBox.y + activeBox.h / 2 - vy - cropU) * k2;
    const ph2 = (vh - 2 * cropU) * k2;
    const fitX = (a: number, size: number, avail: number) => (size <= avail ? (avail - size) / 2 : Math.max(avail - size, Math.min(0, avail / 2 - a)));
    zoomL = fitX(cx, pwShown, box.w);
    zoomT = fitX(cy, ph2, box.h) + 10;
  }
  const kPx = pwShown / vw;
  // C carousel: the stage hugs the slide, so the slide chips sit right under it instead of at the bottom of the screen.
  const fitH = fx && carousel && !whole && !kb && pw > 0 ? (vh - 2 * cropU) * kPx + 10 : 0;
  // A: a detent change keeps the canvas at the size it has and glides the card with a CSS scale; the canvas is re-made at the new size
  // in idle time once the glide has settled (re-making it mid-change was a 100 to 130 ms frame on a slow phone).
  const [pwView, setPwView] = useState(0);
  const canGlide = isA && !zoomOn && !kb;
  useLayoutEffect(() => {
    if ((!canGlide || pwView === 0 || reducedMotion()) && pwView !== pwShown) setPwView(pwShown);
  }, [pwShown, canGlide, pwView]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!canGlide || pwView === 0 || Math.abs(pwShown - pwView) < 1) return;
    const w = window as unknown as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number };
    let id2 = 0;
    const id = window.setTimeout(() => {
      if (w.requestIdleCallback) id2 = w.requestIdleCallback(() => setPwView(pwShown), { timeout: 700 });
      else setPwView(pwShown);
    }, 380);
    return () => (clearTimeout(id), void id2);
  }, [pwShown, pwView, canGlide]);
  const pwRender = isA && canGlide && pwView > 0 && !reducedMotion() ? pwView : pwShown;
  const kRender = pwRender / vw;
  const glideRef = useRef({ pwShown, pwRender });
  glideRef.current = { pwShown, pwRender };
  const applyScale = () => {
    const el = prevRef.current;
    if (!isA || !el) return;
    const { pwShown: a, pwRender: b } = glideRef.current;
    const k = b > 0 ? a / b : 1;
    if (Math.abs(k - 1) < 0.002) {
      el.style.transition = 'none';
      el.style.transform = '';
    } else {
      el.style.transformOrigin = 'top center';
      el.style.transition = reducedMotion() ? 'none' : 'transform 340ms cubic-bezier(.22,1,.36,1)';
      el.style.transform = `scale(${k})`;
    }
  };
  useLayoutEffect(applyScale, [pwShown, pwRender, isA]); // eslint-disable-line react-hooks/exhaustive-deps
  // When the room changes (a panel opens, the keyboard rises) the preview glides to its new size instead of jumping.
  const lastRect = useRef<DOMRect | null>(null);
  const wasZoom = useRef(false);
  useLayoutEffect(() => {
    const el = prevRef.current;
    if (!v2 || !el) return;
    const r = el.getBoundingClientRect();
    const o = lastRect.current;
    lastRect.current = r;
    const zoomed = zoomOn;
    const skipA = isA && !zoomed && !wasZoom.current;
    wasZoom.current = zoomed;
    if (skipA || !o || reducedMotion() || !r.width) return;
    const dx = o.left - r.left;
    const dy = o.top - r.top;
    const k = o.width / r.width;
    if (Math.abs(dx) + Math.abs(dy) < 2 && Math.abs(k - 1) < 0.01) return;
    el.animate([{ transformOrigin: '0 0', transform: `translate(${dx}px,${dy}px) scale(${k})` }, { transformOrigin: '0 0', transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.22,1,.36,1)' });
  }, [pwShown, zoomL, zoomT, box.h, frameAr, v2]);
  useEffect(() => {
    if (v2 && coach) {
      const id = window.setTimeout(() => setCoach(false), 7000);
      return () => clearTimeout(id);
    }
  }, [v2, coach]);

  // ── The panels, as pieces: the classic editor and every v2 direction put the same controls in different places.
  const photosBody = (
              <>
                {seqOn && (d.spare?.length ?? 0) > 0 && (
                  <div className="spare">
                    <div className="spare-title">{s.spareTitle(d.spare!.length)}</div>
                    <div className="spare-row">
                      {d.spare!.map((sp, k) => (
                        <div className="spare-item" key={k}>
                          <button className="spare-btn" onClick={() => putSpare(k)} aria-label={s.sparePlace} title={s.sparePlace}>
                            <Thumb img={sp.img} className="slot-img" />
                          </button>
                          <button className="spare-x" onClick={() => dropSpare(k)} aria-label={s.spareDrop} title={s.spareDrop}>
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                    <p className="hint">{emptySpots(d) > 0 || canAdd(d) ? s.spareHint : s.spareNoRoom}</p>
                  </div>
                )}
                <div className="slots">
                  {(() => {
                    const imgs = slotImages(d, tiers, samples);
                    return order.map((i, pos) => {
                      const img = imgs[i];
                      // Only a photo the person picked has faces to look at, so only it gets a crop choice.
                      const real = !!d.raw[i]?.info;
                      const nextSlot = order[(pos + 1) % order.length];
                      return (
                        <div className={'slot' + (real ? ' real' : '')} key={i} style={{ '--i': pos } as CSSProperties}>
                          <div className="slot-thumb">
                            <button
                              className={'slot-btn' + (busy.includes(i) ? ' loading' : '')}
                              onClick={() => {
                                slotRef.current = i;
                                oneRef.current?.click();
                              }}
                            >
                              <Thumb img={img} ver={seen} className="slot-img" />
                              <span className="slot-n">{pos + 1}</span>
                              {!d.raw[i] && <span className="slot-tag">{s.sample}</span>}
                            </button>
                            {verdicts[i]?.soft && (
                              <button className="slot-soft" onClick={() => setNote(i)} aria-label={s.softBadge} title={s.softBadge}>
                                !
                              </button>
                            )}
                          </div>
                          {real && (
                            <Seg<CropBias>
                              className="crop-seg"
                              label={s.cropLabel}
                              value={d.crop?.[i] ?? 'auto'}
                              options={[
                                { id: 'auto', label: s.cropAuto },
                                { id: 'top', label: s.cropTop },
                                { id: 'centre', label: s.cropCentre },
                                { id: 'bottom', label: s.cropBottom },
                              ]}
                              onChange={(v) => {
                                haptic();
                                set((x) => {
                                  const crop = [...(x.crop ?? [])];
                                  crop[i] = v;
                                  return { ...x, crop };
                                });
                              }}
                            />
                          )}
                          {d.raw.length > 1 && (d.raw[i] || d.raw[nextSlot]) && (
                            <button className="swap" onClick={() => swap(i, nextSlot)} aria-label={s.swap} title={s.swap}>
                              ⇄
                            </button>
                          )}
                        </div>
                      );
                    });
                  })()}
                </div>
                <button className="primary wide" onClick={() => multiRef.current?.click()}>
                  {seqOn && maxSlots(d) > 1 ? s.addPhotosUpTo(maxSlots(d)) : s.addPhotos(cap)}
                  {userCount > 0 && (
                    <span className="count">
                      {Math.min(userCount, cap)}/{cap}
                    </span>
                  )}
                </button>
                {loadError && <p className="warn photo-error">{s.photoError}</p>}
                {d.raw.slice(shown).some(Boolean) && <p className="hint">{s.extraKept}</p>}
                <p className="hint">{userCount > 0 ? s.tapToAdd : carousel ? s.replace + ' · ' + s.swipeHint : s.replace}</p>
                {d.raw.some((r) => r?.info) && <p className="hint">{s.cropHint}</p>}
              </>
  );
  const layoutBody = d.grid && d.tpl.layouts ? (
              <>
                <div className="layouts">
                  {d.tpl.layouts.map((l, i) => (
                    <button
                      key={l.id}
                      className={'layout' + (d.grid!.layout === l.id ? ' on' : '')}
                      style={{ '--i': i } as CSSProperties}
                      aria-pressed={d.grid!.layout === l.id}
                      onClick={() => {
                        haptic();
                        chooseLayout(l);
                      }}
                    >
                      <span className="layout-box">
                        <LayoutThumb layout={l} aspect={designSize(d.tpl, l).w / designSize(d.tpl, l).h} />
                        {suggested === l.id && <span className="sug">{s.suggested}</span>}
                      </span>
                      <span className="layout-name">{lang === 'hi' ? l.nameHi : l.name}</span>
                    </button>
                  ))}
                </div>
                {(d.tpl.gridOptions?.spacing ?? true) && (
                  <Seg
                    label={d.tpl.layouts[0].kind === 'scatter' ? s.border : s.spacing}
                    value={d.grid.spacing}
                    options={[
                      { id: 'none', label: s.none },
                      { id: 'thin', label: s.thin },
                      { id: 'thick', label: s.thick },
                    ]}
                    onChange={(v) => tweak({ spacing: v })}
                  />
                )}
                {(d.tpl.gridOptions?.corners ?? true) && (
                  <Seg
                    label={s.corners}
                    value={d.grid.corners}
                    options={[
                      { id: 'sharp', label: s.sharp },
                      { id: 'round', label: s.round },
                    ]}
                    onChange={(v) => tweak({ corners: v })}
                  />
                )}
                {(d.tpl.gridOptions?.bg ?? true) && (
                  <Seg
                    label={s.background}
                    value={d.grid.bg}
                    options={[
                      { id: 'paper', label: s.paper },
                      { id: 'accent', label: s.colourBg },
                      { id: 'blur', label: s.blur },
                    ]}
                    onChange={(v) => tweak({ bg: v })}
                  />
                )}
                <p className="hint">{d.grid.auto && userCount > 0 ? s.layoutAuto : s.layoutHint}</p>
              </>
  ) : null;
  const filterBody = (
              (strengthShown ? (
                <div className="strength">
                  <div className="strength-row">
                    <span>
                      {filterName(d.filter)} · {s.strength}
                    </span>
                    <span className="num">{d.strength}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={d.strength}
                    style={{ '--p': `${d.strength}%` } as CSSProperties}
                    onChange={(e) => set((x) => ({ ...x, strength: Number(e.target.value) }))}
                  />
                  <button className="secondary wide" onClick={() => setStrengthOpen(false)}>
                    {s.done}
                  </button>
                </div>
              ) : (
                <>
                  <div className="filters">
                    {filterThumbs.map((f, i) => (
                      <button
                        key={f.id}
                        className={'filter' + (d.filter === f.id ? ' on' : '')}
                        style={{ '--i': i } as CSSProperties}
                        onClick={() => pickFilter(f.id)}
                      >
                        <Thumb img={f.img} className="filter-img" />
                        <span>{lang === 'hi' ? f.nameHi : f.name}</span>
                      </button>
                    ))}
                  </div>
                  <p className="hint">{d.filter === 'original' ? s.holdCompare : s.tapAgain + ' · ' + s.holdCompare}</p>
                </>
              ))
  );
  const wordsBody = (
<>
                {d.tpl.copy?.hinglish && (
                  <div className="copyset">
                    <Seg<CopySet>
                      label={s.exampleCopy}
                      value={copySet}
                      options={[
                        { id: 'en', label: s.copyEn },
                        { id: 'hinglish', label: s.copyHinglish },
                        // The person's own words get a button of their own once they exist, so a tap on English or Hinglish never loses them.
                        ...(copySet === 'custom' || mineRef.current ? [{ id: 'custom' as const, label: s.copyMine }] : []),
                      ]}
                      onChange={(v) => {
                        haptic();
                        const was = copySet;
                        if (v === was) return;
                        if (was === 'custom') mineRef.current = d.text;
                        const mine = mineRef.current;
                        if (v === 'custom') {
                          if (mine) set((x) => ({ ...x, text: x.seq ? { ...copyText(x.tpl, 'en', undefined, x.seq), ...mine } : mine }));
                        } else set((x) => ({ ...x, text: copyText(x.tpl, v, layoutOf(x.tpl, x.grid?.layout), x.seq) }));
                      }}
                    />
                    <p className="hint">{s.copyHint}</p>
                  </div>
                )}
                {fields.map((f, i) => {
                  const warn = warns.find((w) => w.key === f.key);
                  return (
                    <Fragment key={f.key}>
                      {f.group && (
                        <div className="fgroup" data-slide={seqOn ? slideOfKey(d.tpl, d.seq!, f.key) : undefined}>
                          {lang === 'hi' ? f.group[1] : f.group[0]}
                        </div>
                      )}
                      <label className={'field' + (wordKeyOk === f.key ? ' cur' : '')} style={{ '--i': i } as CSSProperties}>
                        <span>{lang === 'hi' ? f.labelHi : f.label}</span>
                        {f.multiline ? (
                          <textarea
                            rows={2}
                            value={d.text[f.key] ?? ''}
                            maxLength={90}
                            placeholder={f.placeholder}
                            data-key={f.key}
                            inputMode={mock.on ? 'none' : undefined}
                            onFocus={() => focusWord(f.key)}
                            onChange={(e) => editText(f.key, e.target.value.replace(/\n/g, ' '))}
                          />
                        ) : (
                          <input
                            value={d.text[f.key] ?? ''}
                            maxLength={40}
                            placeholder={f.placeholder}
                            autoCapitalize={f.placeholder?.startsWith('@') ? 'none' : undefined}
                            data-key={f.key}
                            inputMode={mock.on ? 'none' : undefined}
                            onFocus={() => focusWord(f.key)}
                            onChange={(e) => editText(f.key, e.target.value)}
                          />
                        )}
                        {warn && <em className="count-warn">{countWarnText(warn)}</em>}
                      </label>
                    </Fragment>
                  );
                })}
                <p className="hint">
                  {s.textHint}{' '}
                  <button
                    className="link"
                    onClick={() => {
                      mineRef.current = null;
                      set((x) => ({ ...x, text: copyText(x.tpl, 'en', layoutOf(x.tpl, x.grid?.layout), x.seq) }));
                    }}
                  >
                    {s.reset}
                  </button>
                </p>
</>
  );
  const typeBody = (
<>
                <div className="tblock">
                  <div className="tlabel">{s.typeStyle}</div>
                  <div className="tstyles" role="group" aria-label={s.typeStyle}>
                    {PACKS.map((p, i) => {
                      const on = d.type.pack === p.id;
                      const busy = loadingPack === p.id;
                      const glyph: CSSProperties =
                        p.id === 'original'
                          ? { fontFamily: 'Anton, "Anek Devanagari", sans-serif', fontWeight: 400 }
                          : { fontFamily: `"${chipFamily(p.id)}", Anton, "Anek Devanagari", sans-serif`, fontWeight: p.chip.weight, fontStyle: p.chip.italic ? 'italic' : 'normal' };
                      return (
                        <button
                          key={p.id}
                          className={'tchip' + (on ? ' on' : '') + (busy ? ' loading' : '')}
                          style={{ '--i': i } as CSSProperties}
                          aria-pressed={on}
                          aria-busy={busy}
                          title={busy ? s.fontLoading : undefined}
                          onClick={() => void pickPack(p.id)}
                        >
                          <span className="tc-aa" style={glyph}>
                            {chipText}
                          </span>
                          <span className="tc-name">{lang === 'hi' ? p.nameHi : p.name}</span>
                          {busy && <span className="tc-spin" aria-hidden />}
                        </button>
                      );
                    })}
                  </div>
                  {packError && <p className="warn">{s.fontOffline}</p>}
                </div>

                <div className="type-opts">
                <Seg<Effect>
                  className="stack"
                  label={s.effect}
                  value={d.type.effect}
                  options={EFFECTS.map((id) => ({ id, label: effectLabel(s, id) }))}
                  onChange={(v) => {
                    haptic();
                    setType({ effect: v });
                  }}
                />
                <Seg<TextColour>
                  className="stack"
                  label={s.textColour}
                  value={d.type.colour}
                  options={COLOURS.map((id) => ({ id, label: colourLabel(s, id) }))}
                  onChange={(v) => {
                    haptic();
                    setType({ colour: v });
                  }}
                />
                <div className="tblock">
                  <div className="tlabel">{s.animation}</div>
                  <div className="tmotions" role="group" aria-label={s.animation}>
                    {MOTIONS.map((m) => (
                      <button
                        key={m}
                        className={'chip' + (d.type.motion === m ? ' on' : '')}
                        aria-pressed={d.type.motion === m}
                        onClick={() => {
                          haptic();
                          setType({ motion: m });
                        }}
                      >
                        {motionLabel(s, m)}
                      </button>
                    ))}
                  </div>
                </div>
                </div>
                <p className="hint">{s.typeHint}</p>
</>
  );
  const colourBody = (
              <>
                <div className="swatches">
                  {d.tpl.accents.map((c, i) => (
                    <button
                      key={c}
                      className={'swatch' + (d.accent === c ? ' on' : '')}
                      style={{ background: c, '--i': i } as CSSProperties}
                      onClick={() => {
                        haptic();
                        set((x) => ({ ...x, accent: c }));
                      }}
                      aria-label={c}
                    />
                  ))}
                </div>
                <p className="hint">{s.colourHint}</p>
              </>
  );

  /** A box in design units as a rectangle on the preview, in percent of the view. */
  const boxStyle = (b: { x: number; y: number; w: number; h: number }, pad: number): CSSProperties => ({
    left: `${((b.x - pad - vx) / vw) * 100}%`,
    top: `${((b.y - pad - vy) / vh) * 100}%`,
    width: `${((b.w + 2 * pad) / vw) * 100}%`,
    height: `${((b.h + 2 * pad) / vh) * 100}%`,
  });
  const previewBox = (
          <div
            className={'preview' + (carousel ? ' carousel strip' : '') + (puzzle ? ' puzzle' : '')}
            style={{ '--ar': frameAr, ...(v2 && pw ? { '--pw': pwRender + 'px' } : {}) } as CSSProperties}
            onContextMenu={(e) => e.preventDefault()}
          >
            <LiveCanvas
              key={profile ? 'profile' : 'plain'}
              className="preview-canvas"
              vtName={`card-${d.tpl.id}`}
              holdIntro
              maxDpr={fx ? 1.5 : 3}
              replayKey={d.tpl.id + ':' + d.type.motion + ':' + replay.k}
              replayFrom={replay.from}
              onTapAt={v2 ? tapWords : undefined}
              fadeKey={fadeKey}
              slide={slide}
              profile={profile}
              strip={carousel}
              whole={whole}
              onSlide={go}
              onZoom={(i) => {
                haptic();
                setSlide(i);
                setWhole(false);
              }}
              onHold={setHolding}
              onTapSlot={v2 ? tapSlot : openSlot}
              onMark={setNote}
              input={{
                template: d.tpl,
                photos: previewPhotos,
                text: d.text,
                accent: d.accent,
                watermark: d.watermark,
                grid: d.grid,
                guides: puzzle && !profile,
                type: d.type,
                marks: tab === 'photos' ? softSlots : undefined,
                seq: d.seq,
              }}
            />
            <span className={'badge' + (holding && d.filter !== 'original' ? ' show' : '')}>Original</span>
            {sampling && <span className="sample-chip">{s.sampleChip}</span>}
            {safeOn && <SafeOverlay preset={safePreset} boxes={lint} s={s} />}
            {fx && !whole && activeBox && tool === 'words' && open && <div className={'v2-outline' + (zoomOn ? ' dim' : '')} style={boxStyle(activeBox, 4)} />}
            {fx && !whole && introBoxes.map((b, i) => <div key={i} className="v2-intro" style={boxStyle(b, 6)} />)}
            {fx && !whole && introPhotos.map((b, i) => <div key={'p' + i} className="v2-intro photo" style={b} />)}
          </div>
  );

  const extras = (
    <>
      <input
        ref={multiRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = '';
          void addMany(files);
        }}
      />
      {note !== null && d.raw[note]?.info && (
        <div className="note-wrap" onClick={(e) => e.target === e.currentTarget && setNote(null)}>
          <div className="note" role="dialog" aria-label={s.softTitle}>
            <span className="note-i" aria-hidden>
              !
            </span>
            <h3>{s.softTitle}</h3>
            <p>
              {verdicts[note]?.why === 'small' || !verdicts[note]?.why
                ? s.softSmall(d.raw[note]!.info!.ow, d.raw[note]!.info!.oh)
                : s.softBlur(d.raw[note]!.info!.ow, d.raw[note]!.info!.oh)}
            </p>
            <button className="primary wide" onClick={() => setNote(null)} autoFocus>
              {s.softGotIt}
            </button>
          </div>
        </div>
      )}
      <input
        ref={oneRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = '';
          void replaceOne(files);
        }}
      />
    </>
  );
  // ── v2 shell: header · stage (preview that scales) · dock
  const toolLabel = (t: Tool) => t2.tool[t];
  const wordSolo = dir === 'a' ? kb : !desktop;
  const photosH = (
    <>
      <div className={fx ? 'pstrip' : undefined}>
      <div className={'hrow' + (fx ? ' fade' : '')}>
        {fx && seqOn && (d.spare?.length ?? 0) > 0 && (
          <>
            <span className="spare-badge">{t2.spare(d.spare!.length)}</span>
            {d.spare!.map((sp, k) => (
              <div className="h-slot" key={'sp' + k}>
                <button className="h-thumb spare" onClick={() => putSpare(k)} aria-label={s.sparePlace} title={s.sparePlace}>
                  <Thumb img={sp.img} className="slot-img" />
                </button>
                <button className="h-x" onClick={() => dropSpare(k)} aria-label={s.spareDrop} title={s.spareDrop}>
                  ✕
                </button>
              </div>
            ))}
            <span className="h-sep" />
          </>
        )}
        <button className="h-add" onClick={() => multiRef.current?.click()}>
          <Ico n="plus" />
          <span>{t2.add}</span>
          {userCount > 0 && <em>{Math.min(userCount, cap)}/{cap}</em>}
        </button>
        {order.map((i, pos) => {
          const img = slotImages(d, tiers, samples)[i];
          return (
            <div className="h-slot" key={i}>
              <button
                className={'h-thumb' + (sel === i ? ' on' : '') + (busy.includes(i) ? ' loading' : '')}
                aria-label={s.photoCount(pos + 1, shown)}
                onClick={() => {
                  haptic();
                  if (!d.raw[i]) {
                    slotRef.current = i;
                    oneRef.current?.click();
                  } else setSel(sel === i ? null : i);
                }}
              >
                <Thumb img={img} ver={seen} className="slot-img" />
                <span className="slot-n">{pos + 1}</span>
                {!d.raw[i] && <span className="slot-tag">{s.sample}</span>}
              </button>
              {verdicts[i]?.soft && (
                <button className="slot-soft" onClick={() => setNote(i)} aria-label={s.softBadge}>
                  !
                </button>
              )}
            </div>
          );
        })}
        {fx && userCount === 0 && (
          <button
            className="h-keep"
            onClick={() => {
              haptic();
              setTicked((x) => ({ ...x, photos: true }));
            }}
          >
            {t2.keep}
          </button>
        )}
      </div>
      {isC && (
        <button className="h-seeall" onClick={() => setSeeAll(true)}>
          {t2.seeAll}
          <em>
            {Math.min(userCount, cap)}/{cap}
          </em>
        </button>
      )}
      </div>
      {sel !== null && d.raw[sel] && (
        <div className="hrow h-actions">
          <button
            className="chip"
            onClick={() => {
              slotRef.current = sel;
              oneRef.current?.click();
            }}
          >
            {t2.replace}
          </button>
          <Seg<CropBias>
            className="crop-seg"
            value={d.crop?.[sel] ?? 'auto'}
            options={[
              { id: 'auto', label: s.cropAuto },
              { id: 'top', label: s.cropTop },
              { id: 'centre', label: s.cropCentre },
              { id: 'bottom', label: s.cropBottom },
            ]}
            onChange={(v) => {
              haptic();
              set((x) => {
                const crop = [...(x.crop ?? [])];
                crop[sel] = v;
                return { ...x, crop };
              });
            }}
          />
          {d.raw.length > 1 && (
            <button className="chip" onClick={() => swap(sel, order[(order.indexOf(sel) + 1) % order.length])}>
              ⇄ {s.swap}
            </button>
          )}
          {isA && (
            <button className="chip danger" onClick={() => removePhoto(sel)}>
              {t2.remove}
            </button>
          )}
        </div>
      )}
      {loadError && <p className="warn photo-error">{s.photoError}</p>}
    </>
  );
  const wordsPanel = (
    <div className={'words' + (wordSolo ? ' solo' : '')}>
      {wordSolo && (
        <button className="wprev round" onClick={() => moveWord(-1)} aria-label={t2.prev}>
          ‹
        </button>
      )}
      <div className="fields">{wordsBody}</div>
      {wordSolo && (
        <button className="wnext round" onClick={() => moveWord(1)} aria-label={t2.next}>
          ›
        </button>
      )}
      {isA && wordSolo && (
        <button className="wdone round" onClick={() => (document.activeElement as HTMLElement | null)?.blur()} aria-label={t2.howGot}>
          ✓
        </button>
      )}
    </div>
  );
  const lookStack = (
    <>
      {layoutBody && (
        <>
          <h4 className="v2-h">{s.tabLayout}</h4>
          {layoutBody}
        </>
      )}
      <h4 className="v2-h">{s.tabFilter}</h4>
      {filterBody}
    </>
  );
  // A: the same keyed pieces in half and full, so a detent change keeps the filter thumbnails mounted instead of re-making them.
  const lookStackA = [
    layoutBody && (
      <h4 className="v2-h" key="hl">
        {s.tabLayout}
      </h4>
    ),
    layoutBody && <Fragment key="layout">{layoutBody}</Fragment>,
    <h4 className="v2-h" key="hf">
      {s.tabFilter}
    </h4>,
    <Fragment key="filter">{filterBody}</Fragment>,
  ];
  const subs: Sub[] = d.tpl.layouts ? ['layout', 'filter', 'colour', 'type'] : ['filter', 'colour', 'type'];
  const subLabel = (x: Sub) => (x === 'layout' ? s.tabLayout : x === 'filter' ? s.tabFilter : x === 'colour' ? s.tabColour : t2.tool.type);
  const subBody = (x: Sub) => (x === 'layout' ? layoutBody : x === 'filter' ? filterBody : x === 'colour' ? colourBody : typeBody);
  /** The panel of a tool: vertical (today's controls) in a sheet or on desktop, one horizontal strip on a phone dock. */
  const panelOf = (t: Tool, horizontal: boolean) => {
    if (t === 'photos') return horizontal ? photosH : isA ? photoGrid : photosBody;
    if (t === 'words') return wordsPanel;
    if (t === 'look') {
      if (!horizontal) return isA ? lookStackA : lookStack;
      if (isA)
        return [
            d.tpl.layouts && (
              <div className="hrow subs" role="tablist" key="subs">
                {(['layout', 'filter'] as Sub[]).map((x) => (
                  <button key={x} role="tab" aria-selected={sub === x} className={'chip' + (sub === x ? ' on' : '')} onClick={() => pickSub(x)}>
                    {subLabel(x)}
                  </button>
                ))}
              </div>
            ),
            <Fragment key={d.tpl.layouts && sub === 'layout' ? 'layout' : 'filter'}>{subBody(d.tpl.layouts ? (sub === 'layout' ? 'layout' : 'filter') : 'filter')}</Fragment>,
        ];
      if (dir === 'c')
        return (
          <>
            <div className="hrow subs" role="tablist">
              {subs.map((x) => (
                <button key={x} role="tab" aria-selected={sub === x} className={'chip' + (sub === x ? ' on' : '')} onClick={() => pickSub(x)}>
                  {subLabel(x)}
                </button>
              ))}
            </div>
            {subBody(sub)}
          </>
        );
      return (
        <>
          {layoutBody}
          {filterBody}
        </>
      );
    }
    return t === 'colour' ? colourBody : typeBody;
  };
  const doNudge = () => {
    if (!nudge) return;
    if (nudge.to === 'save') onExport();
    else pickTool(nudge.to, false);
    setNudge(null);
  };
  // ── Direction A: the sheet. Detents: closed (tool bar only) · half · full. The preview is never covered: the sheet is part of the layout and
  // the preview sits at the top, at a size that never drops below the floor (see editor-v2.css: --a-floor).
  const sheetRef = useRef<HTMLDivElement>(null);
  const sheetTop = useRef<number | null>(null);
  type DragState = { y: number; t: number; s: { y: number; t: number }[]; cur: 'half' | 'full'; curH: number; halfH: number; fullH: number; sFull: number };
  const drag = useRef<DragState | null>(null);
  const toggleDetent = () => {
    haptic();
    setCoach(false);
    setDetent((x) => (x === 'half' ? 'full' : 'half'));
  };
  /** A drag moves the sheet only as far as the next detent (a little rubber-band past it), and the card scales down with it, so nothing ever covers the card. */
  const dragStart = (y: number) => {
    const el = sheetRef.current;
    if (!el) return;
    const probe = (c: string) => el.querySelector<HTMLElement>('.a-probe.' + c)?.offsetHeight ?? 0;
    const curH = el.offsetHeight;
    // At full the Preview-as row is hidden (stories), so the full height of a drag target counts that row back in.
    const fullH = probe('full') + (!carousel && !rowHidden ? 46 : 0);
    const cardH = prevRef.current?.getBoundingClientRect().height ?? 0;
    const floorH = (narrow ? 0.377 : 0.35) * (window.visualViewport?.height ?? window.innerHeight);
    drag.current = { y, t: performance.now(), s: [{ y, t: performance.now() }], cur: detent, curH, halfH: probe('half'), fullH: Math.max(fullH, detent === 'full' ? curH : 0), sFull: cardH > 0 ? Math.min(1, floorH / cardH) : 1 };
    el.classList.add('dragging');
    setCoach(false);
  };
  const dragLimits = (g: DragState) => (g.cur === 'half' ? { up: -(g.fullH - g.halfH), down: g.halfH } : { up: 0, down: g.fullH - g.halfH });
  const dragMove = (y: number) => {
    const g = drag.current;
    const el = sheetRef.current;
    if (!g || !el) return;
    g.s.push({ y, t: performance.now() });
    if (g.s.length > 3) g.s.shift();
    const raw = y - g.y;
    const { up, down } = dragLimits(g);
    const t = raw < up ? up + Math.max(-6, 0.3 * (raw - up)) : raw > down ? down + Math.min(6, 0.3 * (raw - down)) : raw;
    el.style.transform = `translateY(${t}px)`;
    const card = prevRef.current;
    if (card && g.cur === 'half' && up < 0) {
      const p = Math.max(0, Math.min(1, t / up));
      card.style.transformOrigin = 'top center';
      card.style.transition = 'none';
      card.style.transform = `scale(${1 + p * (g.sFull - 1)})`;
    }
  };
  const dragEnd = (y: number, cancel: boolean) => {
    const g = drag.current;
    const el = sheetRef.current;
    drag.current = null;
    if (!g || !el) return;
    const dy = y - g.y;
    const a = g.s[0];
    const b = g.s[g.s.length - 1];
    const v = b.t > a.t ? (b.y - a.y) / (b.t - a.t) : 0;
    sheetTop.current = el.getBoundingClientRect().top;
    el.style.transform = '';
    el.classList.remove('dragging');
    type Det = 'closed' | 'half' | 'full';
    let next = g.cur as Det;
    if (!cancel) {
      if (Math.abs(dy) < 8 && Math.abs(v) < 0.2) next = g.cur === 'half' ? 'full' : 'half';
      else {
        const { up, down } = dragLimits(g);
        const projected = dy + v * 200;
        const opts: [Det, number][] = g.cur === 'half' ? [['full', up], ['half', 0], ['closed', down]] : [['full', 0], ['half', down]];
        next = opts.reduce((best, o) => (Math.abs(o[1] - projected) < Math.abs(best[1] - projected) ? o : best))[0];
        // Closing from half takes a real pull: more than 60 px or a fast flick, else the sheet snaps back.
        if (next === 'closed' && dy <= 60 && v <= 0.6) next = 'half';
      }
      haptic();
    }
    if (next === 'closed') (setOpen(false), setHowOpen(false), setDetent('half'));
    else setDetent(next);
    // The card's drag scale settles on the next frames (or snaps back when nothing changed).
    window.setTimeout(applyScale, 60);
  };
  const dragFns = useRef({ start: dragStart, move: dragMove, end: dragEnd });
  dragFns.current = { start: dragStart, move: dragMove, end: dragEnd };
  // Pulling the body down while it is scrolled to the top (mostly vertical) drags the sheet too.
  useEffect(() => {
    const sc = sheetRef.current?.querySelector<HTMLElement>('.a-scroll');
    if (!isA || !sc) return;
    let t0: { x: number; y: number } | null = null;
    let on = false;
    const ts = (e: TouchEvent) => ((t0 = { x: e.touches[0].clientX, y: e.touches[0].clientY }), (on = false));
    const tm = (e: TouchEvent) => {
      if (!t0) return;
      const x = e.touches[0].clientX;
      const y = e.touches[0].clientY;
      if (!on) {
        const dy = y - t0.y;
        if (sc.scrollTop <= 0 && dy > 10 && dy > 2 * Math.abs(x - t0.x)) {
          on = true;
          dragFns.current.start(t0.y);
        } else return;
      }
      e.preventDefault();
      dragFns.current.move(y);
    };
    const te = (e: TouchEvent) => {
      if (on) dragFns.current.end(e.changedTouches[0].clientY, e.type === 'touchcancel');
      on = false;
      t0 = null;
    };
    sc.addEventListener('touchstart', ts, { passive: true });
    sc.addEventListener('touchmove', tm, { passive: false });
    sc.addEventListener('touchend', te);
    sc.addEventListener('touchcancel', te);
    return () => {
      sc.removeEventListener('touchstart', ts);
      sc.removeEventListener('touchmove', tm);
      sc.removeEventListener('touchend', te);
      sc.removeEventListener('touchcancel', te);
    };
  }, [isA, open, howOpen, tool, detent, desktop]);
  const stop = (e: React.PointerEvent) => e.stopPropagation();
  const statusText = undo ? undo.label : (hint ?? (coach && coachOk && isA ? t2.coachA : null));
  const sheetTitle = howOpen ? t2.how : tool === 'photos' ? `${toolLabel('photos')} · ${filledShown}/${shown}` : toolLabel(tool);
  const head = (
    <div
      className="a-head"
      role="separator"
      aria-label={t2.resize}
      aria-valuetext={detent}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest('button')) return;
        dragFns.current.start(e.clientY);
        e.currentTarget.setPointerCapture?.(e.pointerId);
      }}
      onPointerMove={(e) => drag.current && dragFns.current.move(e.clientY)}
      onPointerUp={(e) => dragFns.current.end(e.clientY, false)}
      onPointerCancel={(e) => dragFns.current.end(e.clientY, true)}
    >
      <span className={'a-pill' + (grabPulse ? ' pulse' : '')} aria-hidden>
        <i />
      </span>
      <span className={'a-title' + (statusText ? ' status' : '')} role={statusText ? 'status' : undefined} aria-live="polite">
        {statusText ?? sheetTitle}
      </span>
      {undo && (
        <button className="a-undo" onPointerDown={stop} onClick={undoNow}>
          {s.undo}
        </button>
      )}
      {!howOpen && tool === 'photos' && detent === 'half' && !kb && (
        <button className="a-all" onPointerDown={stop} onClick={() => (haptic(), setDetent('full'))}>
          {t2.allPhotosOpen}
        </button>
      )}
      {narrow && carousel && !kb && !howOpen && (
        <button className="a-all a-whole" onPointerDown={stop} aria-pressed={whole} aria-label={s.wholeStrip} onClick={() => (haptic(), setWhole((w) => !w))}>
          ↔
        </button>
      )}
      {howOpen && (
        <button className="a-exp" onPointerDown={stop} aria-label={t2.howGot} onClick={() => (haptic(), setHowOpen(false))}>
          ✕
        </button>
      )}
      {!kb && !howOpen && (
        <button className="a-exp" onPointerDown={stop} aria-label={detent === 'full' ? t2.less : t2.more} aria-pressed={detent === 'full'} onClick={toggleDetent}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden style={{ transform: detent === 'full' ? 'rotate(180deg)' : undefined }}>
            <path d="M6 15l6-6 6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      )}
    </div>
  );
  useLayoutEffect(() => {
    const el = sheetRef.current;
    if (!isA || !el) {
      sheetTop.current = null;
      return;
    }
    const top = el.getBoundingClientRect().top;
    const old = sheetTop.current;
    sheetTop.current = top;
    if (reducedMotion()) return;
    const ease = 'cubic-bezier(.22,1,.36,1)';
    if (old === null) {
      el.animate([{ transform: 'translateY(40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: ease });
      return;
    }
    const dy = old - top;
    if (Math.abs(dy) >= 2) el.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 320, easing: ease });
  }, [isA, open, detent, desktop, kb, howOpen]);
  // The how-to card: today's guide for this template (or three generic lines), in the sheet so the picture stays in view.
  const howSteps = guide ? guide.steps.map((x) => x[lang === 'hi' ? 1 : 0]) : t2.howGeneric;
  const howBody = (
    <div className="how">
      {guide && (
        <p className="how-best">
          <b>{t2.howBest}</b> {guide.best[lang === 'hi' ? 1 : 0]}
        </p>
      )}
      <ol>
        {howSteps.map((x, i) => (
          <li key={i}>
            <i>{i + 1}</i>
            <span>{x}</span>
          </li>
        ))}
      </ol>
      <button
        className="how-got"
        onClick={() => {
          haptic();
          setHowOpen(false);
          if (guide) localStorage.setItem(guideKey, '1');
        }}
      >
        {t2.howGot}
      </button>
    </div>
  );
  // The photo grid (full detent of Photos, and the Photos panel on a wide screen): every photo and the spares; move, crop, replace, remove.
  useEffect(() => setCropOpen(false), [sel]);
  const selPos = sel === null ? -1 : order.indexOf(sel);
  const photoGrid = (
    <div className="pgrid-wrap">
      {seqOn && (d.spare?.length ?? 0) > 0 && (
        <>
          <h4 className="v2-h">
            {t2.notInPost} · {t2.spare(d.spare!.length)}
          </h4>
          <div className="pgrid">
            {d.spare!.map((sp, k) => (
              <div className="pg-tile spare" key={'sp' + k}>
                <button className="pg-btn" onClick={() => putSpare(k)} aria-label={s.sparePlace} title={s.sparePlace}>
                  <Thumb img={sp.img} className="slot-img" />
                </button>
                <button className="pg-x" onClick={() => dropSpare(k)} aria-label={s.spareDrop} title={s.spareDrop}>
                  ✕
                </button>
              </div>
            ))}
          </div>
          <p className="hint">{emptySpots(d) > 0 || canAdd(d) ? t2.place : s.spareNoRoom}</p>
        </>
      )}
      <div className="pgrid">
        {(() => {
          const imgs = slotImages(d, tiers, samples);
          return order.map((i, pos) => {
            const real = !!d.raw[i];
            return (
              <div className={'pg-tile' + (sel === i ? ' on' : '')} key={i}>
                <button
                  className={'pg-btn' + (busy.includes(i) ? ' loading' : '')}
                  aria-label={s.photoCount(pos + 1, shown)}
                  aria-pressed={sel === i}
                  onClick={() => {
                    haptic();
                    if (!real) {
                      slotRef.current = i;
                      oneRef.current?.click();
                    } else setSel(sel === i ? null : i);
                  }}
                >
                  <Thumb img={imgs[i]} ver={seen} className="slot-img" />
                  <span className="slot-n">{pos + 1}</span>
                  {!real && <span className="slot-tag">{s.sample}</span>}
                </button>
                {verdicts[i]?.soft && (
                  <button className="slot-soft" onClick={() => setNote(i)} aria-label={s.softBadge}>
                    !
                  </button>
                )}
              </div>
            );
          });
        })()}
        <button className="pg-add" onClick={() => multiRef.current?.click()}>
          <Ico n="plus" />
          <span>{t2.add2}</span>
        </button>
      </div>
      {!(sel !== null && d.raw[sel]) && <p className="hint pg-hint">{userCount === 0 ? t2.sampleOnly : s.photoCount(filledShown, shown)}</p>}
      {loadError && <p className="warn photo-error">{s.photoError}</p>}
    </div>
  );
  // The selected tile stays in view when the action bar pushes the grid up; the active slide chip stays in view on a narrow row.
  useEffect(() => {
    if (!isA || sel === null) return;
    const id = window.setTimeout(() => document.querySelector('.pg-tile.on')?.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' }), 80);
    return () => clearTimeout(id);
  }, [sel, detent, isA]);
  useEffect(() => {
    if (!isA || !carousel) return;
    const id = window.setTimeout(() => document.querySelector<HTMLElement>('.a-row .nums .pchip.on')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' }), 60);
    return () => clearTimeout(id);
  }, [isA, carousel, slide, pages, narrow, rowHidden]);
  const photoActions =
    sel !== null && d.raw[sel] ? (
          <div className="pg-actions" role="group" aria-label={s.photoCount(selPos + 1, shown)}>
            {cropOpen ? (
              <div className="hrow">
                <button className="chip ico" aria-label={t2.back} onClick={() => setCropOpen(false)}>
                  ‹
                </button>
                <Seg<CropBias>
                  className="crop-seg"
                  label={s.cropLabel}
                  value={d.crop?.[sel] ?? 'auto'}
                  options={[
                    { id: 'auto', label: s.cropAuto },
                    { id: 'top', label: s.cropTop },
                    { id: 'centre', label: s.cropCentre },
                    { id: 'bottom', label: s.cropBottom },
                  ]}
                  onChange={(v) => {
                    haptic();
                    set((x) => {
                      const crop = [...(x.crop ?? [])];
                      crop[sel] = v;
                      return { ...x, crop };
                    });
                  }}
                />
              </div>
            ) : (
              <div className="hrow">
                <button className="chip ico" disabled={selPos <= 0} aria-label={t2.moveL} title={t2.moveL} onClick={() => (swap(sel, order[selPos - 1]), setSel(order[selPos - 1]))}>
                  ‹
                </button>
                <button className="chip ico" disabled={selPos >= order.length - 1} aria-label={t2.moveR} title={t2.moveR} onClick={() => (swap(sel, order[selPos + 1]), setSel(order[selPos + 1]))}>
                  ›
                </button>
                <button className="chip" onClick={() => setCropOpen(true)}>
                  {t2.crop}
                </button>
                <button
                  className="chip"
                  onClick={() => {
                    slotRef.current = sel;
                    oneRef.current?.click();
                  }}
                >
                  {t2.replace}
                </button>
                <button className="chip danger" onClick={() => removePhoto(sel)}>
                  {t2.remove}
                </button>
              </div>
            )}
          </div>
    ) : null;
  // C: after a word edit with photos in, the one big button says Save; on the last step it always does.
  const ctaSave = toolList.indexOf(tool) >= toolList.length - 1 || (tool === 'words' && stepDone.photos && stepDone.words);
  const bar = (
    <nav className={'v2-bar' + (dir === 'c' ? ' steps' : '')} aria-label={t2.tools}>
      {toolList.map((t) => {
        const on = tool === t && open && !howOpen;
        const done = dir === 'c' && (t === 'photos' || t === 'words' || t === 'look') && stepDone[t];
        return (
          <button key={t} className={'v2-tool' + (on ? ' on' : '') + (done ? ' done' : '')} aria-pressed={on} onClick={() => pickTool(t)}>
            <span className="ico">{done ? <Ico n="check" /> : <Ico n={t} />}</span>
            <span className="lbl">{toolLabel(t)}</span>
          </button>
        );
      })}
      {dir === 'c' && (
        <button
          key={pulse}
          className={'v2-cta' + (ctaSave && doneN === 3 ? ' ready' : '') + (pulse ? ' pulse' : '')}
          onClick={() => {
            haptic();
            const i = toolList.indexOf(tool);
            if (!ctaSave && i >= 0 && i < toolList.length - 1) pickTool(toolList[i + 1], false);
            else onExport();
          }}
        >
          {ctaSave ? t2.save : t2.nextTo(toolLabel(toolList[toolList.indexOf(tool) + 1]))}
        </button>
      )}
    </nav>
  );
  const horizontal = !desktop && !isA && dir !== 'a';
  const half = detent === 'half';
  const dockPanel = open || desktop ? (
    isA && !desktop ? (
      <div ref={sheetRef} className={'a-sheet ' + detent + (wordSolo && tool === 'words' ? ' solo' : '')} role="tabpanel" data-tool={tool}>
        <i className="a-probe half" aria-hidden />
        <i className="a-probe full" aria-hidden />
        {!kb && head}
        <div className="a-scroll">
          {howOpen ? (
            howBody
          ) : (
            <div className={'h-panel ' + (half && tool !== 'words' ? 'hz' : 'vt') + ' a-body'} key={tool} data-tool={tool} onPointerUp={optionTap}>
              {panelOf(tool, half && tool !== 'words')}
            </div>
          )}
        </div>
        {!howOpen && tool === 'photos' && !half && photoActions}
      </div>
    ) : (
      <div className={'h-panel' + (horizontal ? ' hz' : ' vt')} key={tool + (dir === 'c' ? sub : '')} role="tabpanel" data-tool={tool} onPointerUp={optionTap}>
        {howOpen && isA ? howBody : panelOf(tool, horizontal)}
        {isA && !howOpen && tool === 'photos' && photoActions}
      </div>
    )
  ) : null;
  const pager = carousel && (
    <div className="v2-pager" role="group" aria-label={s.slideOf(slide + 1, pages)}>
      <div className="chips-pager">
        {Array.from({ length: pages }, (_, i) => (
          <button key={i} className={'pchip' + (i === slide ? ' on' : '')} aria-pressed={i === slide} aria-label={s.slideChip(i + 1, pages)} onClick={() => go(i)}>
            {i + 1}
          </button>
        ))}
        {seqOn && (
          <>
            <button className="pchip add" aria-label={s.addSlide} disabled={!canAdd(d)} onClick={addOne}>
              +
            </button>
            {onBody && (
              <button className="pchip add rm" aria-label={s.removeSlide} disabled={!canRemove(d)} onClick={removeOne}>
                −
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
  const spec2 = d.tpl.seq;
  const canRm = seqOn && onBody && canRemove(d);
  const pagerC = carousel && (
    <div className="v2-pager c" ref={pagerRef} role="group" aria-label={s.slideOf(slide + 1, pages)}>
      <button className="pchip tog" aria-pressed={whole} aria-label={s.wholeStrip} onClick={() => (haptic(), setWhole((w) => !w))}>
        ↔
      </button>
      <div className="nums">
        {Array.from({ length: pages }, (_, i) => (
          <button key={i} className={'pchip' + (i === slide ? ' on' : '')} aria-pressed={i === slide} aria-label={s.slideChip(i + 1, pages)} onClick={() => go(i)}>
            {i + 1}
          </button>
        ))}
      </div>
      {seqOn && spec2 && (
        <div className="pin">
          <button className="pchip add" aria-label={s.addSlide} aria-disabled={!canAdd(d)} onClick={() => (canAdd(d) ? addOne() : flash(s.seqMax(seqRange(spec2).max)))}>
            +
          </button>
          <button className="pchip add rm" aria-label={s.removeSlide} aria-disabled={!canRm} onClick={() => (canRm ? removeOne() : flash(onBody ? s.seqMin(seqRange(spec2).min) : t2.rmEnds))}>
            −
          </button>
        </div>
      )}
    </div>
  );
  // A: one row under the picture, always there (so the picture never moves): replay ↻, and the view controls of this kind of post.
  const pickFormat = (v: SafePreset) => {
    haptic();
    if (safeOn && safePreset === v) {
      setSafe(null);
      saveSafe(false, v);
      return;
    }
    setSafePreset(v);
    setSafe(v);
    saveSafe(true, v);
    flash((lint.length ? s.safeBad : s.safeOk) + ' ' + s.safeHint);
  };
  const rowA = (
    <div className={'v2-pager c a-row' + (carousel ? ' car' : '')} ref={pagerRef} role="group" aria-label={carousel ? s.slideOf(slide + 1, pages) : t2.previewAs}>
      <button className="pchip tog" aria-label={t2.replay} title={t2.replay} onClick={() => (haptic(), replayAt(0))}>
        ↻
      </button>
      {carousel ? (
        <>
          {!narrow && (
            <button className="pchip tog" aria-pressed={whole} aria-label={s.wholeStrip} onClick={() => (haptic(), setWhole((w) => !w))}>
              ↔
            </button>
          )}
          <div className="nums">
            {Array.from({ length: pages }, (_, i) => (
              <button key={i} className={'pchip' + (i === slide ? ' on' : '')} aria-pressed={i === slide} aria-label={s.slideChip(i + 1, pages)} onClick={() => go(i)}>
                {i + 1}
              </button>
            ))}
          </div>
          {seqOn && spec2 && (
            <div className="pin">
              <button className="pchip add" aria-label={s.addSlide} aria-disabled={!canAdd(d)} onClick={() => (canAdd(d) ? addOne() : flash(s.seqMax(seqRange(spec2).max)))}>
                +
              </button>
              <button className="pchip add rm" aria-label={s.removeSlide} aria-disabled={!canRm} onClick={() => (canRm ? removeOne() : flash(onBody ? s.seqMin(seqRange(spec2).min) : t2.rmEnds))}>
                −
              </button>
            </div>
          )}
        </>
      ) : story ? (
        <div className="fmt" role="group" aria-label={t2.previewAs}>
          <span className="fmt-l">{t2.previewAs}</span>
          {(['story', 'status', 'reels'] as SafePreset[]).map((id) => (
            <button key={id} className={'fmt-b' + (safeOn && safePreset === id ? ' on' : '')} aria-pressed={safeOn && safePreset === id} onClick={() => pickFormat(id)}>
              {id === 'story' ? s.safeStory : id === 'reels' ? s.safeReels : s.safeStatus}
            </button>
          ))}
        </div>
      ) : puzzle ? (
        <div className="fmt" role="group" aria-label={t2.previewAs}>
          <span className="fmt-l">{t2.previewAs}</span>
          {(['puzzle', 'profile'] as const).map((id) => (
            <button key={id} className={'fmt-b' + ((id === 'profile') === profile ? ' on' : '')} aria-pressed={(id === 'profile') === profile} onClick={() => (haptic(), setProfile(id === 'profile'))}>
              {id === 'puzzle' ? s.puzzleView : s.profileView}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
  const safeBtn = (cls: string) =>
    story ? (
      <button
        className={cls + (safeOn ? ' on' : '')}
        aria-pressed={safeOn}
        aria-label={s.safeZones}
        onClick={() => {
          haptic();
          const on = !safeOn;
          setSafe(on ? safePreset : null);
          saveSafe(on, safePreset);
        }}
      >
        <svg viewBox="0 0 16 24" width="13" height="20" aria-hidden>
          <rect x="1" y="1" width="14" height="22" rx="3" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <rect x="2" y="2" width="12" height="4" fill="currentColor" opacity="0.55" />
          <rect x="2" y="17" width="12" height="5" fill="currentColor" opacity="0.55" />
        </svg>
      </button>
    ) : puzzle ? (
      <button className={cls} aria-pressed={profile} aria-label={s.profileView} onClick={() => setProfile((p) => !p)}>
        ▦
      </button>
    ) : null;
  const statusRow =
    isC && (undo || hint || (coach && coachOk)) ? (
      <div className="v2-status" role="status" aria-live="polite">
        {undo ? (
          <>
            <span>{undo.label}</span>
            <button onClick={undoNow}>{s.undo}</button>
          </>
        ) : (
          <span>{hint ?? t2.coach}</span>
        )}
      </div>
    ) : null;
  useBack(isC && seeAll, () => setSeeAll(false));
  const v2View = (
    <div className={`editor v2 dir-${dir}` + (rowHidden ? ' a-nrow' : '') + (kb ? ' kb' : '') + (open ? ' is-open' : '') + (desktop ? ' wide' : '')} style={{ '--vvh': (mock.on && fakeKb ? vv.h - KB_H : vv.h) + 'px', '--vvt': vv.top + 'px' } as CSSProperties}>
      <header className="v2-top">
        <button className="v2-back" onClick={onBack} aria-label={s.back}>
          ←
        </button>
        <span className="v2-title">
          <span className="title-name">{name}</span>
          <span className="v2-prog" aria-label={t2.progress(doneN)}>
            <i className={stepDone.photos ? 'on' : ''} />
            <i className={stepDone.words ? 'on' : ''} />
            <i className={stepDone.look ? 'on' : ''} />
            <b aria-live="polite">{s.photoCount(filledShown, shown)}</b>
          </span>
        </span>
        {isC && safeBtn('v2-hbtn')}
        {isA && rowHidden && (
          <button className="v2-hbtn" aria-label={t2.replay} title={t2.replay} onClick={() => (haptic(), replayAt(0))}>
            ↻
          </button>
        )}
        {isA && (
          <button className={'v2-hbtn q'} aria-pressed={howOpen} aria-label={t2.how} title={t2.how} onClick={() => (haptic(), setCoach(false), setHowOpen((x) => !x), setOpen(true))}>
            ?
          </button>
        )}
        <button className={'v2-save' + (fx ? (doneN === 3 ? ' ready' : ' quiet') : doneN === 3 ? ' glow' : '')} onClick={onExport}>
          {t2.save}
          {doneN === 3 && <span aria-hidden> ✓</span>}
        </button>
      </header>
      <div className="v2-stage" ref={outerRef}>
        <div className={'v2-fit' + (fitH ? ' top' : '')} ref={stageRef} style={fitH ? { flex: 'none', height: fitH } : undefined}>
          <div
            className={'v2-prev' + (zoomOn ? ' zoomed' : '') + (cropU ? ' crop' : '')}
            ref={prevRef}
            style={{ ...(zoomOn ? { left: zoomL, top: zoomT } : {}), ...(cropU ? { '--ph': (vh - 2 * cropU) * kRender + 'px', '--ct': cropU * kRender + 'px' } : {}) } as CSSProperties}
          >
            {previewBox}
          </div>
          {coach && !fx && <div className="v2-coach">{t2.coach}</div>}
          {!fx && safeBtn('v2-safe')}
          {!fx && carousel && (
            <button className="v2-safe" aria-pressed={whole} aria-label={s.wholeStrip} onClick={() => setWhole((w) => !w)}>
              ↔
            </button>
          )}
          {isC && !kb && (
            <button className="v2-replay" aria-label={t2.replay} title={t2.replay} onClick={() => (haptic(), replayAt(0))}>
              ↻
            </button>
          )}
        </div>
        {isA ? (rowHidden ? null : rowA) : isC ? pagerC : pager}
        {!fx &&
          (undo ? (
            <div className="snack v2-snack" role="status" aria-live="polite">
              <span>{undo.label}</span>
              <button onClick={undoNow}>{s.undo}</button>
            </div>
          ) : (
            nudge && (
              <button className="v2-nudge" onClick={doNudge}>
                {nudge.text}
              </button>
            )
          ))}
      </div>
      <div className={'v2-dock ' + dir}>
        {statusRow}
        {isA && (!open || desktop) && statusText && (
          <div className="v2-status" role="status" aria-live="polite">
            <span>{statusText}</span>
            {undo && <button onClick={undoNow}>{s.undo}</button>}
          </div>
        )}
        {dockPanel}
        {bar}
      </div>
      {isC && seeAll && (
        <div className="see-wrap" onClick={() => setSeeAll(false)}>
          <div className="see-sheet" role="dialog" aria-label={t2.allPhotos} onClick={(e) => e.stopPropagation()}>
            <div className="see-head">
              <b>{t2.allPhotos}</b>
              <button onClick={() => setSeeAll(false)} aria-label="✕">
                ✕
              </button>
            </div>
            <div className="see-body">{photosBody}</div>
          </div>
        </div>
      )}
      {extras}
      {mock.on && fakeKb && <MockKeyboard bar={!isA} done={() => (document.activeElement as HTMLElement | null)?.blur()} />}
    </div>
  );

  if (v2) return v2View;

  return (
    <div className="editor">
      <header className="top bar">
        <button className="ghost" onClick={onBack} aria-label={s.back}>
          ← <span className="hide-sm">{s.back}</span>
        </button>
        <span className="title">
          <span className="title-name">{name}</span>
          <span className="title-count" aria-live="polite">
            {s.photoCount(filledShown, shown)}
          </span>
        </span>
        <button className="primary small" onClick={onExport}>
          {s.next}
        </button>
      </header>

      <div className="stage">
        <div className="preview-col">
          {carousel && (
            <Seg
              className="view-toggle strip-toggle"
              value={whole ? 'whole' : 'slide'}
              options={[
                { id: 'whole', label: s.wholeStrip },
                { id: 'slide', label: s.oneSlide },
              ]}
              onChange={(v) => {
                haptic();
                setWhole(v === 'whole');
              }}
            />
          )}
          {previewBox}
          {story && (
            <div className="safe-row">
              <button
                className={'safe-toggle' + (safeOn ? ' on' : '')}
                aria-pressed={safeOn}
                onClick={() => {
                  haptic();
                  const on = !safeOn;
                  setSafe(on ? safePreset : null);
                  saveSafe(on, safePreset);
                }}
              >
                <svg viewBox="0 0 16 24" width="13" height="20" aria-hidden>
                  <rect x="1" y="1" width="14" height="22" rx="3" fill="none" stroke="currentColor" strokeWidth="1.6" />
                  <rect x="2" y="2" width="12" height="4" fill="currentColor" opacity="0.55" />
                  <rect x="2" y="17" width="12" height="5" fill="currentColor" opacity="0.55" />
                </svg>
                {s.safeZones}
              </button>
              {safeOn && (
                <Seg<SafePreset>
                  className="safe-seg"
                  value={safePreset}
                  options={SAFE_PRESETS.map((id) => ({ id, label: id === 'story' ? s.safeStory : id === 'reels' ? s.safeReels : s.safeStatus }))}
                  onChange={(v) => {
                    haptic();
                    setSafePreset(v);
                    setSafe(v);
                    saveSafe(true, v);
                  }}
                />
              )}
            </div>
          )}
          {safeOn && <p className={'safe-hint' + (lint.length ? ' warn-on' : '')}>{lint.length ? s.safeBad : s.safeOk} {s.safeHint}</p>}
          {puzzle && (
            <Seg
              className="view-toggle"
              value={profile ? 'profile' : 'puzzle'}
              options={[
                { id: 'puzzle', label: s.puzzleView },
                { id: 'profile', label: s.profileView },
              ]}
              onChange={(v) => {
                haptic();
                setProfile(v === 'profile');
              }}
            />
          )}
          {carousel && (
            <>
              <div className={'chips-pager' + (pages > 6 ? ' many' : '')} role="group" aria-label={s.slideOf(slide + 1, pages)}>
                {Array.from({ length: pages }, (_, i) => (
                  <button
                    key={i}
                    className={'pchip' + (i === slide ? ' on' : '')}
                    aria-pressed={i === slide}
                    aria-label={s.slideChip(i + 1, pages)}
                    onClick={() => go(i)}
                  >
                    {i + 1}
                  </button>
                ))}
                {seqOn && (
                  <button className="pchip add" aria-label={s.addSlide} title={s.addSlide} disabled={!canAdd(d)} onClick={addOne}>
                    +
                  </button>
                )}
              </div>
              {seqOn && spec && (
                <div className="seq-row">
                  {onBody && (
                    <button className="secondary small-btn" disabled={!canRemove(d)} onClick={removeOne}>
                      {s.removeSlide}
                    </button>
                  )}
                  {!canAdd(d) ? (
                    <span className="seq-hint">{s.seqMax(seqRange(spec).max)}</span>
                  ) : onBody && !canRemove(d) ? (
                    <span className="seq-hint">{s.seqMin(seqRange(spec).min)}</span>
                  ) : null}
                </div>
              )}
              {undo ? (
                <div className="snack" role="status" aria-live="polite">
                  <span>{undo.label}</span>
                  <button onClick={undoNow}>{s.undo}</button>
                </div>
              ) : (
                pages > 1 && <p className="strip-hint">{s.stripHint}</p>
              )}
            </>
          )}
        </div>

        <section className="panel">
          {guide && (
            <div className={'guide' + (guideOpen ? ' open' : '')}>
              <button className="guide-toggle" onClick={() => (guideOpen ? closeGuide() : setGuideOpen(true))} aria-expanded={guideOpen}>
                <span className="guide-i" aria-hidden>
                  i
                </span>
                <span className="guide-title">{s.howTo}</span>
                <span className="guide-best">{guide.best[lang === 'hi' ? 1 : 0]}</span>
                <span className="chev" aria-hidden>
                  ⌄
                </span>
              </button>
              <div className="guide-body">
                <div className="guide-inner">
                  <ol>
                    {guide.steps.map((st, i) => (
                      <li key={i}>
                        <span className="step-n">{i + 1}</span>
                        <span>{st[lang === 'hi' ? 1 : 0]}</span>
                      </li>
                    ))}
                  </ol>
                  <button className="secondary small-btn" onClick={closeGuide}>
                    {s.gotIt}
                  </button>
                </div>
              </div>
            </div>
          )}
          <div className="tabs" role="tablist" style={{ '--tab': tabs.indexOf(tab), '--n': tabs.length } as CSSProperties}>
            <span className="tab-pill" />
            {tabs.map((k) => (
              <button
                key={k}
                role="tab"
                aria-selected={tab === k}
                className={tab === k ? 'on' : ''}
                onClick={() => {
                  if (k !== tab) haptic();
                  setTab(k);
                  setStrengthOpen(false);
                }}
              >
                {tabLabel(k)}
              </button>
            ))}
          </div>

          <div className="tab-body" key={tab + (strengthOpen ? '-s' : '')}>
            {tab === 'photos' && photosBody}
            {tab === 'layout' && layoutBody}
            {tab === 'filter' && filterBody}
            {tab === 'text' && (<div className="fields">{wordsBody}{typeBody}</div>)}
            {tab === 'colour' && colourBody}
          </div>
        </section>
      </div>

      {extras}
    </div>
  );
}

const effectLabel = (s: Strings, e: Effect) => ({ none: s.none_, outline: s.fxOutline, shadow: s.fxShadow, glow: s.fxGlow, label: s.fxLabel })[e];
const colourLabel = (s: Strings, c: TextColour) => ({ auto: s.tcAuto, white: s.tcWhite, black: s.tcBlack, accent: s.tcAccent })[c];
const motionLabel = (s: Strings, m: Motion) =>
  ({ original: s.mOriginal, typewriter: s.mTypewriter, rise: s.mRise, pop: s.mPop, fade: s.mFade, slide: s.mSlide })[m];

/** A small segmented control with a sliding pill, like the tabs. */
function Seg<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: {
  label?: string;
  value: T;
  options: { id: T; label: string }[];
  onChange: (v: T) => void;
  className?: string;
}) {
  const at = options.findIndex((o) => o.id === value);
  const i = Math.max(0, at);
  return (
    <div className={'seg-row' + (className ? ' ' + className : '')}>
      {label && <span className="seg-label">{label}</span>}
      <div className={'seg' + (at < 0 ? ' none' : '')} role="group" aria-label={label} style={{ '--n': options.length, '--i': i } as CSSProperties}>
        <span className="seg-pill" />
        {options.map((o) => (
          <button key={o.id} className={o.id === value ? 'on' : ''} aria-pressed={o.id === value} onClick={() => o.id !== value && onChange(o.id)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** A small drawing of where a layout puts its photos. Not a render: just the shapes. */
function LayoutThumb({ layout, aspect }: { layout: Layout; aspect: number }) {
  const vh = 100;
  const vw = vh * aspect;
  const inset = 1.6;
  return (
    <svg viewBox={`0 0 ${vw} ${vh}`} className="layout-svg" aria-hidden preserveAspectRatio="xMidYMid meet">
      {layout.cells.map((c, i) => {
        const w = Math.max(1, c.w * vw - inset * 2);
        const h = Math.max(1, c.h * vh - inset * 2);
        const x = c.x * vw + inset;
        const y = c.y * vh + inset;
        const rx = layout.kind === 'scatter' ? 1.5 : Math.min(5, w / 3, h / 3);
        return (
          <rect
            key={i}
            x={x}
            y={y}
            width={w}
            height={h}
            rx={rx}
            className={c.text ? 'cell text' : 'cell'}
            style={layout.accent && !c.text ? { fill: layout.accent } : undefined}
            transform={c.rot ? `rotate(${c.rot} ${x + w / 2} ${y + h / 2})` : undefined}
          />
        );
      })}
    </svg>
  );
}

/** Translucent bands where apps cover a story, and a faint outline round any text that sits in them. Preview only. */
function SafeOverlay({ preset, boxes, s }: { preset: SafePreset; boxes: { x: number; y: number; w: number; h: number; text: string }[]; s: Strings }) {
  const label = { top: s.safeTop, bottom: s.safeBottom, right: s.safeRight };
  return (
    <div className="safe-overlay" aria-hidden>
      {bandsOf(preset).map((b) => (
        <div
          key={b.id}
          className={'safe-band ' + b.id}
          style={{ left: `${b.x * 100}%`, top: `${b.y * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%` }}
        >
          <span>{label[b.id]}</span>
        </div>
      ))}
      {boxes.map((t, i) => (
        <div
          key={i}
          className="safe-text"
          style={{ left: `${(t.x / SLIDE_W) * 100}%`, top: `${(t.y / STORY_H) * 100}%`, width: `${(t.w / SLIDE_W) * 100}%`, height: `${(t.h / STORY_H) * 100}%` }}
        />
      ))}
    </div>
  );
}
