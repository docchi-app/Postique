import { withCrop } from '../engine/crop';
import { GOTO, type Goto } from '../creator/missing';
import { slotFixed } from '../engine/luma';
import { Fragment, startTransition, useDeferredValue, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState, useSyncExternalStore, type CSSProperties, useId } from 'react';
import { applyFilter, FILTERS, loadFile, loadFiles, PREVIEW_SIDE, resize, thumb, type FilterId } from '../engine/photo';
import { useBack } from '../platform/back';
import { defaultGrid, layoutOf, layoutSlots, suggestLayout, type GridStyle, type Layout } from '../engine/layout';
import { placeholderImg } from '../engine/placeholder';
import { PROFILE_SIZE } from '../engine/profile';
import { loadSample, onSamples, planTiers, releaseSamples, sampleImg, sampleImgs, sampleVersion, type Tier } from '../engine/samples';
import { fitRuns, shrinkLog, wordCuts } from '../templates/wave0/kit';
import { chipFamily, chipText, COLOURS, DEFAULT_TYPE, EFFECTS, loadChipFonts, loadPack, MOTIONS, normalizeType, PACKS, packLoaded, packOf, type Effect, type Motion, type PackId, type TextColour, type TypeSel } from '../engine/typestyle';
import { onMeasured } from '../engine/quality';
import { probeSlots, verdictsOf } from '../engine/softphotos';
import { refineFaces, wantsFaces } from '../engine/focus';
import { bandsOf, isStory, lintText, SAFE_PRESETS, textBoxes, type SafePreset } from '../engine/safezones';
import { stripViewOf } from '../engine/strip';
import { slotBoxes } from '../engine/luma';
import './editor-v2.css';
import { designSize, isCarousel, isPuzzle, SLIDE_H, SLIDE_W, STORY_H, type CropBias, type CropPick, type Img, type Pan, type SeqSlide, type Template } from '../engine/types';
import { inputPages, STILL_TIME } from '../engine/render';
import { type CountWarn, countWarnings, defaultSeq, groundAt, seqFields, seqRange, slideList, slidesOf, slotMap, slideOfKey } from '../engine/seq';
import { addSlide, canAdd, canRemove, countedSpots, draftSamples, emptySpots, growFor, maxSlots, placeSpare, removeSlide, setOf, type Spare } from './seqEdit';
import { hold, sameEdits, settle } from './draftEdits';
import { draftInput } from './draftInput';
import { photoSlides } from './photoSlides';
import { samePage, savedView } from './savedPhotos';
import { copyText } from '../engine/examples';
import { useExampleWords } from './ExampleWords';
import { boundsOf, canPlace, carryPlaces, clampBox, clampTurned, fieldOfKey, hasRows, hasSides, isLockedNow, isOnPrint, liesOnWords, linedUp, placeAt, placedBox, placeLayout, placeOf, pulled, resized, roomAlong, sizeNow, sizeRange, slidesOfKey, snapBox, snapTurn, turnBy, turned, unturn, widthRange, withPlace, wordAt, wordBoxes, type Box, type Edit, type Placed, type WordBox as Words } from '../engine/placed';
import { useHistory } from './history';
import type { Lang, Strings } from '../i18n';
import { GUIDES } from '../templates/guides';
import { RETIRED_LOOKS, RETIRED_LOOK_WORDS } from '../templates/retired';
import { holdDraw, LiveCanvas } from './LiveCanvas';
import { makeWordStore, WordBox, WordHandles, type Handle, type WordDrag, type WordPinch, type HandFingers } from './WordBox';
import { rowSide, WordTools } from './WordTools';
import { Preview } from './Preview';
import { useFiltered } from './useFiltered';
import { useScrollLock } from './useScrollLock';
import { haptic, reducedMotion, settled } from './motion';
import { arriving } from '../brand/arrive';
import { toast } from '../platform/toast';
import { sameEdit } from '../engine/placed';
import { useAgain } from './useAgain';
import { templateName } from '../drafts/store';
import type { LineRow } from '../engine/design/line';
import { Thumb } from './Thumb';
import { refreshDateCopy } from '../templates/datecopy';
import { ReelPanel } from './reels/ReelPanel';
import { DEFAULT_REEL, reelOf, reelSeconds, type ReelChoice } from './reels/reel';
import { REEL_STRINGS } from './reels/strings';
import { MusicPanel } from './reels/MusicPanel';
import { beatSourceFor, lengthFits } from './reels/reel';
import { snapStart } from './reels/SectionPicker';
import { useReelMusic } from './reels/useMusic';
import { reelClock, useReelSound } from './reels/useSound';
import { unlock as unlockAudio } from '../music/player';
import { AddMusicSheet } from '../music/ui/AddMusicSheet';
import { takePendingReel } from '../music/handoff';
import { getSong } from '../music/songs';
import { suggestVibes } from '../music/suggest';
import { MUSIC_REEL_STRINGS } from '../music/strings-reel';
import type { BeatSource, ReelLen as ReelLenT } from '../engine/beat/types';
import type { ReelMusic, Song } from '../music/types';
import { inputTiming } from '../engine/render';
import { takesEnter } from '../engine/enter';
import { creatorDraw, liveKit } from '../creator/live';
import type { CreatorState, Fmt } from '../creator/contract';
import { JOBS } from '../creator/jobs';
import { switchCreatorFmt } from '../creator/panels/format';
import { PreviewChips } from '../creator/chips';
import { MotionPlay } from '../creator/MotionPlay';
import { LOOK_STR } from '../creator/strings-b';
import { openLookSub } from '../creator/panels/look';
import { isOptional, isShown, ItemChips, PhraseChips, ShowToggle, TextOptions } from '../creator/panels/words';
import { crItems, docOf, onePhotoSet, shownItems, ownPhotosOnly, setCrItem, useCrItem, wordHidden, wordItems } from '../creator/panels/model';
import { creatorR1 } from './shellFlags';
import { creatorToolIds, creatorTools, crHint, hasVideo, wordsMeter } from '../creator/tools';
import { motionPlan } from '../engine/export';
import { strengthOf } from '../engine/trans/auto';
import { kitStore } from '../creator/kitStore';
import { ctaFor } from '../creator/cta';
import { WhatIsIt } from '../creator/share/WhatIsIt';
import { loadCreatorFonts } from '../creator/fonts';

/** Creator Recent: each picked file once (picking the same one again must not stack copies). */
/** A new photo's crop. A chat screenshot keeps the top of the chat (the praise), under the header the engine always cuts. */
/** A dragged photo has no named crop: no choice shows as picked. */
const pickOf = (c: CropPick | undefined) => (c === undefined ? 'auto' : typeof c === 'string' ? c : ('' as CropBias));
const freshCrop = (d: Draft): CropBias => (d.creator?.job === 'cr-love' ? 'top' : 'auto');

/** Runs `go` when the phone is idle and the way into the editor is over (mounting the panels under it held the picture up for a second on a slow phone). Returns the cancel. */
function whenIdle(go: () => void, timeout: number, fallback: number) {
  const w = window as unknown as { requestIdleCallback?: (f: () => void, o: { timeout: number }) => number; cancelIdleCallback?: (n: number) => void };
  let off = false;
  let id = 0;
  void settled().then(() => {
    if (!off) id = w.requestIdleCallback ? w.requestIdleCallback(go, { timeout }) : window.setTimeout(go, fallback);
  });
  return () => {
    off = true;
    if (w.cancelIdleCallback) w.cancelIdleCallback(id);
    else clearTimeout(id);
  };
}

const remembered = new Set<string>();
function rememberCreatorPhotos(files: File[]) {
  const fresh = files.filter((f) => {
    const k = `${f.name}|${f.size}|${f.lastModified}`;
    return !remembered.has(k) && !!remembered.add(k);
  });
  if (!fresh.length) return;
  // addPhotos decodes and re-encodes each photo (2048 px, JPEG): off the tap, when the main thread is idle (never on the way into the editor).
  const w = window as unknown as { requestIdleCallback?: (f: () => void, o: { timeout: number }) => number };
  const go = () => void kitStore.addPhotos(fresh, 'creator').catch(() => []);
  if (w.requestIdleCallback) w.requestIdleCallback(go, { timeout: 4000 });
  else setTimeout(go, 1500);
}

/** A Creator Reel holds a spot for every item it could take: only its fewest items' spots must be filled ("2 of 2", not "2 of 6"). */
function mustFill(d: Draft, shown: number, filled: number): number {
  const doc = d.creator && !d.tpl.seq ? docOf(d) : undefined;
  return doc ? Math.min(shown, Math.max(filled, (doc.items.fixed ?? 0) + doc.items.min * (doc.items.photo === 2 ? 2 : 1))) : shown;
}

/** The words' text box that has the focus. */
const typingBox = () => {
  const a = document.activeElement as HTMLElement | null;
  return a?.dataset.key && a.closest('.v2') ? a : null;
};

/** The Words boxes in order. Creator: the item's own words first (name, price), and no order title or steps until the post has that slide. */
function wordFields(d: Draft) {
  const all = fieldsOf(d);
  if (!d.creator) return all;
  const noOrder = !!d.tpl.seq && !(d.tpl.seq.tailBox?.(d.text) ?? d.tpl.seq.tail.length);
  const own = (k: string) => k.includes('.') || k === 'name' || k === 'price';
  const kept = all.filter((f) => !(noOrder && /^(ot|o\ds?)$/.test(f.key)));
  const list = [...kept.filter((f) => own(f.key)), ...kept.filter((f) => !own(f.key))];
  // a festival post is its greeting: that box comes first
  return d.creator.job === 'cr-fest' ? [...list.filter((f) => f.key === 'greet'), ...list.filter((f) => f.key !== 'greet')] : list;
}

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
  crop: CropPick[];
  /** Variable-slide carousels: the body slides (id + variant, fixed when the slide was made). `raw` and `crop` follow the slot order of `slotMap`. */
  seq?: SeqSlide[];
  /** Photos of slides the person removed, kept so none is lost: "Not in your post" in the Photos tab. Never saved. */
  spare?: Spare[];
  /** Beat templates (Reels): the length and the transition. Saved with the draft (codec.ts, `reel: { v: 1, len, tr }`). */
  reel?: ReelChoice;
  /** Creator posts (Creator R1, flag `creatorR1()`): which job, format and Look this draft is. The kit is never copied in: draws read the live kit (creator/live.ts). */
  creator?: CreatorState;
  /** Where the person dragged the words (engine/placed.ts), per layout and field. Missing while everything is at its own place. */
  edit?: Edit;
  /** Posts begun with "Start with your photos" only: all their photos in the order they were picked, later ones at the end (kept so by `settle`). Saved. */
  pick?: File[];
  /** With `pick`: the slots whose photo the person placed (dragged, zoomed, swapped, replaced, put there), lowest first. Saved. */
  held?: number[];
  /** With `pick`: the line under the strip, its row and number (line.ts). Not saved. */
  line?: { row: number; n: number; late?: number; out?: number };
  /** With `pick`: where "Arrange again" is: its last attempt, and the orders shown since the design opened, the first one first. Not saved. */
  again?: { k: number; shown: number[][]; line?: { row: number; n: number; late?: number; out?: number } };
};

export function newDraft(tpl: Template): Draft {
  // Words that follow the date are worked out now and stay as they are for as long as this draft is open (see datecopy.ts).
  refreshDateCopy();
  // A new draft that did not start from a song never opens on the Music tool, even if an earlier song-first open was dropped by Back.
  musicFirst = null;
  return {
    tpl,
    seq: tpl.seq ? defaultSeq(tpl.seq) : undefined,
    raw: Array(tpl.slots + (tpl.seq?.ground ? 1 : 0)).fill(null),
    filter: 'original',
    strength: 70,
    text: Object.fromEntries(tpl.fields.map((f) => [f.key, f.value])),
    accent: tpl.accents[0],
    watermark: true,
    grid: defaultGrid(tpl),
    type: { ...DEFAULT_TYPE, pack: tpl.typeDefault ?? 'original' },
    crop: Array(tpl.slots + (tpl.seq?.ground ? 1 : 0)).fill('auto'),
    reel: tpl.beat ? { ...DEFAULT_REEL, ...pendingReel(tpl.id) } : undefined,
  };
}

/**
 * The Music tool opens first on a Reel that started from a song (Templates for this song, music R1 W3). It is the song object of that one new draft,
 * not a plain flag: an open that Back drops before the editor shows must not make the next Reel (from Home, or a reopened draft) open on Music.
 */
let musicFirst: object | null = null;
/** A Reel that starts from a song (handoff.ts) begins with its length and music. Only a NEW draft asks; a reopened draft never does. */
function pendingReel(tplId: string): Partial<ReelChoice> {
  const p = takePendingReel(tplId);
  if (!p) return {};
  const music = { ...p.music };
  musicFirst = music;
  return { len: p.len, music };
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
  const p = probeSlots({ ...draftInput(d, true), photos: thumbs, watermark: false });
  const out = planTiers(ids, p.scale.map((k, i) => k * thumbs[i].w * Math.max(1, thumbs[i].h / thumbs[i].w)));
  tiersOf.set(d, out);
  return out;
}

/** A draft saved before type styles existed has no `type`; this fills it in. */
export function withType(d: Omit<Draft, 'type' | 'crop'> & { type?: Partial<TypeSel> | null; crop?: CropPick[] }): Draft {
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
  if (id === d.grid.layout) return d;
  const edit = carryPlaces(d.edit, placeLayout(d), id);
  return { ...d, grid: { ...d.grid, layout: id }, ...(edit ? { edit } : {}) };
}

/**
 * The picture each slot shows: the person's photo; a sample photo until they add their first one; after that an
 * empty spot (the grey "+"). `tiers` says which size of sample to use per slot (small ones are fine for small spots).
 */
export function slotImages(d: Draft, tiers?: Tier[], samples = draftSamples(d)): Img[] {
  const user = d.raw.some(Boolean) || ownPhotosOnly(d.creator?.job);
  return d.raw.map((r, i) => r ?? (user ? placeholderImg(i) : sampleImg(samples[i % samples.length], tiers?.[i] ?? 'thumb')));
}

/** Lets the Save sheet open the photo picker from a tap, which the browser only allows straight from a tap. */
export const picker = { open: null as null | (() => void) };

/** Which example-copy set the text is on: one of the template's sets as it stands, or `custom` once any word was changed. */
type CopySet = 'en' | 'hinglish' | 'custom';

/** The most letters a field's box takes. */
const maxOf = (f: { multiline?: boolean }) => (f.multiline ? 90 : 40);

/** Every field of the post, in reading order: the template's own, or for a variable-slide carousel the ones its slides have. */
const fieldsOf = (d: Draft) => (d.tpl.seq && d.seq ? seqFields(d.tpl, d.seq) : d.tpl.fields);

/** The words the person typed (not the design's own, in either set), or null when none is typed, moved or resized. */
function typedWords(d: Draft): Record<string, string> | null {
  const sets = (['en', 'hinglish'] as const).map((x) => copyText(d.tpl, x, layoutOf(d.tpl, d.grid?.layout), d.seq));
  const own = Object.fromEntries(fieldsOf(d).filter((f) => sets.every((x) => (d.text[f.key] ?? '') !== (x[f.key] ?? ''))).map((f) => [f.key, d.text[f.key] ?? '']));
  return Object.keys(own).length || !sameEdit(d.edit, undefined) ? own : null;
}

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
type Tool = 'items' | 'photos' | 'music' | 'words' | 'look' | 'colour' | 'type';
type Sub = 'layout' | 'filter' | 'colour' | 'type' | 'reel';
const TOOLS: Tool[] = ['photos', 'words', 'look', 'colour', 'type'];
/** A Reel has the Music tool, second (Photos · Music · Look · Words · Colour · Type). */
const REEL_TOOLS: Tool[] = ['photos', 'music', 'look', 'words', 'colour', 'type'];
/** A Personal design's tools. Colour is left out when the design offers only one. */
const wordy = (tpl: Draft['tpl']) => tpl.fields.length > 0;
/** The tools of a template. A design without a single word (D-127) has no Words and no Type. */
const ownTools = (tpl: Draft['tpl']): Tool[] =>
  (tpl.beat ? REEL_TOOLS : TOOLS).filter((t) => (t !== 'colour' || tpl.accents.length > 1) && ((t !== 'words' && t !== 'type') || wordy(tpl)));

/** Editor strings (English | Hindi). */
export const V2S = {
  en: {
    tool: { items: 'Items', photos: 'Photos', music: 'Music', words: 'Words', look: 'Look', colour: 'Colour', type: 'Type' } as Record<Tool, string>,
    preview: 'Preview',
    close: 'Close',
    saveToPhone: 'Save to phone',
    share: 'Share',
    frameClean: 'Plain',
    saving: 'Saving…',
    saved: 'Saved',
    notSaved: 'Not saved',
    notSavedQuota: 'Your phone is out of space, so this post could not be saved.',
    notSavedOther: 'This post could not be saved on this phone.',
    freeSpace: 'Free up space',
    add: 'Add',
    replace: 'Replace',
    resize: 'Resize panel',
    replay: 'Replay',
    spare: (n: number) => `${n} spare`,
    tileFull: 'Full',
    postFull: 'Post is full. Tap a photo, then Replace.',
    leftOut: (n: number) => `Post is full: ${n} left out.`,
    keptSpare: (n: number) => `${n} did not fit: kept as spare.`,
    spareAndOut: (k: number, n: number) => `${k} kept as spare, ${n} left out.`,
    rmEnds: "The cover and the last slide can't be removed",
    prev: 'Previous box',
    next: 'Next box',
    tools: 'Tools',
    how: 'How to use',
    crop: 'Crop',
    putBack: 'Put back',
    noMove: 'This design places the photo itself',
    back: 'Back',
    howGot: 'Got it',
    lineOf: (n: number, m: number) => `Line ${n} of ${m}`,
    cut: 'Too long: end is cut off',
    smaller: 'Made smaller to fit',
    full: (n: number) => `No more room: ${n} letters at most`,
    howBest: 'Works best with',
    howGeneric: ['Add your photos: tap Photos, then Add.', 'Tap a word on the card to type your own.', 'Try a look, then Preview to save.'],
    coachA: 'Tap a photo or a word on the card to change it.',
    coachPhoto: 'Tap a photo on the card to change it.',
    more: 'More room',
    less: 'Less room',
    allPhotosOpen: 'All photos',
    moveL: 'Move earlier',
    moveR: 'Move later',
    remove: 'Remove',
    removed: 'Photo removed',
    place: 'Tap a spare to place it',
    notInPost: 'Not in your post',
    add2: 'Add photos',
    sampleOnly: 'Sample picture. Add yours to crop or move.',
    previewAs: 'Preview as',
    view: 'View',
    fmtStatus: 'Status 9:16',
    fmtPost: 'Post 4:5',
    fmtReel: 'Reel 9:16',
    safeZones: 'Safe zones',
  },
  hi: {
    tool: { items: 'आइटम', music: 'संगीत', photos: 'फ़ोटो', words: 'शब्द', look: 'लुक', colour: 'रंग', type: 'फ़ॉन्ट' } as Record<Tool, string>,
    preview: 'प्रीव्यू',
    close: 'बंद करें',
    saveToPhone: 'फ़ोन में सेव करें',
    share: 'शेयर करें',
    frameClean: 'सादा',
    saving: 'सेव हो रहा है…',
    saved: 'सेव हुआ',
    notSaved: 'सेव नहीं हुआ',
    notSavedQuota: 'फ़ोन में जगह नहीं है, इसलिए यह पोस्ट सेव नहीं हो सकी।',
    notSavedOther: 'यह पोस्ट इस फ़ोन में सेव नहीं हो सकी।',
    freeSpace: 'जगह खाली करें',
    add: 'जोड़ें',
    replace: 'बदलें',
    resize: 'पैनल का आकार',
    replay: 'फिर चलाएँ',
    spare: (n: number) => `${n} अलग`,
    tileFull: 'भर गई',
    postFull: 'पोस्ट भरी है। फ़ोटो पर टैप करें, फिर ‘बदलें’।',
    leftOut: (n: number) => `पोस्ट भर गई: ${n} फ़ोटो छूट गईं।`,
    keptSpare: (n: number) => `${n} फ़ोटो जगह न होने से अलग रखीं।`,
    spareAndOut: (k: number, n: number) => `${k} अलग रखीं, ${n} छूट गईं।`,
    rmEnds: 'पहली और आख़िरी स्लाइड हटाई नहीं जा सकतीं',
    prev: 'पिछला बॉक्स',
    next: 'अगला बॉक्स',
    tools: 'औज़ार',
    how: 'कैसे इस्तेमाल करें',
    crop: 'क्रॉप',
    putBack: 'वापस रखें',
    noMove: 'इस डिज़ाइन में फ़ोटो की जगह तय है',
    back: 'वापस',
    howGot: 'समझ गया',
    lineOf: (n: number, m: number) => `पंक्ति ${n} / ${m}`,
    cut: 'बहुत लंबा: आख़िरी हिस्सा कटा',
    smaller: 'बिठाने के लिए छोटा किया',
    full: (n: number) => `जगह पूरी: ज़्यादा से ज़्यादा ${n} अक्षर`,
    howBest: 'इनके लिए सबसे अच्छा',
    howGeneric: ['फ़ोटो जोड़ने के लिए फ़ोटो खोलें, फिर जोड़ें।', 'अपने शब्द लिखने के लिए कार्ड पर शब्द पर टैप करें।', 'एक लुक चुनें, फिर प्रीव्यू में सेव करें।'],
    coachA: 'कार्ड पर फ़ोटो या शब्द पर टैप करके बदलें।',
    coachPhoto: 'कार्ड पर फ़ोटो पर टैप करके बदलें।',
    more: 'ज़्यादा जगह',
    less: 'कम जगह',
    allPhotosOpen: 'सभी फ़ोटो',
    moveL: 'पहले करें',
    moveR: 'बाद में करें',
    remove: 'हटाएँ',
    removed: 'फ़ोटो हटाई गई',
    place: 'अलग फ़ोटो पर टैप करके लगाएँ',
    notInPost: 'पोस्ट में नहीं है',
    add2: 'फ़ोटो जोड़ें',
    sampleOnly: 'नमूना तस्वीर। क्रॉप या जगह बदलने के लिए अपनी जोड़ें।',
    previewAs: 'ऐसे देखें',
    view: 'देखें',
    fmtStatus: 'स्टेटस 9:16',
    fmtPost: 'पोस्ट 4:5',
    fmtReel: 'रील 9:16',
    safeZones: 'सेफ़ ज़ोन',
  },
};

const ICO: Record<string, string> = {
  music: 'M9 18V6l11-2v12M9 18a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM20 16a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z',
  items: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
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
  onExport: (mode: 'save' | 'share') => void;
  /** Changes when the Save sheet asks to look at the photos again. */
  reviewKey?: number;
  /** Autosave state, driven by App (feat/drafts). 'idle' shows nothing. */
  saveStatus?: 'idle' | 'saving' | 'saved' | 'error';
  saveError?: 'quota' | 'unavailable';
  /** "Free up space" on the Not saved note. */
  onFreeSpace?: () => void;
  /** The editor's own state (tool, slide, sheet), debounced 500 ms. App keeps it opaque in the draft. */
  onUi?: (ui: EditorUi) => void;
  initialUi?: EditorUi;
  /** Just made from the person's photos: the picture is there at once, its intro plays when they ask for it. */
  fromPhotos?: boolean;
};

/** The 8 px under the picture plus the 8 px above the stage (.v2-fit): editor-v2.css adds the same 16 back in --a-floor. */
const STAGE_PAD = 16;
/** A type pack's own face (the chip font, which has Latin and Devanagari), for the chips and for the words input. */
const packFace = (p: (typeof PACKS)[number]): CSSProperties =>
  p.id === 'original'
    ? { fontFamily: 'Anton, "Anek Devanagari", sans-serif', fontWeight: 400 }
    : { fontFamily: `"${chipFamily(p.id)}", Anton, "Anek Devanagari", sans-serif`, fontWeight: p.chip.weight, fontStyle: p.chip.italic ? 'italic' : 'normal' };
export type EditorUi = { tool?: string; slide?: number; detent?: 'closed' | 'half' | 'full' };

/**
 * The editor's header and tools while a tapped template still opens (src/brand/arrive.tsx): only the arrow works, the rest shows what is coming.
 * `d` is missing for a draft that is still being read: then a Creator post shows no tools yet.
 */
export function OpeningShell({ tpl, d, s, lang, onBack }: { tpl: Draft['tpl']; d?: Draft; s: Strings; lang: Lang; onBack: () => void }) {
  const t2 = V2S[lang];
  const name = templateName(tpl.id, lang === 'hi', tpl.design?.isPlain).replace(/ \((post|Reel)\)$/, '');
  const tools = d?.creator ? creatorToolIds(d) : tpl.id.startsWith('cr-') ? [] : ownTools(tpl);
  return (
    <>
      <div className="arv-top">
        <button className="arv-back" onClick={onBack} aria-label={s.back}>
          ←
        </button>
        {/* As in the editor's header: the line under the name and the buttons beside it keep their room, so the name does not move when it takes over. */}
        <span className="arv-name">
          <b className={name.length > 18 ? 'long' : undefined}>{name}</b>
        </span>
        <span className="arv-hist" />
        <span className="arv-how" />
        <span className="arv-replay" />
        <span className="arv-pill" aria-hidden>
          {(d && creatorR1() && ctaFor(d, lang === 'hi')?.label) || t2.preview}
        </span>
      </div>
      <div className="arv-tools" aria-hidden>
        {tools.map((t, i) => (
          <span key={t} className={i ? undefined : 'on'}>
            <i>
              <Ico n={t} />
            </i>
            {t2.tool[t]}
          </span>
        ))}
      </div>
    </>
  );
}

export function Editor({ fromPhotos, d, set: setRaw, s, lang, onBack, onExport, reviewKey, saveStatus = 'idle', saveError, onFreeSpace, onUi, initialUi }: Props) {
  const wordId = useId();
  // The editor is a pinned full-screen layer: the page under it (Home) is not drawn, and nothing may scroll it back in.
  useScrollLock();
  // Every change of a post begun with photos goes through `settle`; any other post is not touched by it.
  const set: Props['set'] = (fn) => setRaw((x) => settle(x, fn(x)));
  const [tab, setTab] = useState<Tab>('photos');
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
  // S3.4: Plain is on at every open: whether a preview is on is never saved, only the preset last used.
  const [safe, setSafe] = useState<SafePreset | null>(null);
  const [safePreset, setSafePreset] = useState<SafePreset>(() => {
    try {
      const v = localStorage.getItem('postique.safe.preset');
      return SAFE_PRESETS.includes(v as SafePreset) ? (v as SafePreset) : 'story';
    } catch {
      return 'story';
    }
  });
  const saveSafe = (_on: boolean, preset: SafePreset) => {
    try {
      localStorage.setItem('postique.safe.preset', preset);
    } catch {
      // Private window: the choice just is not remembered.
    }
  };
  const [slide, setSlide] = useState(() => (typeof initialUi?.slide === 'number' && initialUi.slide >= 0 ? Math.floor(initialUi.slide) : 0));
  // Phones start on one large slide; wide screens have room for the whole strip.
  const [whole, setWhole] = useState(() => window.matchMedia?.('(min-width: 900px)').matches ?? false);
  const guide = GUIDES[d.tpl.id];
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
  /** The look this draft was opened with: offered here even when it is retired. */
  const openedLook = useRef(d.grid?.layout);
  const lookOffered = (id: string) => !RETIRED_LOOKS.has(id) || id === openedLook.current;
  const looks = d.tpl.layouts?.filter((l) => lookOffered(l.id));
  const pages = carousel ? inputPages({ template: d.tpl, grid: d.grid, seq: d.seq, text: d.text }) : 1;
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
  const sampling = userCount === 0 && !ownPhotosOnly(d.creator?.job);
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
  // The same pictures (a chat's cut changed, not the photo): keep the resized and filtered copies, so the preview never flashes.
  const picsRef = useRef(d.raw);
  if (d.raw.length !== picsRef.current.length || d.raw.some((r, i) => r?.el !== picsRef.current[i]?.el)) picsRef.current = d.raw;
  const pics = picsRef.current;
  const base = useMemo(() => slotImages(d, tiers, samples).map((i) => ({ ...i, ...resize(i.el, i.w, i.h, 1280) })), [pics, d.tpl, d.seq, tiers, seen]); // eslint-disable-line react-hooks/exhaustive-deps
  const strength = useDeferredValue(d.strength);
  // Only the photos the layout uses are filtered; the others wait until a layout needs them.
  const { photos: filtered, look } = useFiltered(base, d.filter, strength, shown);
  // The filter chips are made only when the Filter tab is first opened, so opening a template does not pay for them.
  const filterSeenRef = useRef(false);
  /** The person's own words, kept while they try an example-copy set (see the Text tab's "Example words"). */
  const mineRef = useRef<Record<string, string> | null>(null);
  if (tab === 'filter' || warm) filterSeenRef.current = true;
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
    const pick = (im: Img, i: number) => {
      const c = withCrop(im, d.crop?.[i]);
      return c.cut === d.raw[i]?.cut && c.covers === d.raw[i]?.covers ? c : { ...c, cut: d.raw[i]?.cut, covers: d.raw[i]?.covers };
    };
    return userCount > 0 || ownPhotosOnly(d.creator?.job) ? src.map((im, i) => (d.raw[i] ? pick(im, i) : placeholderImg(i))) : src;
  }, [holding, base, filtered, userCount, d.raw, d.crop]);
  // The dry run is slow next to a drag: it looks again once the finger has lifted.
  const [panning, setPanning] = useState(false);
  const cropSeen = useRef(d.crop);
  if (!panning) cropSeen.current = d.crop;
  const settledCrop = cropSeen.current;
  // Which photos may look soft where they sit, found by a quick dry run of the template (not the live canvas).
  // Sharpness arrives a moment after the photo (it is measured in a worker), so look again when it does.
  const [measured, bumpMeasured] = useReducer((n: number) => n + 1, 0);
  useEffect(() => onMeasured(bumpMeasured), []);
  const probed = useMemo(
    () => probeSlots({ ...draftInput(d, true), photos: base.map((im, i) => withCrop(im, d.crop?.[i])), watermark: false }),
    [base, d.tpl, d.grid, d.raw, d.seq, d.creator, settledCrop], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const verdicts = useMemo(() => verdictsOf(probed, d.raw), [probed, d.raw, measured]);
  // Without a browser face finder, the bigger one is downloaded (about 2 MB) only when a photo would gain from it:
  // a portrait or square photo whose spot crops away a good part of its height. It starts once the browser is idle.
  useEffect(() => {
    d.raw.forEach((r, i) => {
      if (r?.info && i < shown && wantsFaces(d.tpl, r.info, probed.vcrop[i] ?? 0)) refineFaces(r.info, r);
    });
  }, [probed, d.raw, shown, measured]);
  const story = isStory({ template: d.tpl });
  const safeOn = story && safe !== null;
  // Text that sits under the apps' buttons, found by a dry run at the moment stills are taken.
  const deferredText = useDeferredValue(d.text);
  const lint = useMemo(
    () =>
      safeOn
        ? lintText({ ...draftInput(d, true), photos: base, text: deferredText, watermark: false }, safePreset)
        : [],
    [safeOn, safePreset, d.tpl, base, deferredText, d.accent, d.grid, d.type, d.seq, d.creator, d.edit],
  );
  const softSlots = verdicts.flatMap((v, i) => (v.soft && i < shown ? [i] : []));
  const filledShown = d.raw.slice(0, shown).filter(Boolean).length;
  /** The optional photo behind the whole post is not counted: "6 of 6" is every photo the slides show. */
  const back = d.seq ? groundAt(d.tpl, d.seq) : -1;
  const counted = back < 0 ? shown : back;
  const filledCounted = back < 0 ? filledShown : d.raw.slice(0, back).filter(Boolean).length;
  // Photos in slots the layout does not show are kept, in case the user switches back.
  const cap = d.grid?.auto ? d.tpl.slots : shown;
  // A post of many slides holds many photos at once: each is kept a little smaller. `n` is the number of photo spots the post will have.
  const sideFor = (n: number) => (d.seq || d.tpl.slots > 10 ? (n >= 12 ? 1280 : n >= 6 ? 1536 : PREVIEW_SIDE) : d.tpl.slots >= 6 ? 1536 : PREVIEW_SIDE);
  const pickSide = sideFor(countedSpots(d));

  // ── Variable-slide carousels: add / remove a slide, and the one-step undo.
  const seqOn = !!d.tpl.seq && !!d.seq;
  const spec = d.tpl.seq;
  const placed = useMemo(() => (seqOn ? slideList(d.tpl, d.seq!) : []), [seqOn, d.tpl, d.seq]);
  // Frames (pages) are not items once a job shows several per frame: `slide` counts pages, `placed` counts head/body/tail entries.
  const pgs = useMemo(() => (seqOn ? slidesOf(d.tpl, d.seq!, d.text) : []), [seqOn, d.tpl, d.seq, d.text]);
  const pageOfKey = (x: Draft, k: string) => {
    const i = slideOfKey(x.tpl, x.seq!, k);
    if (i < 0) return -1;
    // `slidesOf` makes the end slides anew for the post's words, so those are matched by their slide.
    const p = placed[i];
    return pgs.findIndex((g) => g.some((q) => q === p || (p.kind === 'tail' && q.kind === 'tail' && q.slide === p.slide)));
  };
  const cur = pgs[slide]?.[0];
  const onBody = cur?.kind === 'body';
  // Photo spots in the order the person reads the post (cover, pages, end): the Photos tab and a multi-pick follow it.
  const order = useMemo(() => (seqOn ? [...slotMap(d.tpl, d.seq!).reading, ...(back < 0 ? [] : [back])] : Array.from({ length: shown }, (_, i) => i)), [seqOn, d.tpl, d.seq, shown, back]);
  /** Which word set new slides take: Hinglish while the post is on it, Hindi when the cover is in Devanagari, else English. */
  const wordSet = (x: Draft) => setOf(x, copySetOf(x.tpl, x.text, layoutOf(x.tpl, x.grid?.layout), x.seq) === 'hinglish');
  /** No free place and no slide left to add one: the Add tiles say "Full". A post that keeps spares still takes photos there. */
  const postFull = userCount > 0 && (seqOn ? !emptySpots(d) && !growFor(d, 1, wordSet(d)).added : d.raw.slice(0, cap).every(Boolean));
  const pickMore = () => (postFull && !seqOn ? (haptic(), swpToast(t2.postFull)) : multiRef.current?.click());
  // Anything keyed by photo spot (busy shimmers, the soft-photo note) means something else once slides come or go.
  const clearSlotState = () => {
    setBusy([]);
    setNote(null);
  };
  // Undo and redo (history.ts). `undo` is the offer of one in the status line after a removal or an automatic addition.
  const hist = useHistory(d, set, slide, setSlide);
  const [undo, setUndo] = useState<{ label: string; n: number; sel?: number; base?: Draft } | null>(null);
  // Each offer has its own number, so a second one with the same words gets its own full time.
  const offers = useRef(0);
  // A load ends renders later than it began: what it places, and what it says, come from the draft as it is then.
  const latest = useRef(d);
  latest.current = d;
  const adding = useRef<Promise<unknown>>(Promise.resolve());
  const addNow = useRef<(files: File[], wasFull: boolean) => Promise<void>>(undefined);
  const offerUndo = (label: string, sel?: number) => setUndo({ label, sel, n: ++offers.current });
  // The offer goes as soon as anything else is edited (it would undo that instead), and after a few seconds.
  useEffect(() => {
    if (!undo) return;
    if (!undo.base) setUndo((u) => (u && !u.base ? { ...u, base: d } : u));
    else if (!sameEdits(d, undo.base)) setUndo(null);
  }, [d, undo]);
  useEffect(() => {
    if (!undo) return;
    const id = window.setTimeout(() => setUndo(null), 6000);
    return () => clearTimeout(id);
  }, [undo?.n]);
  const [want, setWant] = useState<number | null>(null);
  const addOne = () => {
    if (!spec || !canAdd(d)) return;
    haptic();
    clearSlotState();
    setUndo(null);
    set((x) => addSlide(x, wordSet(x)));
    setSlide(spec.head.length + Math.floor(d.seq!.length / (spec.perPage ?? 1)));
  };
  const removeOne = () => {
    if (!spec || !cur || !onBody || !canRemove(d)) return;
    haptic();
    clearSlotState();
    const id = cur.id!;
    const bodiesLeft = d.seq!.length - 1;
    set((x) => removeSlide(x, id));
    // "+" gives the id again: Put back must not bring these words to the new slide.
    for (const k of Object.keys(wordsWere.current)) if (k.startsWith(id + '.')) delete wordsWere.current[k];
    // Stay on the page that took its place; after the last page, go to the one before.
    // Several items per frame: the frame stays (the clamp below handles a frame that went away).
    setSlide((spec.perPage ?? 1) > 1 || slide < spec.head.length + bodiesLeft ? slide : slide - 1);
    offerUndo(s.slideRemoved(slide + 1));
  };
  /** The draft before an undo, redo or Put back that is about to show, and whether the change on screen is one of those (then nothing replays). */
  const calmFrom = useRef<Draft | null>(null);
  const calm = useRef(false);
  /** One step back or forward. Spots can come or go with it, so anything keyed by spot is dropped. */
  const step = (back: boolean) => {
    if (!(back ? hist.undo() : hist.redo())) return;
    calmFrom.current = d;
    haptic();
    clearSlotState();
    setUndo(null);
  };
  const undoNow = () => {
    const sl = undo?.sel;
    step(true);
    if (sl !== undefined) setSel(sl);
  };
  const histButtons = (
    // preventDefault on the press: a text field keeps its focus, so the keyboard stays up.
    <div className="v2-hist" onPointerDown={(e) => e.preventDefault()} onMouseDown={(e) => e.preventDefault()}>
      {([true, false] as const).map((back) => (
        <button key={String(back)} className="v2-hbtn" aria-label={back ? s.undo : s.redo} title={back ? s.undo : s.redo} disabled={back ? !hist.canUndo : !hist.canRedo} onClick={() => step(back)}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden style={back ? undefined : { transform: 'scaleX(-1)' }}>
            <path d="M9 5L4 10l5 5M4 10h10a6 6 0 0 1 0 12h-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" transform="translate(0 -1.5)" />
          </svg>
        </button>
      ))}
    </div>
  );
  // A post begun with photos: its two buttons, its line and Check again (useAgain.ts).
  const placesNew = () => (clearSlotState(), setSel(null));
  const nameOf = (t: Template) => templateName(t.id, lang === 'hi', t.design?.isPlain);
  /** What the two buttons say, when it is not an Undo line. At half sheet on the sheet's own status line: a toast would cover the chips or the card. With the full sheet a toast over its first photos; on a computer the usual toast. */
  const swpToast = (message: string) => {
    const sheet = desktop ? 0 : (sheetRef.current?.getBoundingClientRect().top ?? 0);
    if (sheet > window.innerHeight / 3) return say(message);
    toast(message, 4000, sheet ? { top: `${sheet + 56}px` } : undefined);
  };
  const swp = useAgain(d, set, typedWords, {
    moved: () => (placesNew(), offerUndo(s.swp.movedAround)),
    first: () => (placesNew(), offerUndo(s.swp.backFirst)),
    design: (c, wrapped) => (placesNew(), setSlide(0), offerUndo(wrapped ? s.swp.backFirstNamed(nameOf(c.design)) : nameOf(c.design))),
    copied: (c) => (placesNew(), setSlide(0), setUndo(null), swpToast(s.swp.asNewDraft(nameOf(c.design)))),
    failed: () => swpToast(s.swp.failedToast),
    full: () => swpToast(lang === 'hi' ? V2S.hi.notSavedQuota : 'Your drafts are full. Delete one on Home, then press again.'),
  });
  const swpButtons = swp.on && (
    <div className="swp-two">
      {swp.again !== 'hidden' && (
        <button className={'swp-b' + (swp.again === 'on' ? '' : ' off')} aria-disabled={swp.again !== 'on'} aria-busy={swp.busy === 'again'} onClick={() => (haptic(), void swp.arrange())}>
          {swp.again === 'placed' ? s.swp.placedAll : swp.again === 'none' ? s.swp.noOtherOrder : s.swp.arrangeAgain}
        </button>
      )}
      <button className={'swp-b' + (swp.another ? '' : ' off')} aria-disabled={!swp.another} aria-busy={swp.busy === 'another'} onClick={() => (haptic(), void swp.other())}>
        {swp.another ? s.swp.anotherDesign : s.swp.noOtherDesign}
      </button>
    </div>
  );
  // Kept while there is nothing to say: the picture above must not move when the line comes or goes.
  const swpLine = swp.on && (
    <p className="swp-line" role="status">
      {d.line && s.swp.line[d.line.row as LineRow](d.line.n, d.line.late, d.line.out)}
      {d.line?.row === 2 && !!d.line.late && ' ' + s.swp.line[3](d.line.late)}
      {swp.checkable && (d.line?.row === 3 || !!d.line?.late) && <button aria-busy={swp.busy === 'check'} onClick={() => (haptic(), void swp.check())}>{s.swp.checkAgain}</button>}
    </p>
  );
  /** Why a spare has nowhere to go. A post that could still grow is one whose new slides hold no photo: adding one would not help. */
  const noRoom = () => (canAdd(d) ? t2.postFull : s.spareNoRoom);
  const putSpare = (k: number) => {
    const r = placeSpare(d, k, wordSet(d));
    if (!r) return toast(noRoom());
    haptic();
    clearSlotState();
    const changed = r.raw.findIndex((x, i) => x !== d.raw[i]);
    set(() => hold(r, changed));
    const rl = slideList(r.tpl, r.seq!);
    const at = rl.findIndex((p) => p.slots.includes(changed));
    if (at >= 0) setSlide(Math.max(0, slidesOf(r.tpl, r.seq!, r.text).findIndex((g) => g.includes(rl[at]))));
  };
  const dropSpare = (k: number) => {
    haptic();
    set((x) => ({ ...x, spare: (x.spare ?? []).filter((_, i) => i !== k) }));
  };

  const addWithPhoto = () => {
    haptic();
    clearSlotState();
    setUndo(null);
    const grow = (x: Draft) => ({ ...addSlide({ ...x, spare: [] }, setOf(x, false)), spare: x.spare });
    const made = grow(d).raw.length - d.raw.length;
    set(grow);
    if (made === 1) {
      slotRef.current = countedSpots(d);
      setWant(countedSpots(d));
      oneRef.current?.click();
    } else if (made > 1) multiRef.current?.click();
  };
  /** Which slide a photo spot belongs to (the cover and end by name, a page by id): a late photo only goes in if its spot still does. */
  const ownerOf = (x: Draft, slot: number) => (x.seq ? (slideList(x.tpl, x.seq).find((p) => p.slots.includes(slot)) as { id?: string; kind: string } | undefined) : undefined);
  const ownerKey = (x: Draft, slot: number) => {
    const o = ownerOf(x, slot);
    return o ? (o.id ?? o.kind) : '';
  };

  /** Opened photos into draft `x`: its free places in reading order, one after another. A post of many slides keeps the rest as spare. */
  const land = (x: Draft, imgs: Img[]) => {
    const order = x.seq ? slotMap(x.tpl, x.seq).reading : x.raw.map((_, i) => i).filter((i) => i < cap);
    const targets = order.filter((i) => !x.raw[i]).slice(0, imgs.length);
    const raw = [...x.raw];
    const crop = [...(x.crop ?? [])];
    targets.forEach((slot, k) => {
      raw[slot] = imgs[k];
      crop[slot] = freshCrop(x);
    });
    const rest: Spare[] = x.seq ? imgs.slice(targets.length).map((img) => ({ img, crop: 'auto' })) : [];
    return { d: { ...x, raw, crop, ...(rest.length ? { spare: [...(x.spare ?? []), ...rest] } : {}) }, placed: targets.length, spare: rest.length };
  };
  /**
   * Takes out again the slides a pick added that its `n` opened photos do not need (a file did not open), so that the post is
   * the one those photos would have made. One the person has typed on stays.
   */
  const trim = (x: Draft, ids: string[], n: number, before: Draft, grown: Draft) =>
    [...ids].reverse().reduce((y, id) => {
      const at = slotMap(y.tpl, y.seq!).bodies.find((b) => b.id === id);
      const own = (k: string) => k.startsWith(id + '.');
      if (!at || y.raw.slice(at.start, at.start + at.count).some(Boolean) || Object.keys(y.text).some((k) => own(k) && y.text[k] !== grown.text[k])) return y;
      const cut = removeSlide(y, id);
      if (cut === y || emptySpots(cut) < n) return y;
      // The words the slide came with go too; words remembered from before the pick stay.
      return { ...cut, text: Object.fromEntries(Object.entries(cut.text).filter(([k]) => !own(k) || k in before.text)) };
    }, x);

  /** One Add pick at a time: a second one waits until the first is in the draft, then fills what is left. */
  function addMany(files: File[]) {
    if (!files.length) return;
    const wasFull = !seqOn && d.raw.slice(0, cap).every(Boolean);
    setLoadError(false);
    const turn = adding.current.then(async () => {
      await addNow.current!(files, wasFull);
      // The draft it made is on screen before the next pick reads it.
      await new Promise((r) => setTimeout(r));
    });
    adding.current = turn.catch(() => {});
    return turn;
  }

  async function addPhotos(files: File[], wasFull: boolean) {
    // As the draft is now, which for a pick that waited is what the one before it left.
    const from = latest.current;
    // A variable-slide post grows to hold the photos (up to its most slides): "Added 2 slides for your photos · Undo".
    let at = from;
    let added: string[] = [];
    // The slides a pick adds and the photos that fill them are one step.
    const pick = 'pick' + Date.now();
    if (seqOn) {
      const g = growFor(from, Math.min(files.length, maxSlots(from)), wordSet(from));
      at = g.d;
      added = g.ids;
      // From the latest draft, not the one this render saw.
      if (added.length) {
        hist.join(pick);
        set((x) => growFor(x, Math.min(files.length, maxSlots(x)), wordSet(x)).d);
        latest.current = at;
      }
    }
    // Add fills free places only, never over a photo already placed. A variable-slide post keeps the rest as "Not in your post";
    // any other post takes what fits and says so.
    const reading = seqOn ? slotMap(at.tpl, at.seq!).reading : at.raw.map((_, i) => i).filter((i) => i < cap);
    const free = reading.filter((i) => !at.raw[i]);
    if (!seqOn && !free.length) return swpToast(wasFull ? t2.postFull : t2.leftOut(files.length));
    // A post that keeps spares takes as many as "Start with your photos" at least: Tips has one photo place, the rest must not be dropped.
    const room = seqOn ? Math.max(maxSlots(at), 20) : free.length;
    const spots = free.slice(0, files.length);
    setBusy(spots);
    if (from.creator) setWant(spots[0] ?? null);
    try {
      // A file that does not open is stood in for by the next one, so no place is left empty; no more are opened than there is room for.
      // A few at a time, so the full-size decodes do not pile up.
      const imgs: Img[] = [];
      let tried = 0;
      while (imgs.length < room && tried < files.length) {
        const next = files.slice(tried, tried + room - imgs.length);
        tried += next.length;
        for (const img of await loadFiles(next, sideFor(countedSpots(at)))) if (img) imgs.push(img);
      }
      const failed = tried - imgs.length;
      if (failed) setLoadError(true);
      if (from.creator && !ownPhotosOnly(from.creator.job)) void rememberCreatorPhotos(files.slice(0, tried)); // Creator Recent (the kit store), best effort
      // Words may have been typed since the slides came: they go before the step that adds slides and photos.
      if (added.length) hist.gather(pick, (x, before) => ({ ...added.reduce(removeSlide, x), spare: before.spare }));
      // Slides may have come or gone while the photos were opening: the spots are worked out from the draft as it is now.
      const put = (x: Draft) => land(failed ? trim(x, added, imgs.length, from, at) : x, imgs);
      const done = put(latest.current);
      set((x) => hold(applyAuto(put(x).d)));
      latest.current = done.d;
      // What did not fit, in one line. The numbers are what really happened.
      const kept = done.spare;
      const out = files.length - failed - done.placed - kept;
      const line = out ? (kept ? t2.spareAndOut(kept, out) : t2.leftOut(out)) : kept ? t2.keptSpare(kept) : '';
      const slides = added.filter((id) => done.d.seq?.some((p) => p.id === id)).length;
      if (slides) offerUndo(line || s.slidesAdded(slides));
      else if (line) swpToast(line);
    } finally {
      setBusy([]);
    }
  }
  addNow.current = addPhotos;

  async function replaceOne(files: File[]) {
    const f = files[0];
    if (!f) return;
    if (d.creator && !ownPhotosOnly(d.creator.job)) void rememberCreatorPhotos([f]);
    const i = slotRef.current;
    const owner = ownerKey(d, i);
    const was = d.raw[i];
    setBusy([i]);
    if (d.creator) setWant(i);
    setLoadError(false);
    try {
      const img = await loadFile(f, pickSide).catch(() => null);
      if (!img) {
        setLoadError(true);
        return;
      }
      // The spot was empty when it was chosen and an Add still loading has filled it: this one goes where Add would put it, never over that photo.
      if (!was && latest.current.raw[i]) {
        const r = land(latest.current, [img]);
        if (!r.placed) swpToast(r.spare ? t2.keptSpare(1) : t2.leftOut(1));
      }
      set((x) => {
        // The spot may belong to another slide by now (one was added or removed while the photo opened): then the photo is set aside instead.
        if (i >= x.raw.length || ownerKey(x, i) !== owner) return x.seq ? { ...x, spare: [...(x.spare ?? []), { img, crop: 'auto' as const }] } : x;
        if (!was && x.raw[i]) return hold(applyAuto(land(x, [img]).d));
        const raw = [...x.raw];
        const crop = [...(x.crop ?? [])];
        raw[i] = img;
        crop[i] = freshCrop(x);
        return hold(applyAuto({ ...x, raw, crop }), i);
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
      return hold(applyAuto({ ...x, raw, crop }), i, j);
    });
  }

  /** A: take a photo out of its spot (the sample shows again); the one-step undo brings it back. */
  function removePhoto(i: number) {
    haptic();
    setSel(null);
    set((x) => {
      const raw = [...x.raw];
      const crop = [...(x.crop ?? [])];
      raw[i] = null;
      crop[i] = 'auto';
      return applyAuto({ ...x, raw, crop });
    });
    offerUndo(t2.removed, i);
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
    if (next !== slide) {
      haptic();
      letGo();
      // Swap waits across slides: the other photo may be on the next one.
      if (!swapping) setSel(null);
    }
    setSlide(next);
  };
  /** A photo picked by its thumbnail: the strip goes to its slide, as for a tap on that slide's number. On the slide in view, or on none, nothing moves. */
  const goToPhoto = (slot: number) => {
    if (!carousel) return;
    const on = seqOn
      ? pgs.flatMap((g, i) => (g.some((p) => p.slots.includes(slot)) ? [i] : []))
      : photoSlides({ ...draftInput(d, true), photos: previewPhotos, watermark: false }, slot, pages);
    if (on.length && !on.includes(slide)) go(on[0]);
  };
  // A layout with fewer slides can leave the person past the end.
  useEffect(() => {
    // (a one-picture format keeps the number, so going back to Post lands on the same item)
    if (carousel && slide > pages - 1) setSlide(Math.max(0, pages - 1));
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
  const fields = useMemo(() => {
    const gone = RETIRED_LOOK_WORDS[d.tpl.id];
    return gone && !lookOffered(gone.look) ? fieldsOf(d).filter((f) => !gone.keys.includes(f.key)) : fieldsOf(d);
  }, [d.tpl, d.seq]); // eslint-disable-line react-hooks/exhaustive-deps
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

  const name = templateName(d.tpl.id, lang === 'hi', d.tpl.design?.isPlain);
  const setGrid = (patch: Partial<GridStyle & { auto: boolean }>) => set((x) => (x.grid ? { ...x, grid: { ...x.grid, ...patch } } : x));
  /** A look chip: the layout, and (looks with their own colour or words) the new look's defaults where the person has not changed the old look's. */
  const chooseLayout = (l: Layout) => {
    // "My words" kept for later moves to the new look too: its fields still on the old look's defaults take the new look's, the person's own stay.
    // Done here and not in the updater below (an updater runs more than once under StrictMode and must not touch a ref).
    if (mineRef.current && (l.text || l.hinglish) && d.grid) mineRef.current = swapLookText(d.tpl, mineRef.current, layoutOf(d.tpl, d.grid.layout), l);
    set((x) => {
      if (!x.grid) return x;
      const was = layoutOf(x.tpl, x.grid.layout);
      let next: Draft = { ...x, grid: { ...x.grid, layout: l.id, auto: false } };
      if (l.text || l.hinglish) next = { ...next, text: swapLookText(x.tpl, x.text, was, l) };
      if (l.accent && x.accent === (was?.accent ?? x.tpl.accents[0])) next = { ...next, accent: l.accent };
      return next;
    });
  };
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
  // The shell never scrolls: header, a preview that scales to the room left, and the tools (a bottom sheet with detents, or a right panel on desktop).
  const t2 = V2S[lang === 'hi' ? 'hi' : 'en'];
  const [tool, setToolState] = useState<Tool>(() => {
    // A Reel that started from a song opens on its Music tool, once.
    const first = !!musicFirst && d.reel?.music === musicFirst && !initialUi;
    musicFirst = null;
    if (first) return 'music';
    if (d.creator && creatorR1()) return initialUi?.tool && ['words', 'look', ...(hasVideo(d) ? ['music'] : [])].includes(initialUi.tool) ? (initialUi.tool as Tool) : 'items';
    return ownTools(d.tpl).includes(initialUi?.tool as Tool) ? (initialUi!.tool as Tool) : 'photos';
  });
  const [open, setOpen] = useState(initialUi?.detent !== 'closed');
  const [detent, setDetentRaw] = useState<'half' | 'full'>(initialUi?.detent === 'full' ? 'full' : 'half');
  const setDetent = (v: 'half' | 'full' | ((x: 'half' | 'full') => 'half' | 'full')) => (holdDraw(450), setDetentRaw(v));
  const [previewOpen, setPreviewOpen] = useState(false);
  const [gridReady, setGridReady] = useState(false);
  const [sub, setSub] = useState<Sub>(d.tpl.beat ? 'reel' : d.tpl.layouts ? 'layout' : 'filter');
  const [sel, setSel] = useState<number | null>(null);
  /**
   * The words. `picked`: ring and handles; `typing`: their text box has the keyboard. In `none` nothing is selected and
   * `key` is only where the panel stands.
   */
  const [wsel, setWsel] = useState<{ at: 'none' | 'picked' | 'typing'; key: string | null }>({ at: 'none', key: null });
  // Swap, waiting for the other photo: the one it was asked for. Choosing anything else lets it go.
  const [swapFrom, setSwapFrom] = useState<number | null>(null);
  const swapping = sel !== null && swapFrom === sel;
  const swapAt = useRef(0); // the slide Swap was asked on
  useBack(swapping, () => {
    setSwapFrom(null);
    // Away from where it was asked, or a photo picked off screen (its thumbnail): the same Back lets the photo go.
    if (slide !== swapAt.current || (seqOn && sel !== back && !pgs[slide]?.some((p) => p.slots.includes(sel!)))) setSel(null);
  });
  useEffect(() => {
    if (swapFrom !== null && (!swapping || tool !== 'photos')) setSwapFrom(null);
  }, [swapFrom, swapping, tool]);
  /** A tap on a spot while Swap is waiting: the two change places (an empty spot takes the photo, and the old one is left empty), and the choice follows the photo. False when it was not that. */
  const takeSwap = (slot: number) => {
    if (!swapping || slot === swapFrom) return false;
    swap(swapFrom!, slot);
    setSwapFrom(null);
    setSel(slot);
    return true;
  };
  const onSwap = () => {
    if (swapping) return setSwapFrom(null);
    // Two photos: there is only one to swap with.
    const real = order.filter((i) => d.raw[i]);
    if (real.length > 2) {
      swapAt.current = slide;
      return setSwapFrom(sel);
    }
    swap(sel!, real.find((i) => i !== sel) ?? order[(order.indexOf(sel!) + 1) % order.length]);
  };
  const [replay, setReplay] = useState({ k: 0, from: 0 });
  const [desktop, setDesktop] = useState(() => window.matchMedia?.('(min-width: 900px)').matches ?? false);
  const [vv, setVv] = useState({ h: window.innerHeight, top: 0 });
  const [kb, setKb] = useState(false);
  const [coach, setCoach] = useState(true);
  /** A: the "How to use" card lives in the sheet (the preview stays in view); "?" in the header opens it. */
  const [howOpen, setHowOpen] = useState(false);
  const [cropOpen, setCropOpen] = useState(false);
  /** A, full detent on a story: the Preview-as row steps aside (↻ moves to the header) so the card keeps its floor with a taller sheet. */
  const rowHidden = !desktop && open && detent === 'full' && !carousel;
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
    try {
      const n = Number(localStorage.getItem('postique.grab') || 0);
      localStorage.setItem('postique.grab', String(n + 1));
      return n < 2;
    } catch {
      return true;
    }
  });
  const [hint, setHint] = useState<string | null>(null);
  const [activeBox, setActiveBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  /** The words being edited, as the card draws them: where each wrapped line ends (0..1 of the text), and whether the card cut them or shrank the type to fit them. */
  const [wordLines, setWordLines] = useState<{ key: string; ends: number[]; fit: 'cut' | 'smaller' | null } | null>(null);
  const [caret, setCaret] = useState(0);
  const [introBoxes, setIntroBoxes] = useState<{ x: number; y: number; w: number; h: number }[]>([]);
  const [introPhotos, setIntroPhotos] = useState<CSSProperties[]>([]);
  // The coach mark shows at most twice per phone.
  const [coachOk] = useState(() => {
    try {
      return Number(localStorage.getItem('postique.coach') || 0) < 2;
    } catch {
      return true;
    }
  });
  // The count goes up only when the coach line really is shown (the editor opened with it on screen), not on every open.
  useEffect(() => {
    if (!coachOk) return;
    try {
      localStorage.setItem('postique.coach', String(Number(localStorage.getItem('postique.coach') || 0) + 1));
    } catch {
      // Private window: it just shows every time.
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // ── Music (music R1, W3b): the song of this Reel, its plan, the sound on the stage and the Add music sheet.
  const mctx = useReelMusic(d);
  /** The Music tool exists for a Reel template and, with the flag, for a Creator post (its 9:16 motion video uses the song). */
  const musicOn = hasVideo(d);
  /** A Creator motion post: how long its clip is (the section the song needs). With the song's beats it is whole bars; without, the steady clip. */
  const crClipSecs = (beats?: BeatSource) => {
    if (!d.creator || d.tpl.beat) return 0;
    const pl = motionPlan({ ...draftInput(d), photos: [], watermark: false }, beats?.beats?.length ? { bpm: beats.bpm, beats: beats.beats } : undefined);
    return pl.seconds[0] ?? 0;
  };
  const mstr = MUSIC_REEL_STRINGS[lang === 'hi' ? 'hi' : 'en'];
  const [addOpen, setAddOpen] = useState(false);
  const sound = useReelSound(mctx, !previewOpen);
  // The WASM AAC encoder (on phones without a native one) is fetched once a song is set, so an offline save still finds it.
  useEffect(() => {
    if (d.reel?.music) void import('../engine/audioExport').then((a) => a.prefetchAac());
  }, [d.reel?.music?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const rt = useRef(0);
  const hintTimer = useRef(0);
  const flash = (text: string) => {
    setHint(text);
    clearTimeout(hintTimer.current);
    hintTimer.current = window.setTimeout(() => setHint(null), 3200);
  };
  /** A message on the sheet's status line that needs the whole line: the header's other buttons step aside, as they do for Undo. */
  const [said, setSaid] = useState<string | null>(null);
  const saidTimer = useRef(0);
  const say = (text: string) => {
    setSaid(text);
    clearTimeout(saidTimer.current);
    saidTimer.current = window.setTimeout(() => setSaid(null), 4000);
  };
  useEffect(() => () => (clearTimeout(rt.current), clearTimeout(hintTimer.current), clearTimeout(saidTimer.current)), []);
  /** One replay, 400 ms after the last change (C); a newer change cancels the one waiting. Reduced motion shows the settled frame instead. */
  const queueReplay = (from: number, before?: () => void) => {
    clearTimeout(rt.current);
    rt.current = window.setTimeout(
      () => {
        before?.();
        replayAt(reducedMotion() ? reelSeconds(d, mctx.beat) : from);
      },
      400,
    );
  };
  const lastEdit = useRef<string | null>(null);
  const focusAfter = useRef<string | null>(null);
  const replayAt = (from: number) => setReplay((r) => ({ k: r.k + 1, from }));
  /** A length or transition pick on a Reel: saved with the draft; the preview restarts just before the first cut, so the effect shows at once. */
  const setReel = (patch: Partial<ReelChoice>) => {
    let next = { ...(d.reel ?? DEFAULT_REEL), ...patch };
    // A longer video must still end inside the song: the start moves back with it, in the same step.
    const music = next.music ?? mctx.m;
    if (music && mctx.song?.length) {
      const secs = reelSeconds({ tpl: d.tpl, reel: next }, beatSourceFor(mctx.song, music));
      if (music.start > 0 && music.start + secs > mctx.song.length) patch = { ...patch, music: { ...music, start: snapStart(mctx.song, music.start, secs, music.sync) } };
      next = { ...next, ...patch };
    }
    set((x) => ({ ...x, reel: { ...(x.reel ?? DEFAULT_REEL), ...patch } }));
    const t = inputTiming({ template: d.tpl, photos: previewPhotos, creator: creatorDraw(d, true), reel: reelOf({ tpl: d.tpl, reel: next }, mctx.beat) });
    const first = t?.cutFrames[1] ?? t?.outroFrame ?? 0;
    replayAt(reducedMotion() ? reelSeconds({ tpl: d.tpl, reel: next }, mctx.beat) : Math.max(0, first / 30 - 0.4));
  };
  /** A change to the song's section, sync or volume: saved with the draft; the preview starts again from the first beat (the sound re-cuts itself). */
  const setMusic = (patch: Partial<ReelMusic>) => {
    // A Reel playing its default song has none in the draft yet: the first change writes it there.
    set((x) => {
      const from = x.reel?.music ?? mctx.m;
      return from ? { ...x, reel: { ...(x.reel ?? DEFAULT_REEL), music: { ...from, ...patch } } } : x;
    });
    if (patch.start !== undefined || patch.sync !== undefined) replayAt(0);
  };
  /** Use this song: keeps the template, length and transition (Long falls back to Short if it no longer fits); starts at the song's hook. */
  const useSong = async (song: Song) => {
    setAddOpen(false);
    let full: Song = song;
    if (song.src === 'own' && !song.beats?.length) full = (await getSong('own', song.id).catch(() => null)) ?? song;
    const len: ReelLenT = lengthFits(d.tpl, d.reel?.len ?? 'short', full, true) ? (d.reel?.len ?? 'short') : 'short';
    const hookBeat = beatSourceFor(full, { src: full.src, id: full.id, start: full.hook, sync: true, vol: 1 });
    const seconds = d.creator && !d.tpl.beat ? crClipSecs(hookBeat) : reelSeconds({ tpl: d.tpl, reel: { ...(d.reel ?? DEFAULT_REEL), len } }, hookBeat);
    const start = full.status === 'ready' && full.beats?.length ? snapStart(full, full.hook, seconds, true) : full.hook;
    const music: ReelMusic = { src: full.src, id: full.id, start, sync: true, vol: d.reel?.music?.vol ?? 0.8 };
    set((x) => ({ ...x, reel: { ...(x.reel ?? DEFAULT_REEL), len, music } }));
    // In the sheet's own status line (one transient, clear of the tool bar), not a toast over the bar.
    flash(mstr.added(full.title));
    replayAt(0);
  };
  /** A one-row text box grows with the lines typed into it (and the ones the box wraps). */
  const growBox = (el: HTMLTextAreaElement | null) => {
    if (!el || !el.offsetWidth || el.offsetWidth < 40) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
  };
  const editText = (key: string, value: string) => {
    lastEdit.current = key;
    set((x) => ({ ...x, text: { ...x.text, [key]: value } }));
  };
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 900px)');
    // A phone on its side can be wide enough for the desktop layout. That one is built anew, so it waits until the keyboard is gone.
    const on = () => up || setDesktop(mq.matches);
    mq.addEventListener('change', on);
    const vp = window.visualViewport;
    let base = window.innerHeight;
    let baseW = window.innerWidth;
    // A text box had the keyboard. Android can hide it and leave the focus: the box gives it up then, or a tap would not bring it back.
    let up = false;
    let late = 0;
    // The keyboard looks gone. Believed only once it stays so: turning the phone or swapping keyboards takes it away for a moment.
    let gone = 0;
    // `base` is a guess since the window changed its width with the keyboard up: the least height seen since then. 0 = `base` was seen.
    let low = 0;
    const measure = () => {
      const h = vp?.height ?? window.innerHeight;
      // A rotation or a resize of the window starts the "tallest height seen" over: it is only a reference for the keyboard.
      // With the keyboard up the new full height is not on screen: the old width is about that much, less the browser's bars on a tall screen.
      // The same full height at another width is a split screen, and the keyboard is gone.
      if (window.innerWidth !== baseW) {
        const guess = up && h !== base;
        base = guess ? Math.max(h, Math.min(baseW, baseW * 0.8 + 140)) : h;
        low = guess ? h : 0;
        baseW = window.innerWidth;
      }
      // Too tall a guess (split screen) would keep a keyboard that is gone: a rise by a whole keyboard says this is the full height.
      if (h > base || (low && h > low + 140)) {
        base = h;
        low = 0;
      }
      if (low) low = Math.min(low, h);
      const ae = document.activeElement;
      const typing = !!ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA');
      const top = vp?.offsetTop ?? 0;
      // The same numbers keep the same object: a focus change on a button must not re-render the whole editor.
      setVv((v) => (v.h === h && v.top === top ? v : { h, top }));
      const short = h < base - 140;
      clearTimeout(late);
      kbLost.current = up && !short && !!typingBox();
      if (kbLost.current) {
        gone ||= window.setTimeout(() => {
          gone = 0;
          kbLost.current = false;
          up = false;
          setKb(false);
          typingBox()?.blur();
          on();
        }, 500);
        return;
      }
      clearTimeout(gone);
      gone = 0;
      if (typing && short) setKb(true);
      // Left the box with the keyboard still there: the layout waits for it to go, so nothing is squeezed into the short screen.
      else if (short)
        late = window.setTimeout(() => {
          up = false;
          setKb(false);
          on();
        }, 300);
      else setKb(false);
      up = short && (up || !!typingBox());
      on();
    };
    measure();
    vp?.addEventListener('resize', measure);
    vp?.addEventListener('scroll', measure);
    window.addEventListener('resize', measure);
    document.addEventListener('focusin', measure);
    document.addEventListener('focusout', measure);
    return () => {
      clearTimeout(late);
      clearTimeout(gone);
      mq.removeEventListener('change', on);
      vp?.removeEventListener('resize', measure);
      vp?.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
      document.removeEventListener('focusin', measure);
      document.removeEventListener('focusout', measure);
    };
  }, []);
  // Undo, redo and Put back show the settled picture at once while Words is open or when nothing but words came back; no replay.
  useEffect(() => {
    const was = calmFrom.current;
    calmFrom.current = null;
    calm.current = !!was && ((tool === 'words' && open) || sameEdits({ ...was, text: d.text, edit: d.edit }, d));
    if (!calm.current) return;
    clearTimeout(rt.current);
    replayAt(Math.min(STILL_TIME, reelSeconds(d, mctx.beat)));
  }, [d]); // eslint-disable-line react-hooks/exhaustive-deps
  // The words that change play again, from the moment they show: a carousel jumps to that slide first.
  const skipText = useRef(true);
  useEffect(() => {
    if (skipText.current) {
      skipText.current = false;
      return;
    }
    if (calm.current) return;
    queueReplay(0.8, () => {
      const k = lastEdit.current;
      if (k && seqOn) {
        const at = pageOfKey(d, k);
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
    if (calm.current) return;
    queueReplay(0.3);
  }, [d.raw, d.filter, d.strength, d.accent, d.type, d.grid]); // eslint-disable-line react-hooks/exhaustive-deps
  // The filter thumbnails are made while the phone is idle after the photos arrive, so Look opens with them ready.
  useEffect(() => {
    if (userCount === 0) return;
    return whenIdle(() => setWarm(true), 1500, 600);
  }, [userCount > 0]); // eslint-disable-line react-hooks/exhaustive-deps
  const toolTab = (t: Tool): Tab => (t === 'photos' || t === 'items' ? 'photos' : t === 'words' || t === 'type' ? 'text' : t === 'colour' ? 'colour' : 'filter');
  // A draft opens on the tool it was left on: its panel's tab goes with it (else the Photos marks and drags stay on under Words).
  useEffect(() => {
    if (initialUi?.tool && !reviewKey) setTab(toolTab(tool));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const pickTool = (t: Tool, again = true) => {
    if (t === 'photos' && d.creator && creatorR1()) t = 'items'; // a Creator post's photos are its items (S3.1)
    haptic();
    holdDraw(450);
    setCoach(false);
    if (again || t !== 'words') letGo();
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
    setTab(toolTab(t));
  };
  const pickSub = (sb: Sub) => {
    haptic();
    setSub(sb);
    setStrengthOpen(false);
    setTab(sb === 'layout' ? 'layout' : sb === 'filter' || sb === 'reel' ? 'filter' : sb === 'colour' ? 'colour' : 'text');
  };
  // A sheet pulled up after words were selected lies on top of them: the words still go first.
  useBack(open && !desktop, () => stepWords() || (setOpen(false), setDetent('half'), setHowOpen(false)));
  useBack(open && !desktop && detent === 'full', () => stepWords() || setDetent('half'));
  useBack(howOpen, () => setHowOpen(false));
  /** A photo is picked: outlined, and a finger on it drags it. A tap outside it, a second tap, Back or another slide lets it go. */
  const photoPicked = sel !== null && tab === 'photos' && !!d.raw[sel];
  useBack(photoPicked, () => setSel(null)); // after the panel's own, so it goes first
  // Creator R1 mount (owner B): a Creator draft has its own tool bar (Photos · Words · Look, + Music on the Offer Reel) and Look panel.
  // Creator fonts load on the first Creator draft that opens (never for Personal); the preview redraws once they are in.
  const [, crFontsIn] = useReducer((n: number) => n + 1, 0);
  const isCreator = creatorR1() && !!d.creator;
  useEffect(() => {
    if (isCreator) void loadCreatorFonts().then((ok) => ok && crFontsIn());
  }, [isCreator]);
  const cr = isCreator ? creatorTools(d, { set, hi: lang === 'hi', addPhotos: () => multiRef.current?.click(), fillSlot: (i) => (setWant(i), (slotRef.current = i), oneRef.current?.click()), soft: softSlots, openNote: setNote, sel, onSel: (i) => (setSel(i), i !== null && setWant(i)) }) : null;
  // Creator R1 mount (owner D): the main button says "Share" for a Creator post and may open its own Share sheet.
  const cta = creatorR1() ? ctaFor(d, lang === 'hi') : null;
  const toolList: Tool[] = cr ? cr.tools : ownTools(d.tpl);
  // A layout with fewer photo spots can leave the selected photo out of the post: nothing to act on then.
  useEffect(() => {
    if (sel !== null && !order.includes(sel)) setSel(null);
  }, [order, sel]);
  // The photo grid is made while the phone is idle, so Photos can go from strip to grid without mounting it.
  useEffect(() => {
    if (!open || tool !== 'photos' || gridReady) return;
    return whenIdle(() => setGridReady(true), 1200, 500);
  }, [open, tool, gridReady]);
  // A Creator post skips boxes it does not show (unused by this post, or switched off): focusing one would close the keyboard bar.
  const wordKeys = useMemo(
    () => wordFields(d).map((f) => f.key).filter((k) => !d.creator || (!wordHidden(d, k) && !(isOptional(d, k) && !isShown(d, k)))),
    [d.tpl, d.seq, d.creator, d.text], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const wordsOpen = tool === 'words' && open;
  const wordKeyOk = wsel.at !== 'none' && wsel.key && wordKeys.includes(wsel.key) && wordsOpen && !whole ? wsel.key : null;
  /** Something is selected that a tap outside, or Back, lets go of. An emptied field that is not being typed in has no ring. */
  const chosen = wsel.at === 'typing' || (wsel.at === 'picked' && !!wordKeyOk && !!d.text[wordKeyOk]?.trim());
  const letGo = () => {
    // First: the box's own blur would leave the words picked.
    setWsel((w) => (w.at === 'none' ? w : { at: 'none', key: w.key }));
    typingBox()?.blur();
  };
  /** Back, one step: the keyboard, then the selection. False when there was neither. */
  const stepWords = () => {
    const box = typingBox();
    // `kbLost`: this Back comes right after the one that closed the keyboard.
    if (box && !kbLost.current) box.blur();
    else if (chosen) letGo();
    else return false;
    return true;
  };
  useBack(chosen, stepWords);
  const followItem = (k: string) => {
    if (!d.creator || !k.includes('.')) return;
    const at = wordItems(d).findIndex((it) => k.startsWith(it.id + '.'));
    if (at >= 0) setCrItem(at);
  };
  const chooseWords = (k: string, at: 'picked' | 'typing') => {
    if (d.text[k]?.trim()) wordsWere.current[k] = d.text[k];
    setWsel({ at, key: k });
    // the item chips follow the box being typed in (the arrows walk every item's boxes)
    followItem(k);
    if (seqOn) {
      const on = pageOfKey(d, k);
      if (on >= 0 && on !== slide) setSlide(on);
    }
  };
  /** Selects words without the keyboard; other words that had it give it up. Same words, already selected: nothing changes. */
  const setWordKey = (k: string) => {
    const box = typingBox();
    if (box && box.dataset.key !== k) box.blur();
    setWsel((w) => (w.key === k && w.at !== 'none' ? w : { at: 'picked', key: k }));
  };
  const kbLost = useRef(false);
  /** The keyboard for these words. Its box is focused at once when it is on screen, else after the next render. */
  const typeInBox = (k: string) => {
    const el = document.querySelector<HTMLElement>(`.v2 [data-key="${k}"]`);
    if (!wordsOpen || !el?.getClientRects().length) {
      focusAfter.current = k;
      return chooseWords(k, 'picked');
    }
    // Focused already and no keyboard: only a new focus brings one. `kbLost`: it has just gone and `kb` does not say so yet.
    if (el === document.activeElement && (!kb || kbLost.current)) el.blur();
    el.focus();
  };
  const moveWord = (delta: number) => {
    haptic();
    const i = wordKeys.indexOf(wsel.key ?? '');
    typeInBox(wordKeys[(i + delta + wordKeys.length) % wordKeys.length]);
  };
  useEffect(() => {
    const k = focusAfter.current;
    if (!k) return;
    focusAfter.current = null;
    document.querySelector<HTMLElement>(`.v2 [data-key="${k}"]`)?.focus();
  });
  // Swiping to another slide lets go of the words, and on Words moves the panel to that slide's words.
  useEffect(() => {
    if (!seqOn) return;
    const at = wsel.key;
    // The box moved to words of another slide, and the strip followed: they stay the ones. Creator: so do words this slide shows as well.
    if (at && (pageOfKey(d, at) === slide || (isShared(at) && findHomes(slide).some((b) => fieldOfKey(b.key) === at)))) return;
    letGo();
    if (tool !== 'words') return;
    const here = (d.creator ? wordKeys : fieldsOf(d).map((x) => x.key)).filter((k) => pageOfKey(d, k) === slide);
    // Several items on one slide: the one the list is on, if it is here.
    const k = here.find((x) => crAll[crCur] && x.startsWith(crAll[crCur].id + '.')) ?? here[0];
    if (!k || k === at) return;
    setWsel({ at: 'none', key: k });
    if (d.creator) followItem(k);
  }, [slide]); // eslint-disable-line react-hooks/exhaustive-deps
  // Closing Words, the whole strip, another design or another format: nothing stays selected.
  useEffect(() => {
    if (!wordsOpen || whole) letGo();
  }, [wordsOpen, whole]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => letGo(), [d.tpl.id, d.creator?.fmt]); // eslint-disable-line react-hooks/exhaustive-deps
  // A tap on the picture: on a word it opens Words at that box; on a photo, Photos with that photo picked (an empty spot goes straight to the picker).
  const [tapPlay, setTapPlay] = useState(0);
  // Words that can be dragged (stories, single posts and, one slide at a time, `defineSeq` carousels and Creator posts). `homes`: where the template puts each field's words, measured a moment after an edit.
  const placing = canPlace(d.tpl);
  const [wordStore] = useState(makeWordStore);
  const wordInput = { ...draftInput(d, true), photos: base, watermark: false };
  const findHomes = (on: number) => wordBoxes(wordInput, seqOn ? on : undefined);
  // Typing measures a moment later (`homesAt`); a new place, size or width is seen at once, also through undo.
  const [homesAt, measureHomes] = useReducer((n: number) => n + 1, 0);
  /** Creator: words of no item (a heading, the shop's name) belong to the whole post, and several slides may show them. */
  const isShared = (key: string) => !!d.creator && !key.includes('.');
  /** The slide shared words are edited on: the one in view, else the first that shows them. */
  const sharedOn = useMemo(() => {
    if (!homesAt || !placing || !seqOn || !wordKeyOk || !isShared(wordKeyOk)) return slide;
    const has = (i: number) => findHomes(i).some((b) => fieldOfKey(b.key) === wordKeyOk);
    return has(slide) ? slide : Math.max(0, [...pgs.keys(), slide].find(has) ?? slide);
  }, [homesAt, slide, wordKeyOk, pgs, d.creator, wordInput.creator?.kit]); // eslint-disable-line react-hooks/exhaustive-deps
  /** The slide of the words being edited. Boxes and places count from the corner of a slide, taps from the corner of the strip. */
  const wordSlide = !placing || !seqOn || !wordKeyOk ? 0 : isShared(wordKeyOk) ? sharedOn : Math.max(0, pageOfKey(d, wordKeyOk));
  const homes = useMemo(() => (homesAt && placing ? findHomes(wordSlide) : []), [homesAt, d.edit, wordSlide, d.creator, wordInput.creator?.kit]); // eslint-disable-line react-hooks/exhaustive-deps
  /** The key a field's box and place have (`WordBox.key`): shared Creator words have one per kind of slide. */
  const placeKey = (key: string) => (placing && isShared(key) ? `${key}@${pgs[wordSlide]?.[0]?.kind ?? 'head'}` : key);
  /** The words a tap on the card has just picked: the panel goes on to their text box, so it is plain where to type. */
  const tapped = useRef<string | null>(null);
  /** The tool row of the selected words at the top of the panel, with Put back under it; the row stands above the text box. */
  const showTools = () => {
    const row = document.querySelector('.v2 .w-tools') ?? document.querySelector('.v2 .words [data-at]');
    // Only the panel scrolls: scrollIntoView would push the whole screen up too.
    const panel = row?.closest('.a-scroll');
    if (!row || !panel) return;
    const p = panel.getBoundingClientRect();
    let by = row.getBoundingClientRect().top - p.top - 4;
    const box = tapped.current === wsel.key ? panel.querySelector('.words [data-at]')?.getBoundingClientRect() : undefined;
    // Below the fold: further, to show the whole box, stopping where a row of controls starts: rows go up out of sight
    // whole, never cut. With no such stop (the box is all there is room for), the box stands at the top.
    if (box && box.bottom - p.bottom > by) {
      const top = box.top - p.top - 4;
      const rows = [...panel.querySelectorAll('.w-tools button, .w-tools .w-range')].map((e) => e.getBoundingClientRect().top - p.top);
      by = Math.min(top, ...rows.filter((r) => r >= box.bottom - p.bottom));
    }
    panel.scrollTop += by;
  };
  const isLocked = (key: string) => isLockedNow(wordInput, key);
  const whyLocked = (key: string) => (isOnPrint(wordInput, key) ? s.wordsOnPrint : s.wordsFixed);
  /** By the key of a box, as everything that asks for a place. */
  const placeNow = (key: string) => (isLocked(key) ? undefined : placeOf(d, key));
  /** Slides to turn. A Creator post of one slide has none: its words answer like those of a single post. */
  const strip = seqOn && pages > 1;
  /** The words a finger on the picture changes: the selected ones, on the slide they are on. */
  const held = !!d.text[wordKeyOk ?? '']?.trim() && (!strip || wordSlide === slide);
  const picked = placing && d.text[wordKeyOk ?? '']?.trim() ? homes.find((b) => fieldOfKey(b.key) === wordKeyOk) : undefined;
  /** The selected words that can be changed now: with Words open, and not on a shape of their own. */
  const own = picked && wordsOpen && !isLocked(picked.key) ? picked : undefined;
  /** The selected words are on several slides and have one place on all of them. */
  const onMany = !!own && isShared(fieldOfKey(own.key)) && slidesOfKey(wordInput, own.key).length > 1;
  // Other words picked, Words opened or the keyboard gone: once the panel has come to rest.
  useEffect(() => {
    if (kb) tapped.current = null;
    if (!wordsOpen || !wsel.key || kb) return;
    const id = window.setTimeout(showTools, 380);
    return () => clearTimeout(id);
  }, [own?.key, wsel.key, wordKeyOk, kb]); // eslint-disable-line react-hooks/exhaustive-deps
  /** A finger has let go of words: the draft changes once. `boxes`: the words of every field, with the new place. */
  const dropWords = (key: string, now: Placed | undefined, boxes: Words[]) => {
    set((x) => ({ ...x, edit: withPlace(x, key, now) }));
    const b = boxes.find((o) => o.key === key);
    if (b && liesOnWords(b, boxes, (k) => (k === key ? now : placeNow(k)))) flash(s.wordsOver);
  };
  /** Turning by hand: stops at the straight angles, with one tick when one is reached. */
  const turner = () => {
    let on = true;
    return (r: number) => {
      const at = snapTurn(r);
      if (at.on && !on) haptic();
      on = at.on;
      return at.r;
    };
  };
  /** Changing the size, width or turn of a field: `begin` is asked when the finger has travelled, `step` gives the place and, if not the words' own box, the ring. */
  const changeWords = (key: string, begin: () => (dx: number, dy: number) => { p?: Placed; ring?: Box; /** Put back straight at its own place. */ home?: boolean }, from?: Edit): WordDrag => {
    let step: ReturnType<typeof begin> | null = null;
    // A drag that turned into a pinch: what it did so far stays.
    let now = from && placeOf({ ...d, edit: from }, key);
    let went = !!now;
    const boxesAt = (p?: Placed) => wordBoxes({ ...wordInput, edit: withPlace(d, key, p) }, wordSlide);
    return {
      locked: false,
      start: () => (setCoach(false), (step = begin()), true),
      move: (dx, dy) => {
        step ??= begin();
        const r = step(dx, dy);
        const b = (r.p || r.home) && boxesAt(r.p).find((o) => o.key === key);
        if (!b) return;
        now = r.p;
        went = true;
        wordStore.set({ key, box: r.ring ?? placedBox(b, now), turn: now?.r, lines: [], edit: withPlace(d, key, now) });
      },
      end: (keep) => {
        wordStore.set(null);
        if (keep && went) dropWords(key, now, boxesAt(now));
      },
    };
  };
  const handFingers = useRef<HandFingers>(null);
  const grabWords = (h: Handle, up: boolean, at: { x: number; y: number }): WordDrag | null => {
    // One finger at a time changes words.
    if (!own || wordStore.get()) return null;
    const key = own.key;
    const old = placeNow(key);
    const from = placedBox(own, old);
    const rot = old?.r ?? 0;
    return changeWords(key, () => {
      if (h === 'turn') {
        // The words go round with the finger, whatever part of the handle it took.
        const [ax, ay] = [at.x - wordSlide * SLIDE_W - from.x - from.w / 2, at.y - from.y - from.h / 2];
        const a0 = Math.atan2(ay, ax);
        const to = turner();
        return (dx, dy) => {
          const p = turned(own, old, to(rot + ((Math.atan2(ay + dy, ax + dx) - a0) * 180) / Math.PI));
          return { p, home: !p };
        };
      }
      if (h === 'size') {
        const range = sizeRange(wordInput, key) ?? undefined;
        const s0 = Math.max(sizeNow(own, old), range?.min ?? 0);
        // The corner stays under the finger: how far it went along the line from the middle.
        const [cx, cy] = [from.w / 2, (up ? -1 : 1) * (from.h / 2)];
        return (dx, dy) => {
          const q = rot ? turnBy(dx, dy, -rot) : { x: dx, y: dy };
          return { p: resized(wordInput, key, s0 * Math.max(0, 1 + (q.x * cx + q.y * cy) / (cx * cx + cy * cy || 1)), range) };
        };
      }
      const range = widthRange(wordInput, key) ?? undefined;
      // Up to the limit on that side: past it the other edge would give way.
      const room = Math.max(from.w, rot ? roomAlong(own, from, h === 'right' ? 'right' : 'left', rot) : h === 'right' ? own.area.x + own.area.w - from.x : from.x + from.w - own.area.x);
      return (dx, dy) => {
        if (rot) dx = turnBy(dx, dy, -rot).x;
        const asked = from.w + (h === 'right' ? dx : -dx);
        const w = range ? Math.min(Math.max(asked, range.min), range.max, Math.max(room, range.min)) : asked;
        const p = pulled(wordInput, key, h, w, range);
        const b = p && wordBoxes({ ...wordInput, edit: withPlace(d, key, p) }, wordSlide).find((o) => o.key === key);
        // The ring keeps to the finger; the words fill it as well as they can.
        const r = b && placedBox(b, p);
        if (r && rot) {
          const more = turnBy(((h === 'right' ? 1 : -1) * (w - r.w)) / 2, 0, rot);
          return { p, ring: clampTurned({ x: r.x + (r.w - w) / 2 + more.x, y: r.y + more.y, w, h: r.h }, rot, own.area) };
        }
        return { p, ring: r && clampBox({ ...r, x: h === 'right' ? from.x : from.x + from.w - w, w }, own.area) };
      };
    });
  };
  const pinchWords = (one: { x: number; y: number }, two: { x: number; y: number }, fromHandle: boolean): WordPinch | null => {
    const live = wordStore.get();
    if (!own || !held || (live && live.key !== own.key)) return null;
    const key = own.key;
    [one, two] = [one, two].map((q) => ({ x: q.x - wordSlide * SLIDE_W, y: q.y }));
    const r = live?.box ?? placedBox(own, placeNow(key));
    const rot = live ? live.turn : placeNow(key)?.r;
    const on = (f: { x: number; y: number }, q = unturn(f, r, rot)) => q.x >= r.x - 6 && q.x <= r.x + r.w + 6 && q.y >= r.y - 6 && q.y <= r.y + r.h + 6;
    // On small words both fingers land beside them: the middle between the two counts as well.
    if (!fromHandle && !on(one) && !on(two) && !on({ x: (one.x + two.x) / 2, y: (one.y + two.y) / 2 })) return null;
    const input = live ? { ...wordInput, edit: live.edit } : wordInput;
    const g = changeWords(
      key,
      () => {
        const range = sizeRange(input, key) ?? undefined;
        const p0 = placeOf({ ...d, edit: input.edit }, key);
        const s0 = Math.max(sizeNow(own, p0), range?.min ?? 0);
        const to = turner();
        return (by, turn) => {
          const p = by === 1 ? p0 : resized(input, key, s0 * by, range);
          if (!turn) return { p, home: !p };
          const b = wordBoxes({ ...wordInput, edit: withPlace(d, key, p) }, wordSlide).find((o) => o.key === key);
          const q = b ? turned(b, p, to((p0?.r ?? 0) + turn)) : p;
          return { p: q, home: !q };
        };
      },
      live?.edit,
    );
    return { move: g.move, end: g.end };
  };
  // The slider: sizes are worked out from the words as they were when it was touched, so they do not wander off near an edge.
  const sizeFrom = useRef<typeof wordInput | null>(null);
  const ownWidth = own && placeNow(own.key)?.w;
  const ownRange = useMemo(() => (own ? sizeRange(wordInput, own.key) : null), [homesAt, own?.key, ownWidth]); // eslint-disable-line react-hooks/exhaustive-deps
  const sizeTo = (n: number) => {
    if (!own || !ownRange) return;
    const p = resized(sizeFrom.current ?? wordInput, own.key, n, ownRange);
    if (p) set((x) => ({ ...x, edit: withPlace(x, own.key, p) }));
  };
  const turnTo = (n: number) => {
    if (!own) return;
    const p = turned(own, placeOf({ ...d, edit: (sizeFrom.current ?? wordInput).edit }, own.key), n);
    set((x) => ({ ...x, edit: withPlace(x, own.key, p) }));
  };
  const lineUp = (al: 'left' | 'center' | 'right') => own && (haptic(), set((x) => ({ ...x, edit: withPlace(x, own.key, linedUp(own, placeNow(own.key), al)) })));
  /** The last words of each field before it was emptied, for Put back. */
  const wordsWere = useRef<Record<string, string>>({});
  const removeWords = (key: string) => {
    haptic();
    wordsWere.current[key] = d.text[key];
    // A step of its own, also in the middle of typing.
    hist.join('remove' + Date.now());
    editText(key, '');
    offerUndo(s.wordsRemoved);
  };
  const anyPlaced = placing && Object.keys(d.edit?.place[placeLayout(d)] ?? {}).length > 0;
  const allBack = () => (haptic(), set((x) => ({ ...x, edit: Object.keys(x.edit?.place[placeLayout(x)] ?? {}).reduce((e, k) => withPlace({ ...x, edit: e }, k, undefined), x.edit) })));
  const pressWord = (ux: number, uy: number): WordDrag | null => {
    // A carousel: until words are selected, a finger on them is the strip's.
    if (wordStore.get() || (strip && !held)) return null;
    if (seqOn) ux -= wordSlide * SLIDE_W;
    const boxes = findHomes(wordSlide);
    const b = wordAt(boxes, placeNow, ux, uy, wordsOpen && wordKeyOk ? placeKey(wordKeyOk) : null);
    if (!b || (strip && fieldOfKey(b.key) !== wordKeyOk)) return null;
    const locked = isLocked(b.key);
    const old = placeNow(b.key);
    const from = placedBox(b, old);
    const rot = old?.r ?? 0;
    const others = boxes.filter((o) => o !== b).map((o) => boundsOf(placedBox(o, placeNow(o.key)), placeNow(o.key)?.r));
    let now: Placed | undefined;
    let went = false;
    let ticked = '';
    return {
      locked,
      start: () => {
        setCoach(false);
        if (locked) flash(whyLocked(b.key));
        return !locked;
      },
      move: (dx, dy) => {
        const r = clampTurned({ ...from, x: from.x + dx, y: from.y + dy }, rot, b.area);
        // Turned words line up by the space they take on the picture.
        const snap = snapBox(boundsOf(r, rot), boundsOf(b, rot), others, undefined, d.tpl);
        const box = { ...r, x: r.x + snap.dx, y: r.y + snap.dy };
        // One tick when a new line is reached, not when one is left.
        const held = snap.lines.map((l) => l.axis + l.at.toFixed(1));
        if (held.some((l) => !ticked.split(' ').includes(l))) haptic();
        ticked = held.join(' ');
        const p = placeAt(b, box.x, box.y, old);
        // Back at its own place is the same as never moved.
        now = !p.s && !p.w && !p.al && !p.r && Math.hypot(box.x - b.x, box.y - b.y) < 0.01 ? undefined : p;
        went = true;
        wordStore.set({ key: b.key, box, turn: rot, lines: snap.lines, edit: withPlace(d, b.key, now) });
      },
      end: (keep) => {
        wordStore.set(null);
        if (!keep || !went) return;
        dropWords(b.key, now, boxes);
        measureHomes();
        setWordKey(fieldOfKey(b.key));
        if (open && tool !== 'words') pickTool('words', false);
        // Its box in the panel, with Put back, comes into view (once the panel shows Words).
        tapped.current = null;
        window.setTimeout(showTools, 350);
      },
    };
  };
  /** Put back: moved words go to the template's place; removed words come back first, where they were. */
  const wordBack = (key: string) => {
    haptic();
    if (d.text[key]?.trim()) return set((x) => ({ ...x, edit: withPlace(x, placeKey(key), undefined) }));
    calmFrom.current = d;
    hist.join('back' + Date.now());
    const lang = copySetOf(d.tpl, d.text, layoutOf(d.tpl, d.grid?.layout), d.seq);
    editText(key, wordsWere.current[key] ?? copyText(d.tpl, lang === 'hinglish' ? lang : 'en', layoutOf(d.tpl, d.grid?.layout), d.seq)[key] ?? '');
  };
  const boxLeft = (k: string) => setWsel((w) => (w.at === 'typing' && w.key === k ? { at: 'picked', key: k } : w));
  const tapWords = (ux: number, uy: number) => {
    // The first tap selects; a tap on the selected words brings the keyboard. Empty words have no ring to show: they type at once.
    const typeIn = (key: string) => {
      haptic();
      const again = wordKeyOk === key;
      pickTool('words', false);
      if (again || !d.text[key]?.trim()) typeInBox(key);
      else {
        tapped.current = key;
        setWordKey(key);
        chooseWords(key, 'picked');
        measureHomes(); // the ring at once, not after the pause for typing
      }
      return true;
    };
    // The slide under the finger: the strip may still be gliding.
    const on = seqOn ? Math.max(0, Math.min(pages - 1, Math.floor(ux / SLIDE_W))) : 0;
    const own = placing && wordAt(findHomes(on), placeNow, ux - on * SLIDE_W, uy, wordsOpen && wordKeyOk ? placeKey(wordKeyOk) : null);
    if (own && (!d.creator || wordKeys.includes(fieldOfKey(own.key)))) {
      return typeIn(fieldOfKey(own.key));
    }
    const norm = (x: string) => x.replace(/[“”"✦…\s]+/g, ' ').trim().toLowerCase();
    const boxes = textBoxes({ ...draftInput(d, true), photos: base, watermark: false });
    const pad = 6;
    const at = (t: { x: number; y: number; w: number; h: number }) => ux >= t.x - pad && ux <= t.x + t.w + pad && uy >= t.y - pad && uy <= t.y + t.h + pad;
    // Boxes overlap (a tall title reaches over a small date): the nearest one first, then the smallest.
    const away = (t: { x: number; y: number; w: number; h: number }) => Math.hypot(Math.max(t.x - ux, 0, ux - t.x - t.w), Math.max(t.y - uy, 0, uy - t.y - t.h));
    const hits = (list: typeof boxes) => list.filter((t) => t.user && at(t)).sort((p, q) => away(p) - away(q) || p.w * p.h - q.w * q.h);
    const flist = d.creator ? fieldsOf(d).filter((x) => wordKeys.includes(x.key)) : fieldsOf(d);
    const exactIn = (fs: typeof flist, text: Record<string, string>, n: string) => fs.find((x) => norm(text[x.key] ?? '') === n);
    const partIn = (fs: typeof flist, text: Record<string, string>, n: string) => fs.find((x) => n.length > 1 && norm(text[x.key] ?? '').includes(n));
    // Words typed on several lines: a tap on any of them is that box. Among boxes that share a line, the one whose other lines are nearest.
    const lineIn = (fs: typeof flist, text: Record<string, string>, n: string, at0?: { y: number }) => {
      const near = (v: string) => (at0 ? Math.min(...v.split('\n').map(norm).filter((l) => l && l !== n).flatMap((l) => boxes.filter((t) => norm(t.text) === l).map((t) => Math.abs(t.y - at0.y)))) : 0);
      return fs.filter((x) => (text[x.key] ?? '').includes('\n') && text[x.key].split('\n').some((l) => norm(l) === n)).sort((p, q) => near(text[p.key]) - near(text[q.key]))[0];
    };
    const matchIn = (fs: typeof flist, text: Record<string, string>, n: string, at0?: { y: number }) => exactIn(fs, text, n) ?? lineIn(fs, text, n, at0) ?? partIn(fs, text, n);
    // Two slides can hold the same words (the bank starts over on a long post): the tapped slide's fields go first.
    const onTapped = seqOn ? flist.filter((x) => pageOfKey(d, x.key) === Math.floor(ux / SLIDE_W)) : [];
    const match = (text: Record<string, string>, n: string, at0?: { y: number }) => matchIn(onTapped, text, n, at0) ?? matchIn(flist, text, n, at0);
    const pick = (list: typeof boxes, text: Record<string, string>) => {
      for (const t of hits(list)) {
        const m = match(text, norm(t.text), t);
        if (m) return m;
      }
      return undefined;
    };
    let f = pick(boxes, d.text);
    if (!f && d.creator) {
      // A grey placeholder is not a logged word: draw once more with every empty box holding its placeholder, and look there.
      const filled = { ...d.text };
      const words = docOf(d)?.fields;
      for (const x of flist) {
        const hint = words?.find((w) => w.key === x.key.slice(x.key.indexOf('.') + 1))?.placeholder?.[liveKit().lang === 'hi' ? 1 : 0] ?? x.placeholder;
        if (!filled[x.key]?.trim() && hint) filled[x.key] = hint;
      }
        f = pick(textBoxes({ ...draftInput(d, true), photos: base, text: filled, watermark: false }), filled);
    }
    return !!f && typeIn(f.key);
  };
  // Share's "not finished" button (creator/missing.ts): open that box, or that word's field.
  const goRef = useRef<(to: Goto) => void>(() => {});
  goRef.current = (to) => {
    if ('key' in to) {
      pickTool('words', false);
      return typeInBox(to.key);
    }
    setCrItem(to.item);
    pickTool('photos', false);
    openSlot(to.slot);
  };
  useEffect(() => {
    const on = (e: Event) => goRef.current((e as CustomEvent<Goto>).detail);
    window.addEventListener(GOTO, on);
    return () => window.removeEventListener(GOTO, on);
  }, []);
  const tapSlot = (slot: number, empty: boolean) => {
    if (slot < 0 || slot >= shown) return setSel(null);
    setCoach(false);
    if (takeSwap(slot)) return;
    if (empty || !d.raw[slot]) return openSlot(slot);
    // A second tap on the picked photo lets it go.
    if (photoPicked && sel === slot) return setSel(null);
    setSel(slot);
    if (d.creator) setCrItem(Math.max(0, crItems(d).findIndex((it) => it.slot === slot || it.slot2 === slot)));
    pickTool('photos', false);
  };
  // Templates that paint photos their own way: no dragging there. (Single spots that frame themselves are found on screen.)
  const fixedTpl = ['glitch', 'w3-ekdor', 'w3-wrapped12-reel'].includes(d.tpl.id) || d.creator?.job === 'cr-love';
  const [fixedSpot, setFixedSpot] = useState(false);
  useEffect(() => {
    setFixedSpot(false);
    if (sel === null) return;
    const id = window.setTimeout(() => setFixedSpot(slotFixed(sel)), 450);
    return () => window.clearTimeout(id);
  }, [sel, slide, d.tpl]);
  const photoFixed = fixedTpl || fixedSpot;
  const movable = photoPicked && !photoFixed;
  /** The frames of all photos when a drag began: where a cancelled one goes back to. */
  const cropWas = useRef<Partial<Draft>>({});
  const setPan = (slot: number, pan: Pan | null) =>
    set((x) => {
      if (!pan) return { ...x, ...cropWas.current };
      const crop = [...(x.crop ?? [])];
      crop[slot] = pan;
      return hold({ ...x, crop }, slot);
    });
  /** Top / Centre / Bottom is the person's own crop, so it holds the photo as dragging does. */
  const setBias = (slot: number, v: CropBias) => {
    haptic();
    set((x) => {
      const crop = [...(x.crop ?? [])];
      crop[slot] = v;
      return v === 'auto' ? { ...x, crop } : hold({ ...x, crop }, slot);
    });
  };
  const moved = sel !== null && typeof d.crop?.[sel] === 'object';
  const putBack = () =>
    sel !== null &&
    (haptic(),
    set((x) => {
      const crop = [...(x.crop ?? [])];
      crop[sel] = freshCrop(x);
      return { ...x, crop };
    }));
  // The box of the words being edited, outlined on the card in every state (the card never zooms: with the keyboard up it just fits the room left).
  const normTxt = (x: string) => x.replace(/[“”"✦…\s]+/g, ' ').trim().toLowerCase();
  /** A dry render of the card with these words; `shrunk` counts what the fit code had to shrink (wave0 kit's shrinkLog), `cut` what was
   *  left out: a painted string with a "…" nobody typed, or a painter that says so itself (wordCuts). */
  const dry = (text: Record<string, string>) => {
    const [runs0, cuts0] = [fitRuns.n, wordCuts.n];
    const kept = shrinkLog.splice(0); // the log is shared (QA reads it): hand it back as found
    const painted = textBoxes({ ...draftInput(d, true), photos: base, text, watermark: false });
    const shrunk = shrinkLog.splice(0).length;
    shrinkLog.push(...kept);
    const bare = (x: string) => x.replace(/[“”"✦\s]+/g, ' ').trim().toLowerCase();
    const typed = Object.values(text).map(bare);
    const cut = wordCuts.n - cuts0 + painted.filter((t) => t.text.includes('…') && !typed.some((v) => v.includes(bare(t.text)))).length;
    return { boxes: painted.filter((t) => t.user), shrunk, cut, tracked: fitRuns.n > runs0 };
  };
  /** The ring round all lines of wrapped words: from the first line on, each next piece of the same words that sits right under it. */
  const wrapped = <B extends { x: number; y: number; w: number; h: number; text: string }>(boxes: B[], first: B, val: string) => {
    let { x, y, w, h } = first;
    let rest = val;
    for (const t of boxes.slice(boxes.indexOf(first))) {
      const n = normTxt(t.text);
      if (!n || !rest.startsWith(n)) break;
      if (t !== first && (t.x >= x + w || t.x + t.w <= x || t.y < y || t.y - (y + h) > t.h)) break;
      rest = rest.slice(n.length).trim();
      const [r, b] = [Math.max(x + w, t.x + t.w), Math.max(y + h, t.y + t.h)];
      x = Math.min(x, t.x);
      y = Math.min(y, t.y);
      w = r - x;
      h = b - y;
    }
    return { x, y, w, h };
  };
  const wordInfo = () => {
    const f = fieldsOf(d).find((x) => x.key === wordKeyOk);
    const val = normTxt(d.text[f?.key ?? ''] ?? '');
    if (!f || !val) return undefined;
    const { boxes: drawn, shrunk, cut, tracked } = dry(d.text);
    const mine = placing ? findHomes(wordSlide).find((b) => fieldOfKey(b.key) === f.key) : undefined;
    // On the strip, as everything here.
    const X = wordSlide * SLIDE_W;
    const own = mine && { ...mine, x: mine.x + X, pieces: mine.pieces.map((q) => ({ ...q, x: q.x + X })) };
    const boxes: { x: number; y: number; w: number; h: number; text: string }[] = own?.pieces ?? drawn;
    // typed lines: the box of the first of them, so the ring starts at the top and holds every line
    const line1 = normTxt((d.text[f.key] ?? '').trim().split('\n')[0]);
    const boxIn = (list: typeof boxes) =>
      list.find((t) => normTxt(t.text) === val) ??
      list.find((t) => line1 !== val && normTxt(t.text) === line1) ??
      list.find((t) => normTxt(t.text).length > 1 && val.includes(normTxt(t.text))) ??
      list.find((t) => normTxt(t.text).includes(val));
    // The same words may also sit on another slide: this field's own slide first.
    const box = own ? { ...own, text: val } : (seqOn ? boxIn(boxes.filter((t) => Math.floor((t.x + t.w / 2) / SLIDE_W) === pageOfKey(d, f.key))) : undefined) ?? boxIn(boxes);
    // The card's lines of these words, top to bottom; the shrink is these words' own when the card shrinks less without them.
    const lens: number[] = [];
    let lastY = -1e9;
    // Only text that sits over the ringed box (another slide's label may repeat a word).
    const near = (t: { x: number; w: number }) => !!box && t.x < box.x + box.w && t.x + t.w > box.x;
    for (const t of boxes.filter((t) => near(t) && normTxt(t.text) && val.includes(normTxt(t.text))).sort((p, q) => p.y - q.y || p.x - q.x)) {
      // Words that share a baseline are one line (a template may draw a line word by word).
      if (t.y - lastY > t.h * 0.5) lens.push(0);
      lastY = t.y;
      lens[lens.length - 1] += normTxt(t.text).length;
    }
    const sum = lens.reduce((a, n) => a + n, 0) || 1;
    let run = 0;
    const ends = (lens.length ? lens : [1]).map((n) => (run += n) / sum);
    // These words' own doing: the card cuts or shrinks less without them. Only a fit code that reports shrinking (fitRuns) can say "smaller".
    const without = cut > 0 || (tracked && shrunk > 0) ? dry({ ...d.text, [f.key]: '' }) : null;
    const fit = !without ? null : cut > without.cut ? ('cut' as const) : tracked && shrunk > without.shrunk ? ('smaller' as const) : null;
    return { box: own ?? (box && wrapped(boxes, box, val)), ends, fit, key: f.key };
  };
  // Another field whose words sit on another slide of a carousel: the strip scrolls there once (the camera's own ease) and stays while typing; no zoom.
  const scrolledFor = useRef<string | null>(null);
  useEffect(() => {
    if (!open || tool !== 'words') {
      setActiveBox(null);
      setWordLines(null);
      scrolledFor.current = null;
      return;
    }
    if (!wordKeyOk) setActiveBox(null);
    const measure = () => placing && measureHomes();
    // Words measured before their font came in are measured again.
    document.fonts?.addEventListener('loadingdone', measure);
    const id = window.setTimeout(() => {
      measure();
      const info = wordInfo();
      const b = info?.box;
      ringT.current = -1;
      setActiveBox(b ? { x: b.x, y: b.y, w: b.w, h: b.h } : null);
      setWordLines(info ? { key: info.key, ends: info.ends, fit: info.fit } : null);
      if (!b || scrolledFor.current === wordKeyOk) return;
      scrolledFor.current = wordKeyOk;
      if (!carousel || whole) return;
      const at = Math.max(0, Math.min(pages - 1, Math.floor((b.x + b.w / 2) / SLIDE_W)));
      if (at !== slide) setSlide(at);
    }, 280);
    return () => (clearTimeout(id), document.fonts?.removeEventListener('loadingdone', measure));
  }, [open, tool, wordKeyOk, d.text, d.type, d.tpl, d.grid, d.creator, slide]); // eslint-disable-line react-hooks/exhaustive-deps
  // First open: a dashed pulse around the words that can be tapped.
  useEffect(() => {
    if (!coachOk) return;
    const id = window.setTimeout(() => {
      // Photos first: the words hit-test below runs a dry render that rewrites the photo spots.
      const cv = document.querySelector<HTMLCanvasElement>('.v2 .preview-canvas canvas');
      if (cv && cv.width) setIntroPhotos(slotBoxes().filter((b) => b.x0 + b.x1 > 0 && b.x0 + b.x1 < 2 * cv.width).slice(0, 3).map((b) => ({ left: (b.x0 / cv.width) * 100 + '%', top: (b.y0 / cv.height) * (vh / boxH) * 100 + '%', width: ((b.x1 - b.x0) / cv.width) * 100 + '%', height: ((b.y1 - b.y0) / cv.height) * (vh / boxH) * 100 + '%' })));
      const boxes = textBoxes({ ...draftInput(d, true), photos: base, watermark: false }).filter((t) => t.user);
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
    if (!el) return;
    const m = () => {
      // every row under the picture: a Creator carousel has two (format, slide chips), and the Swipe line is one too; a picture sized past one of
      // them pushes the chips under the sheet
      const rows = [...(outer?.querySelectorAll<HTMLElement>(':scope > .v2-pager, :scope > .swp-line') ?? [])].reduce((n, r) => n + r.offsetHeight, 0);
      if (outer) setBox({ w: outer.clientWidth, h: outer.clientHeight - rows - STAGE_PAD });
      else setBox({ w: el.clientWidth, h: el.clientHeight - STAGE_PAD });
    };
    m();
    const ro = new ResizeObserver(m);
    ro.observe(outer ? outer : el);
    if (pagerRef.current) ro.observe(pagerRef.current);
    // The line wraps to two on a narrow screen.
    const line = outer?.querySelector(':scope > .swp-line');
    if (line) ro.observe(line);
    return () => ro.disconnect();
  }, [carousel, kb, rowHidden, !!swpLine]); // eslint-disable-line react-hooks/exhaustive-deps
  // View geometry in design units: a story/puzzle shows the whole frame; a carousel shows one slide with a peek of its neighbours.
  const fz = designSize(d.tpl, layout);
  const sv = stripViewOf(d.tpl.seq?.slideH);
  const slideH = d.tpl.seq?.slideH ?? SLIDE_H;
  const vw = carousel ? sv.w : fz.w;
  const vh = carousel ? sv.h : fz.h;
  const vx = carousel ? slide * SLIDE_W + SLIDE_W / 2 - vw / 2 : 0;
  const vy = carousel ? slideH / 2 - vh / 2 : 0;
  // C: the empty bands above and below one slide are cut off, so the slide sits at the top of the stage.
  const cropU = carousel && !whole ? 27 : 0;
  // On screen the .preview box is this many units tall: the cropped row stretches it to end at the cut foot, short of the canvas. Percentages on it use this, not vh.
  const boxH = vh - cropU;
  const fitAr = carousel ? vw / (vh - 2 * cropU) : frameAr;
  const pw = box.w ? Math.max(kb ? 24 : 72, Math.min(box.w - (carousel ? 0 : 24), box.h * fitAr)) : 0;
  const kPx = pw / vw;
  // C carousel: the stage hugs the slide, so the slide chips sit right under it instead of at the bottom of the screen.
  const fitH = carousel && !whole && !kb && (open || desktop) && pw > 0 ? (vh - 2 * cropU) * kPx + STAGE_PAD : 0;
  // A: a detent change keeps the canvas at the size it has and glides the card with a CSS scale; the canvas is re-made at the new size
  // in idle time once the glide has settled (re-making it mid-change was a 100 to 130 ms frame on a slow phone).
  const [pwView, setPwView] = useState(0);
  const canGlide = !kb;
  useLayoutEffect(() => {
    if ((!canGlide || pwView === 0 || reducedMotion()) && pwView !== pw) setPwView(pw);
  }, [pw, canGlide, pwView]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!canGlide || pwView === 0 || Math.abs(pw - pwView) < 1) return;
    const w = window as unknown as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number };
    let id2 = 0;
    const id = window.setTimeout(() => {
      if (w.requestIdleCallback) id2 = w.requestIdleCallback(() => setPwView(pw), { timeout: 700 });
      else setPwView(pw);
    }, 380);
    return () => (clearTimeout(id), void id2);
  }, [pw, pwView, canGlide]);
  const pwRender = canGlide && pwView > 0 && !reducedMotion() ? pwView : pw;
  const kRender = pwRender / vw;
  const glideRef = useRef({ pw, pwRender });
  glideRef.current = { pw, pwRender };
  // No sheet (phone): the picture sits in the middle of the room between the header and the chips; with a sheet it hangs from the top as before.
  // One transform does both the glide's scale and the drop to the middle, so opening and closing the sheet is one movement. `laid` is the
  // layout box last seen: when it moves or is re-made, the picture first stays where it is on screen, then glides.
  const laid = useRef<{ top: number; w: number } | null>(null);
  const applyScale = () => {
    const el = prevRef.current;
    const fit = stageRef.current;
    if (!el || !fit) return;
    const { pw: a, pwRender: b } = glideRef.current;
    const k = b > 0 ? a / b : 1;
    const drop = open || desktop || kb ? 0 : Math.max(0, (fit.clientHeight - STAGE_PAD - el.offsetHeight * k) / 2);
    const was = laid.current;
    const now = { top: fit.offsetTop, w: el.offsetWidth };
    laid.current = now;
    // Nor under a cover that is about to land on the picture: it needs the picture's real place.
    const still = !was || !was.w || !now.w || kb || reducedMotion() || arriving();
    el.style.transformOrigin = 'top center';
    if (!still && (was.top !== now.top || was.w !== now.w)) {
      const m = new DOMMatrix(getComputedStyle(el).transform);
      el.style.transition = 'none';
      el.style.transform = `translateY(${m.f + was.top - now.top}px) scale(${(m.a * was.w) / now.w})`;
      void el.offsetHeight;
    }
    el.style.transition = still ? 'none' : 'transform 340ms cubic-bezier(.22,1,.36,1)';
    el.style.transform = drop < 0.5 && Math.abs(k - 1) < 0.002 ? '' : `translateY(${drop}px) scale(${k})`;
  };
  useLayoutEffect(applyScale, [pw, pwRender, open, kb, desktop, box]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (coach) {
      const id = window.setTimeout(() => setCoach(false), 7000);
      return () => clearTimeout(id);
    }
  }, [coach]);

  // ── The panels, as pieces: the classic editor and every v2 direction put the same controls in different places.
  // One look left and no options of its own: nothing to choose, so no Layout panel.
  const gridOpts = d.tpl.gridOptions;
  const layoutChoice = !!looks && (looks.length > 1 || (gridOpts?.spacing ?? true) || (gridOpts?.corners ?? true) || (gridOpts?.bg ?? true));
  const layoutBody = d.grid && looks && layoutChoice ? (
              <>
                <div className="layouts">
                  {looks.map((l, i) => (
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
                    label={looks[0].kind === 'scatter' ? s.border : s.spacing}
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
  // A picked type pack is the card's real face for these words, so the input shows it; Original keeps the app's own input font (a template's fonts are not exposed per field).
  const face = d.type.pack === 'original' ? undefined : packFace(packOf(d.type.pack));
  // S3.2: the item the Words list is on (shared with the Items panel); the lines of the other items are left out of the list.
  const crAll = crItems(d);
  const crCur = useCrItem(crAll.length);
  const crOther = new Set(d.creator && crAll.length > 1 ? crAll.filter((_, i) => i !== crCur).map((it) => it.id) : []);
  // One rule for the preview's place: adding, replacing or tapping an item shows its slide (`want` is its photo spot, which may not exist yet).
  const lastCur = useRef(crCur);
  useEffect(() => {
    if (lastCur.current === crCur) return;
    lastCur.current = crCur;
    const at = crAll[crCur]?.slot;
    if (at !== null && at !== undefined) setWant(at);
  }, [crCur]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (want === null || !seqOn) return;
    const at = pgs.findIndex((g) => g.some((p) => p.slots.includes(want)));
    if (at < 0) return;
    setWant(null);
    setSlide(at);
  }, [want, seqOn, pgs]);
  const wordsBody = (
<>
                {d.tpl.copy?.hinglish && !(cr && (copySet === 'custom' || mineRef.current || JSON.stringify(copyText(d.tpl, 'hinglish', layout, d.seq)) === JSON.stringify(copyText(d.tpl, 'en', layout, d.seq)))) && (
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
                {cr && d.creator && <ItemChips d={d} hi={lang === 'hi'} />}
                {(cr ? wordFields(d) : fields).map((f, i) => {
                  const warn = warns.find((w) => w.key === f.key);
                  // S3.2: with several items the list shows the item being edited (plus the lines every item shares); the keyboard bar still walks every line.
                  if (cr && (wordHidden(d, f.key) || (!kb && crOther.has(f.key.split('.')[0]) && f.key.includes('.')))) return null;
                  const off = !!cr && isOptional(d, f.key) && !isShown(d, f.key);
                  return (
                    <Fragment key={f.key}>
                      {f.group && (
                        <div className="fgroup" data-slide={seqOn ? pageOfKey(d, f.key) : undefined}>
                          {lang === 'hi' ? f.group[1] : f.group[0]}
                        </div>
                      )}
                      {placing && !kb && wordKeyOk === f.key && (
                        <WordTools
                          s={s}
                          size={own && ownRange ? { now: sizeNow(own, placeNow(placeKey(f.key))), range: ownRange } : null}
                          onHold={(on) => (sizeFrom.current = on ? wordInput : null)}
                          onSize={sizeTo}
                          turn={own ? { now: placeNow(own.key)?.r ?? 0 } : null}
                          onTurn={turnTo}
                          side={own && hasRows(own) ? { now: placeNow(placeKey(f.key))?.al ?? rowSide(own) } : null}
                          onSide={lineUp}
                          onRemove={own && (() => removeWords(f.key))}
                        />
                      )}
                      {!kb && wordKeyOk === f.key && onMany && <p className="hint w-many">{s.wordsOnMany}</p>}
                      {/* htmlFor: a tap on the name goes to the box, never to the switch or Put back, which stand before it */}
                      <label htmlFor={`${wordId}-${f.key}`} className={'field' + (wordKeyOk === f.key || (kb && wsel.key === f.key) ? ' cur' : '') + (off ? ' off' : '')} data-at={wsel.key === f.key || undefined} style={{ '--i': i } as CSSProperties}>
                        <span>{lang === 'hi' ? f.labelHi : f.label}</span>
                        {placing && wordKeyOk === f.key && isLocked(f.key) && <em className="w-fixed">{whyLocked(f.key)}</em>}
                        {placing && wordKeyOk === f.key && (placeNow(placeKey(f.key)) || (!d.text[f.key]?.trim() && wordsWere.current[f.key] && !isLocked(f.key))) && (
                          <button type="button" className="w-back" onPointerDown={(e) => e.preventDefault()} onMouseDown={(e) => e.preventDefault()} onClick={(e) => (e.preventDefault(), wordBack(f.key))}>
                            {s.wordsPutBack}
                          </button>
                        )}
                        {cr && isOptional(d, f.key) && <ShowToggle d={d} set={set} k={f.key} hi={lang === 'hi'} />}
                        {off ? (
                          <em className="cr-hid" onClick={(e) => (e.preventDefault(), set((x) => (x.creator ? { ...x, creator: { ...x.creator, show: { ...x.creator.show, [f.key]: true } } } : x)))}>
                            {lang === 'hi' ? 'छिपा है · जोड़ने के लिए टैप करें' : 'Hidden · tap to add'}
                          </em>
                        ) : takesEnter(d.tpl.id, f) || f.multiline ? (
                          <textarea
                            id={`${wordId}-${f.key}`}
                            rows={f.multiline ? 2 : 1}
                            className={f.multiline ? undefined : 'grow'}
                            ref={f.multiline ? undefined : growBox}
                            enterKeyHint={takesEnter(d.tpl.id, f) ? 'enter' : undefined}
                            value={d.text[f.key] ?? ''}
                            maxLength={maxOf(f)}
                            autoCapitalize={f.placeholder?.startsWith('@') ? 'none' : undefined}
                            placeholder={cr ? crHint(d, f, lang === 'hi') : f.placeholder}
                            data-key={f.key}
                            style={face}
                            onFocus={(e) => (chooseWords(f.key, 'typing'), setCaret(e.currentTarget.selectionStart ?? 0))}
                            onBlur={() => boxLeft(f.key)}
                            onSelect={(e) => setCaret(e.currentTarget.selectionStart ?? 0)}
                            onChange={(e) => (setCaret(e.target.selectionStart ?? 0), editText(f.key, e.target.value.replace(/\r\n?/g, '\n').replace(/\n/g, takesEnter(d.tpl.id, f) ? '\n' : ' ')))}
                          />
                        ) : (
                          <input
                            id={`${wordId}-${f.key}`}
                            // an older draft may hold a break here: an input would drop it and glue the words
                            value={(d.text[f.key] ?? '').replace(/[\r\n]+/g, ' ')}
                            maxLength={maxOf(f)}
                            placeholder={cr ? crHint(d, f, lang === 'hi') : f.placeholder}
                            autoCapitalize={f.placeholder?.startsWith('@') ? 'none' : undefined}
                            data-key={f.key}
                            style={face}
                            onFocus={(e) => (chooseWords(f.key, 'typing'), setCaret(e.currentTarget.selectionStart ?? 0))}
                            onBlur={() => boxLeft(f.key)}
                            onSelect={(e) => setCaret(e.currentTarget.selectionStart ?? 0)}
                            onPaste={(e) => {
                              // a one-line input would glue pasted lines together ("chaiand"): a break becomes a space
                              const clip = e.clipboardData.getData('text');
                              if (!/[\r\n]/.test(clip)) return;
                              e.preventDefault();
                              const el = e.currentTarget;
                              const [from, to] = [el.selectionStart ?? el.value.length, el.selectionEnd ?? el.value.length];
                              const add = clip.replace(/\s*[\r\n]+\s*/g, ' ').slice(0, Math.max(0, maxOf(f) - el.value.length + (to - from)));
                              el.setRangeText(add, from, to, 'end');
                              setCaret(from + add.length);
                              editText(f.key, el.value);
                            }}
                            onChange={(e) => (setCaret(e.target.selectionStart ?? 0), editText(f.key, e.target.value))}
                          />
                        )}
                        {warn && <em className="count-warn">{countWarnText(warn)}</em>}
                        {!kb && wordKeyOk === f.key && !off && (d.text[f.key] ?? '').length >= maxOf(f) && <em className="count-warn">{t2.full(maxOf(f))}</em>}
                      </label>
                      {placing && !kb && wordKeyOk === f.key && anyPlaced && (
                        <div className="w-acts">
                          <button type="button" className="chip" onClick={allBack}>
                            {s.wordsAllBack}
                          </button>
                        </div>
                      )}
                      {cr && !kb && !off && <PhraseChips d={d} k={f.key} hi={lang === 'hi'} pick={(v) => editText(f.key, v)} />}
                    </Fragment>
                  );
                })}
                {cr && d.creator && <TextOptions d={d} set={set} hi={lang === 'hi'} />}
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
                      const glyph = packFace(p);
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

  // A Reel moves: the outline of the words being edited shows only while those words are on screen (a caption that has left would leave it floating over nothing).
  const ringRef = useRef<HTMLDivElement>(null);
  const ringT = useRef(-1);
  const ringTime =
    d.tpl.beat && tool === 'words'
      ? (t: number) => {
          const el = ringRef.current;
          if (!el || (t >= ringT.current && t - ringT.current < 0.1)) return;
          ringT.current = t;
          const f = fieldsOf(d).find((x) => x.key === wordKeyOk);
          const val = normTxt(d.text[f?.key ?? ''] ?? '');
          if (!f || !val) return;
          const boxes = textBoxes({ ...draftInput(d, true), photos: base, watermark: false, reel: reelOf(d, mctx.beat) }, t).filter((b) => b.user);
          const seen = boxes.some((b) => normTxt(b.text) === val) || boxes.some((b) => normTxt(b.text).length > 1 && val.includes(normTxt(b.text))) || boxes.some((b) => normTxt(b.text).includes(val));
          el.style.visibility = seen ? '' : 'hidden';
        }
      : undefined;
  /** A box in design units as a rectangle on the preview, in percent of the view. */
  const boxStyle = (b: { x: number; y: number; w: number; h: number }, pad: number): CSSProperties => ({
    left: `${((b.x - pad - vx) / vw) * 100}%`,
    top: `${((b.y - pad - vy) / boxH) * 100}%`,
    width: `${((b.w + 2 * pad) / vw) * 100}%`,
    height: `${((b.h + 2 * pad) / boxH) * 100}%`,
  });
  const previewBox = (
          <div
            className={'preview' + (carousel ? ' carousel strip' : '') + (puzzle ? ' puzzle' : '')}
            style={{ '--ar': frameAr, ...(pw ? { '--pw': pwRender + 'px' } : {}) } as CSSProperties}
            onContextMenu={(e) => e.preventDefault()}
            data-reel={d.tpl.beat ? `${(d.reel ?? DEFAULT_REEL).len}:${(d.reel ?? DEFAULT_REEL).tr}` : undefined}
            data-secs={d.tpl.beat ? reelSeconds(d, mctx.beat) : undefined}
            data-mstart={d.tpl.beat && mctx.state === 'ready' ? mctx.start.toFixed(4) : undefined}
          >
            <LiveCanvas
              key={profile ? 'profile' : 'plain'}
              className="preview-canvas"
              vtName={`card-${d.tpl.id}`}
              holdIntro
              opensAtRest={fromPhotos}
              maxDpr={1.5}
              replayKey={d.tpl.id + ':' + d.type.motion + ':' + replay.k}
              replayFrom={replay.from}
              onTapAt={(ux, uy) => {
                const hit = tapWords(ux, uy);
                // With something selected, a tap that misses the words only lets go: no photo is picked, no picker opens.
                if (!hit && chosen) return letGo(), true;
                if (hit) setSel(null); // the words are picked now, not the photo
                // words that can be moved are picked, not played: the clip would lie over them
                if (!(placing && hit)) setTapPlay((k) => k + 1);
                return hit;
              }}
              fadeKey={fadeKey}
              slide={slide}
              profile={profile}
              strip={carousel}
              whole={whole}
              onSlide={go}
              onZoom={(i) => {
                haptic();
                if (i !== slide && !swapping) setSel(null);
                setSlide(i);
                setWhole(false);
              }}
              onHold={setHolding}
              onTapSlot={tapSlot}
              words={placing && !whole ? { still: held || (wordsOpen && !strip && !whole), press: pressWord, pinch: pinchWords, hand: handFingers, live: wordStore.get, onStrip: () => setWsel((w) => (w.at === 'picked' ? { at: 'none', key: w.key } : w)) } : undefined}
              panSlot={movable ? sel! : undefined}
              ringSlot={photoPicked ? sel! : undefined}
              onPan={setPan}
              onPanning={(on) => {
                if (on) cropWas.current = { crop: d.crop, ...(d.pick ? { held: d.held, line: d.line, again: d.again } : {}) };
                setPanning(on);
              }}
              onMark={setNote}
              onTime={ringTime}
              input={{
                ...draftInput(d, true),
                photos: previewPhotos,
                watermark: d.watermark,
                guides: puzzle && !profile,
                // a Creator post shows its soft-photo "!" on the item thumbnails only (the dot on the picture sat on the loud element, H8)
                marks: tab === 'photos' && !d.creator ? softSlots : undefined,
                creator: (() => { const cd = creatorDraw(d, true); return cd && { ...cd, htmlChips: true }; })(),
                reel: reelOf(d, mctx.beat),
              }}
              audioClock={mctx.state === 'ready' ? reelClock : undefined}
              audioStart={mctx.start}
            />
            {!!d.tpl.beat && mctx.state === 'ready' && mctx.m && mctx.m.vol > 0 && !previewOpen && (
              <button className={'mu-pill' + (sound.playing ? ' on' : '') + (d.creator ? ' mini' : '')} onClick={sound.toggle} aria-pressed={sound.playing} aria-label={sound.playing ? mstr.playing(mctx.song?.title ?? '') : mstr.play}>
                <span>{d.creator ? (sound.playing ? '❚❚' : '♪') : sound.playing ? mstr.playing(mctx.song?.title ?? '') : mstr.play}</span>
              </button>
            )}
            <span className={'badge' + (holding && d.filter !== 'original' ? ' show' : '')}>Original</span>
            {d.creator && !whole && <PreviewChips d={d} hi={lang === 'hi'} onFrame={() => { openLookSub(d.creator!.job, 'frame'); pickTool('look', false); }} onItems={() => pickTool('items', false)} />}
            {d.creator && creatorR1() && (
              <MotionPlay
                input={{ ...draftInput(d), photos: previewPhotos, watermark: false }}
                slide={slide}
                editKey={d}
                reel={d.reel}
                fingers={held ? wordStore : undefined}
                playKey={JSON.stringify([d.text, d.type, d.accent, d.creator, d.reel?.music, d.reel?.motion])}
                tapKey={tapPlay}
                hidden={whole || profile || d.creator.fmt === 'reel916' || !d.tpl.seq}
                label={LOOK_STR[lang === 'hi' ? 'hi' : 'en'].playMotion}
                stopLabel={LOOK_STR[lang === 'hi' ? 'hi' : 'en'].stopMotion}
              />
            )}
            {safeOn && <SafeOverlay preset={safePreset} boxes={lint} s={s} />}
            {placing && !whole && wordSlide === (seqOn ? slide : 0) && (
              <WordBox store={wordStore} box={picked && wordsOpen ? placedBox(picked, placeNow(picked.key)) : null} turn={picked && placeNow(picked.key)?.r} at={(b, pad) => boxStyle({ ...b, x: b.x + wordSlide * SLIDE_W }, pad)}>
                <i key={wordKeyOk} className="v2-ping" />
                {own && held && <WordHandles key={'h' + own.key} store={wordStore} box={((r) => ({ ...r, x: r.x + wordSlide * SLIDE_W }))(placedBox(own, placeNow(own.key)))} turn={placeNow(own.key)?.r} sides={hasSides(d.tpl, own.key)} view={{ x: vx, y: vy, w: vw, dx: wordSlide * SLIDE_W }} grab={grabWords} onTap={tapWords} hand={handFingers} />}
              </WordBox>
            )}
            {!placing && !whole && activeBox && wordKeyOk && <div ref={ringRef} className="v2-outline" style={boxStyle(activeBox, 4)}><i key={wordKeyOk} className="v2-ping" /></div>}
            {!whole && introBoxes.map((b, i) => <div key={i} className="v2-intro" style={boxStyle(b, 6)} />)}
            {!whole && tool !== 'words' && introPhotos.map((b, i) => <div key={'p' + i} className="v2-intro photo" style={b} />)}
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
  const wordSolo = kb;
  const photosH = (
    <>
      <div className="pstrip">
      <div className={'hrow' + (' fade')}>
        {seqOn && (d.spare?.length ?? 0) > 0 && (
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
        <button className={'h-add' + (postFull ? ' full' : '')} onClick={pickMore}>
          {!postFull && <Ico n="plus" />}
          <span>{postFull ? t2.tileFull : t2.add}</span>
          {/* The header's own two numbers (and the tray's spots), not the most the design could ever take. */}
          {userCount > 0 && <em>{d.creator ? `${Math.min(userCount, cap)}/${cap}` : `${filledCounted}/${counted}`}</em>}
        </button>
        {(() => {
          const imgs = slotImages(d, tiers, samples);
          return order.map((i, pos) => {
          const img = imgs[i];
          return (
            <div className="h-slot" key={i}>
              <button
                className={'h-thumb' + (sel === i ? ' on' : '') + (busy.includes(i) ? ' loading' : '')}
                aria-label={i === back ? s.background : s.photoCount(pos + 1, counted)}
                onClick={() => {
                  haptic();
                  if (takeSwap(i)) return;
                  if (!d.raw[i]) {
                    slotRef.current = i;
                    oneRef.current?.click();
                  } else {
                    // (after goToPhoto: turning the strip lets a picked photo go)
                    if (sel !== i) goToPhoto(i);
                    setSel(sel === i ? null : i);
                  }
                }}
              >
                <Thumb img={img} ver={seen} className="slot-img" />
                {/* The photo behind the whole post is not one of the counted ones: it says what it is instead of a number. */}
                {i === back ? <span className="slot-bg">{s.background}</span> : <span className="slot-n">{pos + 1}</span>}
                {!d.raw[i] && <span className="slot-tag">{i === back ? s.optional : s.sample}</span>}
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
      </div>
      </div>
      {swapping && (
        <div className="hrow h-actions">
          <button className="chip on" aria-pressed="true" onClick={onSwap}>
            ⇄ {s.swap}
          </button>
          <span className="swap-ask" role="status">{s.swapWith}</span>
        </div>
      )}
      {!swapping && sel !== null && d.raw[sel] && (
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
          {/* Remove and Swap before the crop control: both are on screen without sliding. */}
          <button className="chip danger" onClick={() => removePhoto(sel)}>
            {t2.remove}
          </button>
          {d.raw.length > 1 && (
            <button className="chip" onClick={onSwap}>
              ⇄ {s.swap}
            </button>
          )}
          {moved && (
            <button className="chip put-back" onClick={putBack}>
              {t2.putBack}
            </button>
          )}
          {photoFixed && <span className="pan-note">{t2.noMove}</span>}
          <Seg<CropBias>
            className="crop-seg"
            value={pickOf(d.crop?.[sel])}
            options={[
              { id: 'auto', label: s.cropAuto },
              { id: 'top', label: s.cropTop },
              { id: 'centre', label: s.cropCentre },
              { id: 'bottom', label: s.cropBottom },
            ]}
            onChange={(v) => setBias(sel, v)}
          />
        </div>
      )}
      {/* With a photo chosen its own actions take this place: both rows do not fit in the half sheet. */}
      {!(sel !== null && d.raw[sel]) && swpButtons}
      {loadError && <p className="warn photo-error">{s.photoError}</p>}
    </>
  );
  // The arrows and the tick must not take the focus: the layout would change under the finger.
  const keepFocus = (ev: { preventDefault: () => void }) => ev.preventDefault();
  /** The words of the one row above the keyboard; it stays while the keyboard is still going. */
  const soloKey = wordKeyOk ?? wsel.key;
  const wordsPanel = (
    <div className={'words' + (wordSolo ? ' solo' : '') + (d.creator ? ' cr' : '')}>
      {wordSolo && (
        <button className="wprev round" onPointerDown={keepFocus} onMouseDown={keepFocus} onClick={() => moveWord(-1)} aria-label={t2.prev}>
          ‹
        </button>
      )}
      <div className="fields">{wordsBody}</div>
      {wordSolo && (
        <button className="wnext round" onPointerDown={keepFocus} onMouseDown={keepFocus} onClick={() => moveWord(1)} aria-label={t2.next}>
          ›
        </button>
      )}
      {/* A Creator post: the header row over the input is "Name · line n of m" with the fit chip (creator/tools.tsx, screens 29-30) */}
      {wordSolo && cr && soloKey && (() => {
        const f = fields.find((x) => x.key === soloKey);
        let line: { at: number; of: number } | undefined;
        if (wordLines && wordLines.key === soloKey) {
          const v = d.text[soloKey] ?? '';
          const r = normTxt(v.slice(0, caret)).length / Math.max(1, normTxt(v).length);
          const at = wordLines.ends.findIndex((e) => r <= e + 1e-9);
          line = { at: at < 0 ? wordLines.ends.length : at + 1, of: wordLines.ends.length };
        }
        return wordsMeter(d, soloKey, { label: f ? (lang === 'hi' ? f.labelHi : f.label) : '', line, lineOf: t2.lineOf });
      })()}
      {wordSolo && (() => {
        const f = fields.find((x) => x.key === wordKeyOk);
        if (!f || (d.text[f.key] ?? '').length < maxOf(f)) return null;
        return <p className="wfull" role="status">{t2.full(maxOf(f))}</p>;
      })()}
      {wordSolo && !cr && wordLines && wordLines.key === wordKeyOk && (() => {
        const v = d.text[wordKeyOk] ?? '';
        const r = normTxt(v.slice(0, caret)).length / Math.max(1, normTxt(v).length);
        const at = wordLines.ends.findIndex((e) => r <= e + 1e-9);
        return (
          <p className="wstat" role="status" aria-live="polite">
            {t2.lineOf(at < 0 ? wordLines.ends.length : at + 1, wordLines.ends.length)}
            {wordLines.fit && (
              <>
                {' · '}
                <span className="shr">{wordLines.fit === 'cut' ? t2.cut : t2.smaller}</span>
              </>
            )}
          </p>
        );
      })()}
      {wordSolo && (
        <button className="wdone round" onPointerDown={keepFocus} onMouseDown={keepFocus} onClick={() => (document.activeElement as HTMLElement | null)?.blur()} aria-label={t2.howGot}>
          ✓
        </button>
      )}
    </div>
  );
  // A: the same keyed pieces in half and full, so a detent change keeps the filter thumbnails mounted instead of re-making them.
  // The Transitions tiles play on the draft's first two photos (the samples until the person adds their own).
  const reelPhotos = useMemo(() => (userCount > 0 ? base.filter((_, i) => d.raw[i]) : base).slice(0, 2), [base, d.raw, userCount]);
  const reelBlock = d.tpl.beat ? <ReelPanel tpl={d.tpl} reel={d.reel} lang={lang === 'hi' ? 'hi' : 'en'} photos={reelPhotos} onChange={setReel} withLength={false} songMotion={mctx.beat?.motion} video /> : null;
  const lookStackA = [
    reelBlock && <Fragment key="reel">{reelBlock}</Fragment>,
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
  // A cut Reel with 2+ photos cuts evenly (no drum rolls); otherwise rolls count unless the strength is calm (Look Motion first, as in the plan).
  const framed = d.tpl.beat?.split === 'framed';
  const evenCuts = framed && previewPhotos.filter((p) => p && !(p as { ph?: unknown }).ph && !(p as { fill?: unknown }).fill).length > 1;
  const stripStrength = strengthOf({ creator: framed && d.creator ? (d.creator.look.motion ?? 'lively') : undefined, reel: d.reel?.motion, song: mctx.beat?.motion });
  const stripFills = !d.tpl.beat || evenCuts ? 'off' : stripStrength === 'calm' ? 'dim' : 'on';
  const musicBlock = musicOn ? (
    <MusicPanel
      tpl={d.tpl}
      reel={d.reel}
      lang={lang === 'hi' ? 'hi' : 'en'}
      ctx={d.creator && !d.tpl.beat ? { ...mctx, seconds: crClipSecs(mctx.beat) || mctx.seconds } : mctx}
      playing={!!d.tpl.beat && sound.playing}
      onAdd={() => setAddOpen(true)}
      onUse={(song) => void useSong(song)}
      onMusic={setMusic}
      onLen={(len) => setReel({ len })}
      feedOnly={d.creator?.fmt === 'feed45'}
      statusOnly={!!d.creator && !JOBS[d.creator.job].formats.some((f) => f === 'reel916' || f === 'story916')}
      fills={stripFills}
    />
  ) : null;
  const subLabel = (x: Sub) => (x === 'reel' ? REEL_STRINGS[lang === 'hi' ? 'hi' : 'en'].tab : x === 'layout' ? s.tabLayout : x === 'filter' ? s.tabFilter : x === 'colour' ? s.tabColour : t2.tool.type);
  const subBody = (x: Sub) => (x === 'reel' ? reelBlock : x === 'layout' ? layoutBody : x === 'filter' ? filterBody : x === 'colour' ? colourBody : typeBody);
  // Half detent: a Look tool with more than one part (layouts; a Reel's length and transitions) gets a row of sub tabs.
  const lookSubs: Sub[] = d.tpl.beat ? ['reel', 'filter'] : layoutBody ? ['layout', 'filter'] : [];
  /** `bare`: the measuring copy's filter row, without its thumbnails (see the half height below). */
  const lookHalf = (shown: Sub, bare = false) => [
    lookSubs.length > 0 && (
      <div className="hrow subs" role="tablist" key="subs">
        {lookSubs.map((x) => (
          <button key={x} role="tab" aria-selected={shown === x} className={'chip' + (shown === x ? ' on' : '')} onClick={() => pickSub(x)}>
            {subLabel(x)}
          </button>
        ))}
      </div>
    ),
    <Fragment key={shown}>{bare && shown === 'filter' ? <div className="filters" /> : subBody(shown)}</Fragment>,
  ];
  /** The panel of a tool: the full-height body in the sheet (and on desktop), or one horizontal strip at the half detent. */
  const panelOf = (t: Tool, horizontal: boolean) => {
    if (cr && t === 'look') return cr.look(horizontal);
    if (cr && t === 'items') return cr.items();
    if (t === 'photos') return horizontal ? photosH : photoGrid;
    if (t === 'words') return wordsPanel;
    if (t === 'music') return musicBlock;
    if (t === 'look') return horizontal ? lookHalf(lookSubs.includes(sub) ? sub : 'filter') : lookStackA;
    return t === 'colour' ? colourBody : typeBody;
  };
  // ── Direction A: the sheet. Detents: closed (tool bar only) · half · full. The preview is never covered: the sheet is part of the layout and
  // the preview sits at the top, at a size that never drops below the floor (see editor-v2.css: --a-floor).
  const sheetRef = useRef<HTMLDivElement>(null);
  const sheetTop = useRef<number | null>(null);
  type DragState = { y: number; t: number; s: { y: number; t: number }[]; cur: 'half' | 'full'; curH: number; halfH: number; fullH: number; sFull: number };
  const drag = useRef<DragState | null>(null);
  /** B-044: ONE half height per template: as tall as the tallest of the one-row tools (Photos, Colour, Look and each of its sub tabs, a Reel's too), never above the half cap
   *  (CSS, --a-half). Measured once from a hidden copy of those panels when the editor opens, and again when their rows can change (language, layouts,
   *  window width, fonts), never per tool: switching tools at half does not move the sheet. Words, Type and Music are taller than a strip
   *  and scroll inside it; a Reel's Look is taller than the cap, so a Reel's half is the cap. A carousel keeps the cap: its stage is as wide as the screen, so a lower sheet only adds a void.
   *  The same post gets the same height whenever this is measured, so nothing that depends on the moment counts: the filter thumbnails (made late; a new post
   *  is measured before it has any), the header's title and hints (its height is the padding plus a button), and the open tool. */
  const [halfFitH, setHalfFitH] = useState<number | null>(null);
  const [fitFor, setFitFor] = useState<boolean | null>(null); // which tool the half height was last measured for (Items or the rest)
  const [measure, setMeasure] = useState(true); // the hidden copy is in the page only while it is being read
  const ghostRef = useRef<HTMLDivElement>(null);
  const fitCover = !desktop && (!carousel || !!cr); // a Creator post's half is its Look's rows exactly, carousel or not (Design DA S3)
  // The Items panel (strip + per-frame) is taller than one Look row: on Items the half fits Items, on the other tools it fits the Look rows (no empty band under either).
  const onItems = !!cr && tool === 'items';
  const fitDeps = [lang, !!layoutBody, fitCover, onItems];
  // A layout effect, ahead of the measuring one: as a passive effect it asked again on mount before React had rendered the measure's `false`, so
  // the state never changed, the copy stayed in the sheet for good and no later ask (fonts, width) measured again.
  useLayoutEffect(() => setMeasure(true), fitDeps); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    let w = window.innerWidth;
    const again = () => window.innerWidth !== w && ((w = window.innerWidth), setMeasure(true)); // a keyboard changes the height, not the width
    window.addEventListener('resize', again);
    void document.fonts?.ready.then(() => setMeasure(true));
    return () => window.removeEventListener('resize', again);
  }, []);
  useLayoutEffect(() => {
    const g = ghostRef.current;
    const head = sheetRef.current?.querySelector<HTMLElement>('.a-head');
    if ((!measure && fitFor === onItems) || !g || !head) return; // no sheet yet (closed) or the keyboard is up: stays due
    const rows = [...g.querySelectorAll<HTMLElement>('.a-body')].map((e) => e.offsetHeight);
    // sheet = top border + header + the tallest row panel
    const btn = head.querySelector<HTMLElement>('.a-exp'); // always there while the header is
    const cs = getComputedStyle(head);
    const headH = btn ? parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + btn.offsetHeight : head.offsetHeight;
    if (rows.length) setHalfFitH(Math.ceil(1 + headH + Math.max(...rows)));
    setMeasure(false);
    setFitFor(onItems);
  }, [measure, kb, open, onItems]); // eslint-disable-line react-hooks/exhaustive-deps
  const ghost = fitCover && (measure || fitFor !== onItems) && !kb && (
    <div className="a-ghost" ref={ghostRef} aria-hidden inert>
      {[
        ...(onItems || !cr ? [<Fragment key="p">{cr ? cr.items() : photosH}</Fragment>] : []),
        ...(cr ? [] : [<Fragment key="c">{colourBody}</Fragment>]), // a Creator post's colour lives inside its Look panel
        ...(cr ? (onItems ? [] : cr.subs.map((x) => <Fragment key={x}>{cr.look(true, x)}</Fragment>)) : (lookSubs.length ? lookSubs : (['filter'] as Sub[])).map((x) => <Fragment key={x}>{lookHalf(x, true)}</Fragment>)),
      ].map((n, i) => (
        <div className="a-scroll" key={i}>
          <div className="h-panel hz a-body">{n}</div>
        </div>
      ))}
    </div>
  );
  const toggleDetent = () => {
    haptic();
    setCoach(false);
    // A transition: React renders it in slices between frames instead of one 40+ ms task inside the click.
    startTransition(() => setDetent((x) => (x === 'half' ? 'full' : 'half')));
  };
  /** A drag moves the sheet only as far as the next detent (a little rubber-band past it), and the card scales down with it, so nothing ever covers the card. */
  const dragStart = (y: number) => {
    const el = sheetRef.current;
    if (!el) return;
    const probe = (c: string) => el.querySelector<HTMLElement>('.a-probe.' + c)?.offsetHeight ?? 0;
    const curH = el.offsetHeight;
    // At full the Preview-as row is hidden (stories), so the full height of a drag target counts that row back in.
    const fullH = probe('full') + (!carousel && !rowHidden ? 48 : 0);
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
    holdDraw(450);
    if (next === 'closed') (setOpen(false), setHowOpen(false), setDetent('half'));
    else setDetent(next);
    // The card's drag scale settles on the next frames (or snaps back when nothing changed).
    window.setTimeout(applyScale, 60);
  };
  const dragFns = useRef({ start: dragStart, move: dragMove, end: dragEnd });
  dragFns.current = { start: dragStart, move: dragMove, end: dragEnd };
  // A tool starts at its first row: the body is one element for every tool, so it kept the last tool's scrollTop and the new tool's first row sat cut under
  // the sheet title. (A detent change keeps the person's own scroll: the browser clamps it when the body no longer overflows.)
  useLayoutEffect(() => {
    const sc = sheetRef.current?.querySelector<HTMLElement>(':scope > .a-scroll'); // not the measuring copy's
    if (sc) sc.scrollTop = 0;
  }, [tool, open, howOpen]);
  // Pulling the body down while it is scrolled to the top (mostly vertical) drags the sheet too. All listeners are passive: a non-passive touchmove
  // on the body made every swipe wait for the main thread (a canvas re-render is 40 to 130 ms on a phone) before the browser could scroll.
  // Nothing needs preventDefault: at scrollTop 0 a downward pull scrolls nothing (.a-scroll has overscroll-behavior-y: none: no glow, no chain),
  // and while the sheet is being dragged the body is frozen with overflow hidden so a drag back up cannot scroll it too.
  useEffect(() => {
    const sc = sheetRef.current?.querySelector<HTMLElement>(':scope > .a-scroll'); // not the measuring copy's
    if (!sc) return;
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
          sc.style.overflowY = 'hidden';
          dragFns.current.start(y);
        } else return;
      }
      dragFns.current.move(y);
    };
    const te = (e: TouchEvent) => {
      if (on) dragFns.current.end(e.changedTouches[0].clientY, e.type === 'touchcancel');
      on = false;
      t0 = null;
      sc.style.overflowY = '';
    };
    const opt = { passive: true };
    sc.addEventListener('touchstart', ts, opt);
    sc.addEventListener('touchmove', tm, opt);
    sc.addEventListener('touchend', te, opt);
    sc.addEventListener('touchcancel', te, opt);
    return () => {
      sc.removeEventListener('touchstart', ts);
      sc.removeEventListener('touchmove', tm);
      sc.removeEventListener('touchend', te);
      sc.removeEventListener('touchcancel', te);
      sc.style.overflowY = '';
    };
  }, [open, howOpen, tool, detent, desktop]);
  // A body that scrolls inside the half sheet fades out at its bottom edge while there is more below (the cue Type, Words and a Reel's Look rely on).
  useEffect(() => {
    const el = sheetRef.current;
    const sc = el?.querySelector<HTMLElement>(':scope > .a-scroll');
    if (!el || !sc || !open || desktop) return;
    const mark = () => (sc.scrollHeight - sc.clientHeight - sc.scrollTop > 2 ? el.setAttribute('data-more', '') : el.removeAttribute('data-more'));
    mark();
    sc.addEventListener('scroll', mark, { passive: true });
    const ro = new ResizeObserver(mark);
    ro.observe(sc);
    if (sc.firstElementChild) ro.observe(sc.firstElementChild);
    return () => (sc.removeEventListener('scroll', mark), ro.disconnect());
  }, [open, desktop, tool, detent, howOpen, sub]);
  // The Look tab chips (Style · Size · Frame · Colours · Motion) run past the screen edge on a phone; while more is to the right they fade out there (CSS: [data-more-x]), so the row reads as scrollable.
  useEffect(() => {
    const el = sheetRef.current;
    if (!el || !open || desktop) return;
    const rows = [...el.querySelectorAll<HTMLElement>(':scope > .a-scroll .hrow.subs')];
    const mark = (r: HTMLElement) => (r.scrollWidth - r.clientWidth - r.scrollLeft > 2 ? r.setAttribute('data-more-x', '') : r.removeAttribute('data-more-x'));
    const on = rows.map((r) => {
      const f = () => mark(r);
      f();
      r.addEventListener('scroll', f, { passive: true });
      return () => r.removeEventListener('scroll', f);
    });
    const ro = new ResizeObserver(() => rows.forEach(mark));
    rows.forEach((r) => ro.observe(r));
    return () => (on.forEach((f) => f()), ro.disconnect());
  }, [open, desktop, tool, detent, howOpen, sub, lang]);
  const stop = (e: React.PointerEvent) => e.stopPropagation();
  const statusText = undo ? undo.label : (said ?? hint ?? (coach && coachOk && !narrow ? (wordy(d.tpl) ? t2.coachA : t2.coachPhoto) : null));
  const sheetTitle = howOpen ? t2.how : tool === 'items' ? `${toolLabel(onePhotoSet(d) ? 'photos' : 'items')} · ${shownItems(d, crAll, crCur).length}` : tool === 'photos' && !(narrow && detent === 'half') ? `${toolLabel('photos')} · ${filledCounted}/${counted}` : toolLabel(tool);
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
        {!statusText && !howOpen && tool === 'photos' && swp.on && !!d.spare?.length && (
          <small>{s.swp.photosCount(new Set(d.raw.flatMap((im) => im?.src ?? [])).size, d.spare.length)}</small>
        )}
      </span>
      {undo && (
        <button className="a-undo" onPointerDown={stop} onClick={undoNow}>
          {s.undo}
        </button>
      )}
      {!howOpen && !undo && !said && tool === 'photos' && detent === 'half' && !kb && (
        <button className="a-all" onPointerDown={stop} onClick={() => (haptic(), setDetent('full'))}>
          {t2.allPhotosOpen}
        </button>
      )}
      {narrow && carousel && !kb && !howOpen && !undo && !said && (
        <button className="a-all a-whole" onPointerDown={stop} aria-pressed={whole} aria-label={s.wholeStrip} onClick={() => (haptic(), setWhole((w) => !w))}>
          ↔
        </button>
      )}
      {howOpen && (
        <button className="a-exp" onPointerDown={stop} aria-label={t2.howGot} onClick={() => (haptic(), setHowOpen(false))}>
          ✕
        </button>
      )}
      {!kb && !howOpen && !undo && !said && (
        <button className="a-exp a-q" onPointerDown={stop} aria-label={t2.how} title={t2.how} aria-pressed={howOpen} onClick={() => (haptic(), setCoach(false), setHowOpen(true))}>
          ?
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
    if (!el) {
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
  }, [open, detent, desktop, kb, howOpen]);
  // The how-to card: today's guide for this template (or three generic lines), in the sheet so the picture stays in view.
  const howSteps = guide ? guide.steps.map((x) => x[lang === 'hi' ? 1 : 0]) : t2.howGeneric.filter((_, i) => i !== 1 || wordy(d.tpl));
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
          <p className="hint">{placeSpare(d, 0, wordSet(d)) ? t2.place : noRoom()}</p>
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
                  aria-label={i === back ? s.background : s.photoCount(pos + 1, counted)}
                  aria-pressed={sel === i}
                  onClick={() => {
                    haptic();
                    if (takeSwap(i)) return;
                    if (!real) {
                      slotRef.current = i;
                      oneRef.current?.click();
                    } else {
                      if (sel !== i) goToPhoto(i);
                      setSel(sel === i ? null : i);
                    }
                  }}
                >
                  <Thumb img={imgs[i]} ver={seen} className="slot-img" />
                  {i === back ? <span className="slot-bg">{s.background}</span> : <span className="slot-n">{pos + 1}</span>}
                  {!real && <span className="slot-tag">{i === back ? s.optional : s.sample}</span>}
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
        <button className={'pg-add' + (postFull ? ' full' : '')} onClick={pickMore}>
          {!postFull && <Ico n="plus" />}
          <span>{postFull ? t2.tileFull : t2.add2}</span>
        </button>
      </div>
      {!(sel !== null && d.raw[sel]) && userCount === 0 && <p className="hint pg-hint">{t2.sampleOnly}</p>}
      {swpButtons}
      {loadError && <p className="warn photo-error">{s.photoError}</p>}
    </div>
  );
  // The selected tile stays in view when the action bar pushes the grid up; the active slide chip stays in view on a narrow row.
  useEffect(() => {
    if (sel === null) return;
    const id = window.setTimeout(() => document.querySelector('.pg-tile.on')?.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' }), 80);
    return () => clearTimeout(id);
  }, [sel, detent]);
  useEffect(() => {
    if (!carousel) return;
    const id = window.setTimeout(() => document.querySelector<HTMLElement>('.a-row .nums .pchip.on')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' }), 60);
    return () => clearTimeout(id);
  }, [carousel, slide, pages, narrow, rowHidden]);
  const photoActions =
    sel !== null && d.raw[sel] ? (
          <div className="pg-actions" role="group" aria-label={sel === back ? s.background : s.photoCount(selPos + 1, counted)}>
            {cropOpen ? (
              <div className="hrow">
                <button className="chip ico" aria-label={t2.back} onClick={() => setCropOpen(false)}>
                  ‹
                </button>
                {moved && (
                  <button className="chip put-back" onClick={putBack}>
                    {t2.putBack}
                  </button>
                )}
                {photoFixed && <span className="pan-note">{t2.noMove}</span>}
                <Seg<CropBias>
                  className="crop-seg"
                  label={s.cropLabel}
                  value={pickOf(d.crop?.[sel])}
                  options={[
                    { id: 'auto', label: s.cropAuto },
                    { id: 'top', label: s.cropTop },
                    { id: 'centre', label: s.cropCentre },
                    { id: 'bottom', label: s.cropBottom },
                  ]}
                  onChange={(v) => setBias(sel, v)}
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
  const bar = (
    <nav className="v2-bar" aria-label={t2.tools}>
      {toolList.map((t) => {
        const on = tool === t && open && !howOpen;
        return (
          <button key={t} className={'v2-tool' + (on ? ' on' : '')} aria-pressed={on} onClick={() => pickTool(t)}>
            <span className="ico">
              <Ico n={t} />
            </span>
            <span className="lbl">{toolLabel(t)}</span>
          </button>
        );
      })}
    </nav>
  );
  const half = detent === 'half';
  /** A Reel's Look tool and Music at the half detent are more than one strip tall (a Creator Reel's Look is two strips, Look rows like every other Creator job): they are a body that scrolls inside the half sheet. */
  const reelOpen = ((!!d.tpl.beat && !cr && tool === 'look' && sub === 'reel') || (musicOn && tool === 'music')) && half;
  const dockPanel =
    open || desktop ? (
      !desktop ? (
        <div
          ref={sheetRef}
          className={'a-sheet ' + detent + (wordSolo && tool === 'words' ? ' solo' : '')}
          role="tabpanel"
          data-tool={tool}
          style={halfFitH && fitCover ? ({ '--a-fit': halfFitH + 'px' } as CSSProperties) : undefined}
        >
          {ghost}
          <i className="a-probe half" aria-hidden />
          <i className="a-probe full" aria-hidden />
          {!kb && head}
          <div className="a-scroll">
            {howOpen ? (
              howBody
            ) : tool === 'photos' ? (
              // Strip (half) and grid (full) are both kept once the grid has been made at idle: a detent change is then a CSS switch, not a mount of every thumbnail.
              <>
                <div className="h-panel hz a-body" key="ph" data-tool={tool} style={half ? undefined : { display: 'none' }}>
                  {photosH}
                </div>
                {(!half || gridReady) && (
                  <div className="h-panel vt a-body" key="pv" data-tool={tool} style={half ? { display: 'none' } : undefined}>
                    {photoGrid}
                  </div>
                )}
              </>
            ) : (
              <div className={'h-panel ' + (half && tool !== 'words' && !reelOpen ? 'hz' : 'vt') + ' a-body'} key={tool} data-tool={tool}>
                {panelOf(tool, half && tool !== 'words')}
              </div>
            )}
          </div>
          {!howOpen && tool === 'photos' && !half && photoActions}
        </div>
      ) : (
        <div className="h-panel vt" role="tabpanel" data-tool={tool}>
          {howOpen ? howBody : panelOf(tool, false)}
          {!howOpen && tool === 'photos' && photoActions}
        </div>
      )
    ) : null;
  const spec2 = d.tpl.seq;
  const canRm = seqOn && onBody && canRemove(d);
  // A: one row under the picture, always there (so the picture never moves): replay ↻, and the view controls of this kind of post.
  // S3.4: Personal's View pills (Plain · Story · Status · Reels): a tap on the one that is on does nothing; Plain turns the preview off.
  const pickView = (v: SafePreset | null) => {
    if (v === null ? !safeOn : safeOn && safePreset === v) return;
    haptic();
    if (v === null) setSafe(null);
    else (setSafePreset(v), setSafe(v), saveSafe(true, v), flash((lint.length ? s.safeBad : s.safeOk) + ' ' + s.safeHint));
  };
  // S3.4: a Creator post's View pills are the real formats of its job (they switch the variant being edited) and a separate Safe zones toggle on the 9:16 ones.
  const crJob = d.creator ? JOBS[d.creator.job] : null;
  const crFmtLabel = (f: Fmt) => (f === 'feed45' ? t2.fmtPost : f === 'reel916' ? t2.fmtReel : t2.fmtStatus);
  const crSafePreset: SafePreset = d.creator?.fmt === 'reel916' ? 'reels' : 'status';
  const crFmtRow =
    d.creator && crJob ? (
      <div className="vp cr" role="group" aria-label={t2.view}>
        {crJob.formats.map((f) => (
          <button key={f} className={'vp-b' + (d.creator!.fmt === f ? ' on' : '')} aria-pressed={d.creator!.fmt === f} onClick={() => d.creator!.fmt !== f && (haptic(), setSafe(null), set((x) => switchCreatorFmt(x, f)))}>
            <span>{crFmtLabel(f)}</span>
          </button>
        ))}
        {d.creator.fmt !== 'feed45' && (
          <>
            <i className="vp-sep" aria-hidden />
            <button className={'vp-b' + (safeOn ? ' on' : '')} aria-pressed={safeOn} onClick={() => (haptic(), safeOn ? setSafe(null) : (setSafePreset(crSafePreset), setSafe(crSafePreset), flash((lint.length ? s.safeBad : s.safeOk) + ' ' + s.safeHint)))}>
              <span>◎ {t2.safeZones}</span>
            </button>
          </>
        )}
      </div>
    ) : null;
  const rowA = (
    <div className={'v2-pager c a-row' + (carousel ? ' car' : '')} ref={pagerRef} role="group" aria-label={carousel ? s.slideOf(slide + 1, pages) : t2.previewAs}>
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
              <button className="pchip add" aria-label={s.addSlide} aria-disabled={!canAdd(d)} onClick={() => (canAdd(d) ? (d.creator ? addWithPhoto() : addOne()) : flash(s.seqMax(seqRange(spec2).max)))}>
                +
              </button>
              <button className="pchip add rm" aria-label={s.removeSlide} aria-disabled={!canRm} onClick={() => (canRm ? removeOne() : flash(onBody ? s.seqMin(seqRange(spec2).min) : t2.rmEnds))}>
                −
              </button>
            </div>
          )}
        </>
      ) : story && d.creator ? (
        crFmtRow
      ) : story ? (
        <div className="vp" role="group" aria-label={t2.view}>
          <span className="vp-l">{t2.view}</span>
          {([null, 'story', 'status', 'reels'] as (SafePreset | null)[]).map((id) => {
            const on = id === null ? !safeOn : safeOn && safePreset === id;
            return (
              <button key={id ?? 'plain'} className={'vp-b' + (on ? ' on' : '')} aria-pressed={on} onClick={() => pickView(id)}>
                <span>{id === null ? t2.frameClean : id === 'story' ? s.safeStory : id === 'reels' ? s.safeReels : s.safeStatus}</span>
              </button>
            );
          })}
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
  const pickFrame = (id: string) => {
    if (id === 'none') {
      setSafe(null);
      saveSafe(false, safePreset);
      return;
    }
    setSafePreset(id as SafePreset);
    setSafe(id as SafePreset);
    saveSafe(true, id as SafePreset);
  };
  useBack(previewOpen, () => setPreviewOpen(false));
  // Example words still there: asked before the Save sheet. "Change them" selects the first one on its slide, keyboard down.
  const examples = useExampleWords(d, previewOpen, onExport, ({ key }) => {
    setPreviewOpen(false);
    pickTool('words', false);
    // The whole strip would show no selection. The word's own slide: chooseWords (slide lists) or the ring's measure (fixed pages).
    setWhole(false);
    tapped.current = key;
    setWordKey(key);
    chooseWords(key, 'picked');
    measureHomes();
  });
  // The preview shows what would be saved (savedPhotos.ts): no "+" boxes, and no slide that is left out of the files. Where
  // slides are left out its page numbers are its own, so it keeps its own page while it is open.
  const saved = useMemo(() => (previewOpen ? savedView(d, filtered) : null), [previewOpen, d, filtered]);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  useEffect(() => {
    if (!previewOpen) setSavedAt(null);
  }, [previewOpen]);
  const savedPages = saved && carousel ? inputPages({ template: saved.d.tpl, grid: saved.d.grid, seq: saved.d.seq, text: saved.d.text }) : pages;
  const savedSlide = saved && carousel ? Math.min(savedPages - 1, savedAt ?? samePage(d, saved.d, slide)) : slide;
  const goSaved = (i: number) => {
    if (saved) setSavedAt(i);
    go(saved ? samePage(saved.d, d, i) : i);
  };
  // Reviewing photos from the Save sheet closes the preview too.
  useEffect(() => {
    if (reviewKey) setPreviewOpen(false);
  }, [reviewKey]);
  // The editor's own state goes to App (debounced); the draft stores it opaque.
  const ui: EditorUi = { tool, slide, detent: open ? detent : 'closed' };
  const uiKey = JSON.stringify(ui);
  const uiFirst = useRef(true);
  useEffect(() => {
    if (uiFirst.current) {
      uiFirst.current = false;
      return;
    }
    const id = window.setTimeout(() => onUi?.(JSON.parse(uiKey)), 500);
    return () => clearTimeout(id);
  }, [uiKey]); // eslint-disable-line react-hooks/exhaustive-deps
  // Autosave signal: "Saving…" only if a write takes more than 600 ms, "Saved" for 1.5 s, "Not saved" (amber) until fixed. Never blocks input.
  const [sig, setSig] = useState<'none' | 'saving' | 'saved' | 'fading' | 'error'>('none');
  const [sigOpen, setSigOpen] = useState(false);
  useEffect(() => {
    if (saveStatus === 'saving') {
      const id = window.setTimeout(() => setSig('saving'), 600);
      return () => clearTimeout(id);
    }
    if (saveStatus === 'saved') {
      setSig('saved');
      const a = window.setTimeout(() => setSig('fading'), 1500);
      const b = window.setTimeout(() => setSig('none'), 1900);
      return () => (clearTimeout(a), clearTimeout(b));
    }
    setSig(saveStatus === 'error' ? 'error' : 'none');
    setSigOpen(false);
  }, [saveStatus]);
  const saveSignal =
    sig === 'none' ? null : sig === 'error' ? (
      <span className="v2-sig err">
        <button onClick={() => setSigOpen((o) => !o)} aria-expanded={sigOpen}>
          {t2.notSaved}
        </button>
        {sigOpen && (
          <span className="v2-sig-note" role="status">
            {saveError === 'quota' ? t2.notSavedQuota : t2.notSavedOther}
            {onFreeSpace && (
              <button
                onClick={() => {
                  setSigOpen(false);
                  onFreeSpace();
                }}
              >
                {t2.freeSpace}
              </button>
            )}
          </span>
        )}
      </span>
    ) : (
      <span className={'v2-sig' + (sig === 'fading' ? ' fade' : '')} role="status" aria-live="polite">
        {sig === 'saving' ? t2.saving : <>{t2.saved} ✓</>}
      </span>
    );
  const previewFormats =
    story
      ? { value: safeOn ? safePreset : 'none', options: [{ id: 'none', label: t2.frameClean }, ...(['story', 'status', 'reels'] as SafePreset[]).map((id) => ({ id, label: id === 'story' ? s.safeStory : id === 'reels' ? s.safeReels : s.safeStatus }))], set: pickFrame }
      : puzzle
        ? { value: profile ? 'profile' : 'puzzle', options: [{ id: 'puzzle', label: s.puzzleView }, { id: 'profile', label: s.profileView }], set: (id: string) => setProfile(id === 'profile') }
        : undefined;
  return (
    <div className={'editor v2' + (rowHidden ? ' a-nrow' : '') + (cr && tool === 'look' ? ' cr-lk' : '') + (cr && tool === 'items' ? ' cr-it' : '') + (cr && tool === 'words' ? ' cr-wd' : '') + (carousel && !desktop ? ' a-car' : '') + (kb ? ' kb' : '') + (kb && vv.h < 420 ? ' kb-tight' : '') + (open ? ' is-open' : '') + (desktop ? ' wide' : '')} style={{ '--vvh': vv.h + 'px', '--vvt': vv.top + 'px' } as CSSProperties}>
      <header className="v2-top">
        <button className="v2-back" onClick={onBack} aria-label={s.back}>
          ←
        </button>
        <span className="v2-title">
          {/* "(post)" and "(Reel)" only tell Home's two cards apart: in the header they take the name's room. */}
          <span className={'title-name' + (name.replace(/ \((post|Reel)\)$/, '').length > 18 ? ' long' : '')}>{name.replace(/ \((post|Reel)\)$/, '')}</span>
          <span className="v2-sub">
            <b aria-live="polite">{s.photoCount(filledCounted, mustFill(d, counted, filledCounted))}</b>
            {/* Here and not on the picture: a design's words can be anywhere on it. */}
            {sampling && <span className="sample-chip">{s.sampleChip}</span>}
            {saveSignal}
          </span>
        </span>
        {histButtons}
        {desktop && (
          <button className="v2-hbtn q" aria-pressed={howOpen} aria-label={t2.how} title={t2.how} onClick={() => (haptic(), setCoach(false), setHowOpen((x) => !x))}>
            ?
          </button>
        )}
        <button className="v2-hbtn v2-replay" aria-label={t2.replay} title={t2.replay} onClick={() => (haptic(), replayAt(0))}>
          ↻
        </button>
        {/* Creator R1 (D): the header button of a Creator post is "Share" and opens the Share sheet by target (screens 18/19); Personal keeps "Preview". */}
        <button className="v2-preview" onClick={() => (haptic(), letGo(), cta ? onExport('save') : (mctx.m && unlockAudio(), setPreviewOpen(true)))}>
          {cta ? cta.label : t2.preview}
        </button>
      </header>
      {/* The dark round the picture lets go too. While something is selected a touch here takes no focus from the box: the layout would move before the click. */}
      <div
        className="v2-stage"
        ref={outerRef}
        onMouseDown={(e) => chosen && e.preventDefault()}
        onClick={(e) => {
          if ((e.target as Element).closest('.live, .w-grip, button, input, a')) return;
          if (chosen) letGo();
          if (photoPicked) setSel(null);
        }}
      >
        {/* The header is away while the keyboard is up: the arrows move onto the picture's corner. */}
        {kb && histButtons}
        <div className={'v2-fit' + (fitH ? ' hug' : '')} ref={stageRef} style={fitH ? { flex: 'none', height: fitH } : undefined}>
          <div
            className={'v2-prev' + (cropU ? ' crop' : '')}
            ref={prevRef}
            data-slide={carousel ? slide : undefined}
            style={cropU ? ({ '--ph': (vh - 2 * cropU) * kRender + 'px', '--ct': cropU * kRender + 'px' } as CSSProperties) : undefined}
          >
            {previewBox}
          </div>
        </div>
        {!kb && swpLine}
        {rowHidden || kb ? null : carousel && crFmtRow ? <><div className="v2-pager c a-row cr-fmt-row">{crFmtRow}</div>{rowA}</> : rowA}
      </div>
      <div className="v2-dock a">
        {(!open || desktop) && statusText && (
          <div className="v2-status" role="status" aria-live="polite">
            <span>{statusText}</span>
            {undo && <button onClick={undoNow}>{s.undo}</button>}
          </div>
        )}
        {!desktop && creatorR1() && d.creator && <WhatIsIt d={d} set={set} lang={lang} />}
        {dockPanel}
        {bar}
      </div>
      {extras}
      {musicOn && <AddMusicSheet open={addOpen} onClose={() => setAddOpen(false)} onUse={(song) => void useSong(song)} suggest={suggestVibes(d.tpl.id)} lang={lang === 'hi' ? 'hi' : 'en'} />}
      {previewOpen && (
        <Preview
          input={{ ...(saved ? draftInput(saved.d) : draftInput(d, true)), photos: saved?.photos ?? previewPhotos, watermark: d.watermark, reel: reelOf(d, mctx.beat) }}
          music={d.tpl.beat ? mctx : undefined}
          ar={carousel ? sv.w / sv.h : frameAr}
          carousel={carousel}
          pages={savedPages}
          slide={savedSlide}
          onSlide={goSaved}
          profile={profile}
          formats={previewFormats}
          overlay={safeOn ? <SafeOverlay preset={safePreset} boxes={lint} s={s} /> : undefined}
          s={s}
          strings={{ title: t2.preview, close: t2.close, save: cta?.label ?? t2.saveToPhone, share: t2.share, replay: t2.replay, frame: t2.previewAs }}
          onClose={() => setPreviewOpen(false)}
          onExport={examples.go}
          watermark={cta ? undefined : { on: d.watermark, set: (v) => setRaw((x) => ({ ...x, watermark: v })) }}
        />
      )}
      {examples.sheet}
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
      <div className="seg-scroll">
        <div className={'seg' + (at < 0 ? ' none' : '')} role="group" aria-label={label} style={{ '--n': options.length, '--i': i } as CSSProperties}>
          <span className="seg-pill" />
          {options.map((o) => (
            <button key={o.id} className={o.id === value ? 'on' : ''} aria-pressed={o.id === value} onClick={() => o.id !== value && onChange(o.id)}>
              {o.label}
            </button>
          ))}
        </div>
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
