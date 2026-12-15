import { Fragment, useDeferredValue, useEffect, useMemo, useReducer, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { applyFilter, FILTERS, loadFile, PREVIEW_SIDE, resize, thumb, type FilterId } from '../engine/photo';
import { useBack } from '../platform/back';
import { defaultGrid, layoutOf, layoutSlots, suggestLayout, type GridStyle, type Layout } from '../engine/layout';
import { placeholderImg } from '../engine/placeholder';
import { PROFILE_SIZE } from '../engine/profile';
import { loadSample, onSamples, planTiers, releaseSamples, sampleImg, sampleImgs, sampleVersion, type Tier } from '../engine/samples';
import { chipFamily, chipText, COLOURS, DEFAULT_TYPE, EFFECTS, loadChipFonts, loadPack, MOTIONS, normalizeType, PACKS, packLoaded, type Effect, type Motion, type PackId, type TextColour, type TypeSel } from '../engine/typestyle';
import { onMeasured } from '../engine/quality';
import { probeSlots, verdictsOf } from '../engine/softphotos';
import { refineFaces, wouldBenefit } from '../engine/focus';
import { bandsOf, isStory, lintText, SAFE_PRESETS, type SafePreset } from '../engine/safezones';
import { designSize, isCarousel, isPuzzle, pagesOf, SLIDE_W, STORY_H, type CropBias, type Img, type Template } from '../engine/types';
import type { Lang, Strings } from '../i18n';
import { GUIDES } from '../templates/guides';
import { LiveCanvas } from './LiveCanvas';
import { useFiltered } from './useFiltered';
import { haptic } from './motion';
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
};

export function newDraft(tpl: Template): Draft {
  return {
    tpl,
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
  const ids = d.tpl.samples;
  const thumbs = sampleImgs(ids, 'thumb');
  const p = probeSlots({ template: d.tpl, photos: thumbs, text: d.text, accent: d.accent, watermark: false, grid: d.grid, type: d.type });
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
export function slotImages(d: Draft, tiers?: Tier[]): Img[] {
  const user = d.raw.some(Boolean);
  return d.raw.map((r, i) => r ?? (user ? placeholderImg(i) : sampleImg(d.tpl.samples[i % d.tpl.samples.length], tiers?.[i] ?? 'thumb')));
}

/** Lets the Save sheet open the photo picker from a tap, which the browser only allows straight from a tap. */
export const picker = { open: null as null | (() => void) };

/** Which example-copy set the text is on: one of the template's sets as it stands, or `custom` once any word was changed. */
type CopySet = 'en' | 'hinglish' | 'custom';

/**
 * The text of one example-copy set: every field's English default, with the set's own words laid over it. A look that has
 * its own words (the festive card's occasions, `Layout.text` / `Layout.hinglish`) lays them over the template's.
 */
function copyText(tpl: Template, set: 'en' | 'hinglish', look?: Layout): Record<string, string> {
  const en = { ...Object.fromEntries(tpl.fields.map((f) => [f.key, f.value])), ...look?.text };
  return set === 'en' ? en : { ...en, ...tpl.copy?.hinglish, ...look?.hinglish };
}

function copySetOf(tpl: Template, text: Record<string, string>, look?: Layout): CopySet {
  const same = (a: Record<string, string>) => tpl.fields.every((f) => (text[f.key] ?? '') === (a[f.key] ?? ''));
  return same(copyText(tpl, 'en', look)) ? 'en' : same(copyText(tpl, 'hinglish', look)) ? 'hinglish' : 'custom';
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
  const pages = carousel ? pagesOf(d.tpl, layout) : 1;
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
  const tiers = useMemo(() => (sampling ? sampleTiers(d) : d.tpl.samples.map((): Tier => 'thumb')), [sampling, d.tpl, d.grid?.layout]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (sampling) tiers.forEach((t, i) => void loadSample(d.tpl.samples[i], t));
  }, [sampling, tiers, d.tpl]);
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
  const base = useMemo(() => slotImages(d, tiers).map((i) => ({ ...i, ...resize(i.el, i.w, i.h, PREVIEW_SIDE) })), [d.raw, d.tpl, tiers, seen]); // eslint-disable-line react-hooks/exhaustive-deps
  const strength = useDeferredValue(d.strength);
  // Only the photos the layout uses are filtered; the others wait until a layout needs them.
  const { photos: filtered, look } = useFiltered(base, d.filter, strength, shown);
  // The filter chips are made only when the Filter tab is first opened, so opening a template does not pay for them.
  const filterSeenRef = useRef(false);
  /** The person's own words, kept while they try an example-copy set (see the Text tab's "Example words"). */
  const mineRef = useRef<Record<string, string> | null>(null);
  if (tab === 'filter') filterSeenRef.current = true;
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
    () => probeSlots({ template: d.tpl, photos: base, text: d.text, accent: d.accent, watermark: false, grid: d.grid, type: d.type }),
    [base, d.tpl, d.grid, d.raw], // eslint-disable-line react-hooks/exhaustive-deps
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
        ? lintText({ template: d.tpl, photos: base, text: deferredText, accent: d.accent, watermark: false, grid: d.grid, type: d.type }, safePreset)
        : [],
    [safeOn, safePreset, d.tpl, base, deferredText, d.accent, d.grid, d.type],
  );
  const softSlots = verdicts.flatMap((v, i) => (v.soft && i < shown ? [i] : []));
  const filledShown = d.raw.slice(0, shown).filter(Boolean).length;
  // Photos in slots the layout does not show are kept, in case the user switches back.
  const cap = d.grid?.auto ? d.tpl.slots : shown;
  const pickSide = d.tpl.slots >= 6 ? 1536 : PREVIEW_SIDE;

  async function addMany(files: File[]) {
    if (!files.length) return;
    const list = files.slice(0, cap);
    // Which slots these photos will land in, so only those shimmer.
    const empty = d.raw.map((r, i) => (r || i >= cap ? -1 : i)).filter((i) => i >= 0);
    const targets = [...empty, ...d.raw.map((_, i) => i).filter((i) => i < cap)].slice(0, list.length);
    setBusy(targets);
    setLoadError(false);
    try {
      // A photo that fails to open is skipped; the rest still go in.
      const imgs = await Promise.all(list.map((f) => loadFile(f, pickSide).catch(() => null)));
      if (imgs.some((i) => !i)) setLoadError(true);
      set((x) => {
        const raw = [...x.raw];
        const crop = [...(x.crop ?? [])];
        targets.forEach((slot, k) => {
          const img = imgs[k];
          if (img) {
            raw[slot] = img;
            crop[slot] = 'auto';
          }
        });
        return applyAuto({ ...x, raw, crop });
      });
    } finally {
      setBusy([]);
    }
  }

  async function replaceOne(files: File[]) {
    const f = files[0];
    if (!f) return;
    const i = slotRef.current;
    setBusy([i]);
    setLoadError(false);
    try {
      const img = await loadFile(f, pickSide).catch(() => null);
      if (!img) {
        setLoadError(true);
        return;
      }
      set((x) => {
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

  function swap(i: number) {
    haptic();
    const j = (i + 1) % shown;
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
          <div
            className={'preview' + (carousel ? ' carousel strip' : '') + (puzzle ? ' puzzle' : '')}
            style={{ '--ar': frameAr } as CSSProperties}
            onContextMenu={(e) => e.preventDefault()}
          >
            <LiveCanvas
              key={profile ? 'profile' : 'plain'}
              className="preview-canvas"
              vtName={`card-${d.tpl.id}`}
              holdIntro
              maxDpr={3}
              replayKey={d.tpl.id + ':' + d.type.motion}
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
              onTapSlot={openSlot}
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
              }}
            />
            <span className={'badge' + (holding && d.filter !== 'original' ? ' show' : '')}>Original</span>
            {sampling && <span className="sample-chip">{s.sampleChip}</span>}
            {safeOn && <SafeOverlay preset={safePreset} boxes={lint} s={s} />}
          </div>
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
              <div className="chips-pager" role="group" aria-label={s.slideOf(slide + 1, pages)}>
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
              </div>
              {pages > 1 && <p className="strip-hint">{s.stripHint}</p>}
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
            {tab === 'photos' && (
              <>
                <div className="slots">
                  {slotImages(d, tiers)
                    .slice(0, shown)
                    .map((img, i) => {
                      // Only a photo the person picked has faces to look at, so only it gets a crop choice.
                      const real = !!d.raw[i]?.info;
                      return (
                        <div className={'slot' + (real ? ' real' : '')} key={i} style={{ '--i': i } as CSSProperties}>
                          <div className="slot-thumb">
                            <button
                              className={'slot-btn' + (busy.includes(i) ? ' loading' : '')}
                              onClick={() => {
                                slotRef.current = i;
                                oneRef.current?.click();
                              }}
                            >
                              <Thumb img={img} ver={seen} className="slot-img" />
                              <span className="slot-n">{i + 1}</span>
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
                          {d.raw.length > 1 && (d.raw[i] || d.raw[(i + 1) % shown]) && (
                            <button className="swap" onClick={() => swap(i)} aria-label={s.swap} title={s.swap}>
                              ⇄
                            </button>
                          )}
                        </div>
                      );
                    })}
                </div>
                <button className="primary wide" onClick={() => multiRef.current?.click()}>
                  {s.addPhotos(cap)}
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
            )}

            {tab === 'layout' && d.grid && d.tpl.layouts && (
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
            )}

            {tab === 'filter' &&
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
              ))}

            {tab === 'text' && (
              <div className="fields">
                {d.tpl.copy?.hinglish && (
                  <div className="copyset">
                    <Seg<CopySet>
                      label={s.exampleCopy}
                      value={copySetOf(d.tpl, d.text, layout)}
                      options={[
                        { id: 'en', label: s.copyEn },
                        { id: 'hinglish', label: s.copyHinglish },
                        // The person's own words get a button of their own once they exist, so a tap on English or Hinglish never loses them.
                        ...(copySetOf(d.tpl, d.text, layout) === 'custom' || mineRef.current ? [{ id: 'custom' as const, label: s.copyMine }] : []),
                      ]}
                      onChange={(v) => {
                        haptic();
                        const was = copySetOf(d.tpl, d.text, layout);
                        if (v === was) return;
                        if (was === 'custom') mineRef.current = d.text;
                        const mine = mineRef.current;
                        if (v === 'custom') {
                          if (mine) set((x) => ({ ...x, text: mine }));
                        } else set((x) => ({ ...x, text: copyText(x.tpl, v, layoutOf(x.tpl, x.grid?.layout)) }));
                      }}
                    />
                    <p className="hint">{s.copyHint}</p>
                  </div>
                )}
                {d.tpl.fields.map((f, i) => (
                  <Fragment key={f.key}>
                    {f.group && <div className="fgroup">{lang === 'hi' ? f.group[1] : f.group[0]}</div>}
                    <label className="field" style={{ '--i': i } as CSSProperties}>
                      <span>{lang === 'hi' ? f.labelHi : f.label}</span>
                      {f.multiline ? (
                        <textarea
                          rows={2}
                          value={d.text[f.key] ?? ''}
                          maxLength={90}
                          placeholder={f.placeholder}
                          onChange={(e) => set((x) => ({ ...x, text: { ...x.text, [f.key]: e.target.value.replace(/\n/g, ' ') } }))}
                        />
                      ) : (
                        <input
                          value={d.text[f.key] ?? ''}
                          maxLength={40}
                          placeholder={f.placeholder}
                          autoCapitalize={f.placeholder?.startsWith('@') ? 'none' : undefined}
                          onChange={(e) => set((x) => ({ ...x, text: { ...x.text, [f.key]: e.target.value } }))}
                        />
                      )}
                    </label>
                  </Fragment>
                ))}
                <p className="hint">
                  {s.textHint}{' '}
                  <button
                    className="link"
                    onClick={() => {
                      mineRef.current = null;
                      set((x) => ({ ...x, text: copyText(x.tpl, 'en', layoutOf(x.tpl, x.grid?.layout)) }));
                    }}
                  >
                    {s.reset}
                  </button>
                </p>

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
                <p className="hint">{s.typeHint}</p>
              </div>
            )}

            {tab === 'colour' && (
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
            )}
          </div>
        </section>
      </div>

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
