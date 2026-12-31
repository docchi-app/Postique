import { plainOf } from '../engine/design/compile';
import { readPan } from '../engine/crop';
import type { Draft } from '../ui/Editor';
import type { Came } from '../ui/fromPhotos';
import { TEMPLATES } from '../templates';
import { loadFile, PREVIEW_SIDE } from '../engine/photo';
import { normalizeType, type TypeSel } from '../engine/typestyle';
import { defaultSeq, groundAt, seqFields, seqOfLength, seqSlots } from '../engine/seq';
import type { CropBias, Pan, Img, PhotoInfo, SeqSlide } from '../engine/types';
import type { FilterId } from '../engine/photo';
import { defaultGrid, type GridStyle } from '../engine/layout';
import type { PhotoRecord } from './db';
import { normalizeReel } from '../engine/beat/choice';
import type { ReelMusic } from '../music/types';
import { JOBS } from '../creator/jobs';
import { withPerFrame } from '../engine/doc/compile';
import { docById, framesOf, perFrameFor } from '../creator/panels/model';
import { readEdit, type Edit } from '../engine/placed';
import { withItems } from '../creator/draft';
import { NEUTRAL_KIT } from '../creator/neutral';
import { JOB_IDS, DEFAULT_CREATOR_TYPE, TYPE_PAIRS, creatorState, type CreatorState, type CreatorType, type TypePair, type Fmt, type FrameId, type JobId, type Swatch } from '../creator/contract';

/**
 * Draft ⇄ stored form.
 *
 * A stored draft is plain JSON whose photos are references (`p` = photo id). The pictures themselves are the original files, kept
 * in the `photos` store; opening a draft decodes them again exactly as picking them did, so a restored draft draws the same pixels.
 *
 * Versioning: `VERSION` is the format written now. `MIGRATIONS[n]` turns version n JSON into n+1; opening a record walks them up.
 * A record from a NEWER app (version above VERSION) or one of a template this build no longer has is "can't open": the card on Home
 * says so and offers Delete. Home and the list never parse `json`, so one bad record can never break them.
 */
export const VERSION = 4;

type Json = Record<string, unknown>;
// v1 → v2 (Creator R1): v2 adds the optional `creator` field. Nothing to rewrite: a v1 record decodes unchanged.
// v2 → v3 (Creator fix-2): items. An R1 Creator draft is 1 item: its old single-item words are copied to item 1 (`b1.name|price|note`); the old keys stay
// (a template that has not been ported yet still reads them). Personal drafts are untouched.
// v3 → v4 (designs, ids `d-…`): nothing to rewrite, the number only makes a build without them answer "newer".
// Which item field an old single-item key becomes (same name unless listed). Data-driven per template: a key moves only when the template now has
// `b1.<field>` AND the old key is not a shared field of the template (Offer keeps `title` as its shared "what it covers", so it never becomes b1.name).
const OLD_ALIAS: Record<string, string> = { title: 'name', sub: 'note' };
const OLD_ORDER = ['name', 'title', 'price', 'sub', 'note', 'd1', 'd2', 'd3'];
export function itemOneOf(text: Record<string, unknown>, tplId?: string): Record<string, string> {
  const tpl = tplId ? TEMPLATES.find((t) => t.id === tplId) : undefined;
  const out: Record<string, string> = {};
  if (!tpl) return out;
  const keys = new Set(tpl.fields.map((f) => f.key));
  for (const from of OLD_ORDER) {
    const v = text[from];
    const to = 'b1.' + (OLD_ALIAS[from] ?? from);
    // A shared field of the new template keeps its key; `name` wins over `title`; an item-1 word that is already there is never overwritten.
    if (typeof v !== 'string' || v === '' || keys.has(from) || !keys.has(to) || out[to] !== undefined || typeof text[to] === 'string') continue;
    out[to] = v;
  }
  return out;
}
const MIGRATIONS: Record<number, (j: Json) => Json> = {
  1: (j) => j,
  2: (j) => {
    if (!j.creator || typeof j.creator !== 'object') return j;
    const text = (j.text && typeof j.text === 'object' ? j.text : {}) as Record<string, unknown>;
    return { ...j, text: { ...text, ...itemOneOf(text, typeof j.tpl === 'string' ? j.tpl : undefined) } };
  },
  3: (j) => j,
};

/**
 * The version a draft is written with: 4 for a design (`d-…`), 3 when it carries the Creator field, else 1, so other Personal drafts stay
 * readable by an older build (an OTA rollback, the v3 channel) and only a draft that needs the new reader asks for it.
 */
export const versionOf = (d: Pick<Draft, 'creator'> & { tpl: Pick<Draft['tpl'], 'id'> }) => (d.tpl.id.startsWith('d-') ? 4 : d.creator ? 3 : 1);

type StoredInfo = Pick<PhotoInfo, 'ow' | 'oh' | 'refine' | 'kind' | 'faces' | 'maybe' | 'focus' | 'sharp' | 'blocky'>;
type StoredPhoto = { p: string; info?: StoredInfo; cut?: number; covers?: Img['covers'] };
type StoredSpare = StoredPhoto & { crop: CropBias; pan?: Pan };

type StoredDraft = {
  tpl: string;
  /** Started from photos: the design's `plain` words are its defaults. */
  plain?: true;
  raw: (StoredPhoto | null)[];
  filter: FilterId;
  strength: number;
  text: Record<string, string>;
  accent: string;
  watermark: boolean;
  grid?: GridStyle & { auto: boolean };
  type: TypeSel;
  crop: CropBias[];
  pan?: (Pan | null)[];
  seq?: SeqSlide[];
  spare?: StoredSpare[];
  /** Beat templates only (music R1). Self-versioned, so the draft format stays at VERSION 1 and an older build just ignores it. */
  reel?: { v: number; len: string; tr: string; music?: ReelMusic; motion?: string };
  /** Where the person dragged the words (stories and single posts). Self-versioned like `reel`. */
  edit?: Edit;
  /** Creator R1 posts (record version 2): the job, format and Look. The kit is NOT stored: drafts read the live kit. */
  creator?: CreatorState;
  /** Begun with "Start with your photos": the photos in picking order (ids), and the slots the person placed. Older builds ignore both. */
  pick?: string[];
  held?: number[];
  /** Words that came along from another design (ui/fromPhotos.ts `Came`). Older builds ignore it. */
  came?: Record<string, string>;
};

/** This build cannot open the record: a newer format, a template that is gone, or damaged data. */
export class CantOpen extends Error {}

/** The file a photo was copied from, and the id it has on the device. Set when a photo is written or restored, so it is copied once. */
const ids = new WeakMap<File, string>();
export const photoIdOf = (f: File) => ids.get(f);
export const rememberPhoto = (f: File, id: string) => void ids.set(f, id);
/** The draft a file was read back from the database for: there it keeps the id it has, also one that older builds gave twice. */
const readFor = new WeakMap<File, string>();
/** A file's id is of the draft it goes into, so no draft is written with another's (deleting that one would take the photo). */
export function nameFor(f: File, draftId: string) {
  const id = ids.get(f);
  if (!id || (!id.startsWith(draftId + '.') && readFor.get(f) !== draftId)) ids.set(f, draftId + '.' + Math.random().toString(36).slice(2, 8));
}
/** For a File the app made as a copy of another, the picked one it goes back to. Two picks are never taken for each other. */
const copyOf = new WeakMap<File, File>();
export const originOf = (f: File) => copyOf.get(f) ?? f;
/** A new File of the same photo, for a second draft: no two drafts share a File. */
export function copyFile(f: File) {
  const c = new File([f], f.name, { type: f.type, lastModified: f.lastModified });
  copyOf.set(c, originOf(f));
  return c;
}
/** Stored photos of a draft that could not be decoded when it was opened: they stay in the database, so a later open can try again. */
const kept = new Map<string, Set<string>>();
export const keptPhotoIds = (draftId: string) => [...(kept.get(draftId) ?? [])];

/** Ids of the photos whose copy this page knows to be in the database. By id, not by File: a write drops copies by id, also of a File the writer never saw. */
const stored = new Set<string>();
export const isStored = (f: File) => stored.has(ids.get(f)!);
export const markStored = (f: File) => void stored.add(ids.get(f)!);
export const dropStored = (gone: string[]) => gone.forEach((id) => stored.delete(id));

/** Every picked photo file of a draft, spares included, in a stable order. The last answer is kept: while only words change, `raw` and `spare` are the same arrays. */
let lastFiles: { raw: Draft['raw']; spare: Draft['spare']; out: File[] } | null = null;
export function filesOf(d: Draft): File[] {
  if (lastFiles && lastFiles.raw === d.raw && lastFiles.spare === d.spare) return lastFiles.out;
  const set = new Set<File>();
  d.raw.forEach((i) => i?.src && set.add(i.src));
  d.spare?.forEach((s) => s.img.src && set.add(s.img.src));
  const out = [...set];
  lastFiles = { raw: d.raw, spare: d.spare, out };
  return out;
}

/** Kept without an answer of the face finder (closed too soon, or it failed): the photo is asked about once more when the draft opens. */
const NO_ANSWER: PhotoInfo['refine'][] = ['queued', 'late'];

const keepInfo = (i?: PhotoInfo): StoredInfo | undefined =>
  // A photo that has not been looked at yet has nothing worth keeping: opening the draft looks again.
  i && i.state === 'done' ? { ow: i.ow, oh: i.oh, refine: i.refine, kind: i.kind, faces: i.faces, ...(i.maybe?.length ? { maybe: i.maybe } : {}), focus: i.focus, sharp: i.sharp, blocky: i.blocky } : undefined;

/** `idOf` gives the stored id of a photo file (every file of the draft has one by the time the draft is encoded). */
export function encode(d: Draft, idOf: (f: File) => string): string {
  const ph = (i: Img): StoredPhoto => ({ p: idOf(i.src!), info: keepInfo(i.info), cut: i.cut, covers: i.covers });
  const out: StoredDraft = {
    tpl: d.tpl.id,
    ...(d.tpl.design?.isPlain ? { plain: true as const } : {}),
    // A sample photo or an empty spot has no file: it stays null and the template's sample shows again.
    raw: d.raw.map((i) => (i?.src ? ph(i) : null)),
    filter: d.filter,
    strength: d.strength,
    text: d.text,
    accent: d.accent,
    watermark: d.watermark,
    grid: d.grid,
    type: d.type,
    // A drag and zoom is saved apart, with 'auto' in `crop`, so an older build still opens the draft.
    crop: d.crop.map((c) => (typeof c === 'string' ? c : 'auto')),
    ...(d.crop.some((c) => typeof c !== 'string') ? { pan: d.crop.map((c) => (typeof c === 'string' ? null : c)) } : {}),
    seq: d.seq,
    spare: d.spare?.filter((s) => s.img.src).map((s) => ({ ...ph(s.img), ...(typeof s.crop === 'string' ? { crop: s.crop } : { crop: 'auto' as const, pan: s.crop }) })),
  };
  // Written for beat templates only: `v` is the reel object's own version (an unknown one reads as the defaults, never "can't open").
  const reel = normalizeReel(d.reel, d.tpl, false, !!d.creator);
  if (reel) out.reel = { v: 1, len: reel.len, tr: reel.tr, ...(reel.music ? { music: { ...reel.music } } : {}), ...(reel.motion ? { motion: reel.motion } : {}) };
  const edit = readEdit(d.edit, d.tpl);
  if (edit) out.edit = edit;
  if (d.creator) out.creator = d.creator;
  if (d.pick) {
    const own = new Set(filesOf(d));
    out.pick = d.pick.filter((f) => own.has(f)).map(idOf);
    if (d.held?.length) out.held = d.held;
    out.came = (d as Draft & Came).came;
  }
  return JSON.stringify(out);
}

/** The ids of every photo a stored draft refers to. Never throws: an unreadable record just has none. */
export function photoIdsIn(json: string): string[] {
  try {
    const j = JSON.parse(json) as Partial<StoredDraft>;
    return [...(j.raw ?? []).map((r) => r?.p), ...(j.spare ?? []).map((s) => s.p)].filter((x): x is string => !!x);
  } catch {
    return [];
  }
}

const SWATCHES: Swatch[] = ['tint', 'mid', 'deep'];
const HEX = /^#[0-9a-fA-F]{6}$/;
/** A stored `creator` field read defensively: anything unknown (a newer build's job, a bad value) is dropped to the safe value, never "can't open". */
function normalizeCreator(c: unknown, tplId: string): CreatorState | undefined {
  const o = c as Partial<CreatorState> | undefined;
  if (!o || typeof o !== 'object' || !JOB_IDS.includes(o.job as JobId)) return undefined;
  const job = JOBS[o.job as JobId];
  const l = (o.look ?? {}) as Partial<CreatorState['look']>;
  const def = job.defaults(NEUTRAL_KIT);
  const ty = (o.type ?? {}) as Partial<CreatorType>;
  const type: CreatorType = {
    pair: TYPE_PAIRS.includes(ty.pair as TypePair) ? (ty.pair as TypePair) : DEFAULT_CREATOR_TYPE.pair,
    size: ty.size === 'S' || ty.size === 'L' ? ty.size : 'M',
    case: ty.case === 'upper' ? 'upper' : 'normal',
    align: ty.align === 'centre' ? 'centre' : 'start',
  };
  const per = Number(o.perFrame);
  const show: Record<string, boolean> = {};
  if (o.show && typeof o.show === 'object') for (const [k, v] of Object.entries(o.show)) if (typeof v === 'boolean') show[k] = v;
  // R1 fix-3: layout id per photos-per-frame count; absent/unknown = that count's default (an id the format lacks is ignored at draw time)
  const layout: Record<number, string> = {};
  if (o.layout && typeof o.layout === 'object') for (const [k, v] of Object.entries(o.layout)) if (/^[1-4]$/.test(k) && typeof v === 'string' && /^[a-z0-9-]{1,24}$/.test(v)) layout[Number(k)] = v;
  return creatorState(job.id, job.formats.includes(o.fmt as Fmt) ? (o.fmt as Fmt) : job.formats[0], {
      style: l.style === 'bold' ? 'bold' : 'elegant',
      size: l.size === 'S' || l.size === 'L' ? l.size : 'M',
      frame: framesOf(docById(tplId), job.id).includes(l.frame as FrameId) ? (l.frame as FrameId) : def.frame,
      swatch: SWATCHES.includes(l.swatch as Swatch) ? (l.swatch as Swatch) : 'tint',
      ...(HEX.test(String(l.paper)) ? { paper: String(l.paper) } : {}),
      ...(HEX.test(String(l.ink)) ? { ink: String(l.ink) } : {}),
      // M1: absent = Lively (additive; a draft saved before motion reads back unchanged)
      ...(l.motion === 'calm' || l.motion === 'lively' || l.motion === 'bold' || l.motion === 'none' ? { motion: l.motion } : {}),
    },
    { type, perFrame: Number.isInteger(per) && per >= 1 && per <= 8 ? per : 1, show, layout, src: o.src === 'today' ? 'today' : undefined },
  );
}

/** Parses and migrates; throws CantOpen. */
export function parse(json: string, v: number): StoredDraft {
  let j: Json;
  try {
    j = JSON.parse(json) as Json;
  } catch {
    throw new CantOpen('corrupt');
  }
  if (!j || typeof j !== 'object') throw new CantOpen('corrupt');
  if (v > VERSION) throw new CantOpen('newer');
  for (let n = v; n < VERSION; n++) {
    const up = MIGRATIONS[n];
    if (!up) throw new CantOpen('corrupt');
    j = up(j);
  }
  return j as unknown as StoredDraft;
}

export const templateOf = (id: string) => TEMPLATES.find((t) => t.id === id);

/**
 * Rebuilds a draft. `photos` are the stored copies; each is decoded again (a few at a time, like picking), and `progress(done, total)`
 * is told as they arrive. A photo whose copy is gone leaves its spot empty (the sample shows) rather than failing the whole draft.
 */
export async function decode(json: string, v: number, photos: Map<string, PhotoRecord>, progress?: (done: number, total: number) => void): Promise<Draft> {
  const j = parse(json, v);
  const found = templateOf(j.tpl);
  const tpl = found && j.plain ? plainOf(found) : found;
  if (!tpl) throw new CantOpen('unknown-template');
  const rawIn = j.raw ?? [];
  const refs = [...rawIn, ...(j.spare ?? [])].filter((r): r is StoredPhoto => !!r);
  // Same rule as the editor's preview (Editor.tsx sideFor): a post of 12+ photo spots (variable slides, or a template with more than 10 slots) holds each a little smaller.
  const back = groundAt(tpl, j.seq);
  const held = back < 0 ? rawIn.length : Math.min(rawIn.length, back);
  const side = j.seq || tpl.slots > 10 ? (held >= 12 ? 1280 : held >= 6 ? 1536 : PREVIEW_SIDE) : tpl.slots >= 6 ? 1536 : PREVIEW_SIDE;
  const imgs = new Map<string, Img | null>();
  let done = 0;
  progress?.(0, refs.length);
  const queue = [...refs];
  const worker = async () => {
    for (let r = queue.shift(); r; r = queue.shift()) {
      const rec = photos.get(r.p);
      let img: Img | null = null;
      if (rec) {
        const file = new File([rec.blob], rec.name, { type: rec.type, lastModified: rec.modified });
        rememberPhoto(file, rec.id);
        markStored(file);
        readFor.set(file, rec.draftId);
        img = await loadFile(file, side).catch(() => null);
        if (!img) kept.set(rec.draftId, (kept.get(rec.draftId) ?? new Set()).add(rec.id));
        // What was learned about the photo last time (faces, sharpness) is put back, so the crop is the one that was on screen.
        if (img?.info && r.info) Object.assign(img.info, r.info, { state: 'done' as const }, NO_ANSWER.includes(r.info.refine) && { refine: 'idle' as const });
      }
      imgs.set(r.p, img);
      progress?.(++done, refs.length);
    }
  };
  await Promise.all(Array.from({ length: Math.min(3, refs.length) }, worker));
  const pick = (r: StoredPhoto | null) => {
    const img = r ? (imgs.get(r.p) ?? null) : null;
    // the cut belongs to this spot's copy of the picture (the same file may sit in two spots)
    const cut = typeof r?.cut === 'number' && isFinite(r.cut) ? r.cut : undefined;
    const covers = Array.isArray(r?.covers) ? r.covers.filter((c) => Array.isArray(c) && c.length === 4 && c.every((n) => typeof n === 'number' && isFinite(n))) : undefined;
    return img && (cut !== undefined || covers?.length) ? { ...img, cut, covers } : img;
  };
  // A record written by an older build may lack fields; the template's own defaults fill the gaps (a missing `seq` is the default slide set).
  const seq = j.seq ?? (tpl.seq ? defaultSeq(tpl.seq) : undefined);
  // A draft from before its design had a photo behind the whole post gets that spot, empty.
  const want = j.seq ? rawIn.length + (rawIn.length === groundAt(tpl, seq) ? 1 : 0) : Math.max(tpl.slots, rawIn.length);
  const raw = Array.from({ length: want }, (_, i) => pick(rawIn[i] ?? null));
  const draft: Draft = {
    tpl,
    seq,
    raw,
    filter: j.filter ?? 'original',
    strength: j.strength ?? 70,
    text: { ...Object.fromEntries(tpl.fields.map((f) => [f.key, f.value])), ...j.text },
    accent: j.accent ?? tpl.accents[0],
    watermark: j.watermark ?? true,
    grid: j.grid ?? defaultGrid(tpl),
    type: normalizeType(j.type),
    crop: Array.from({ length: want }, (_, i) => readPan(j.pan?.[i]) ?? j.crop?.[i] ?? 'auto'),
  };
  const spare = (j.spare ?? []).flatMap((s) => {
    const img = pick(s);
    return img ? [{ img, crop: readPan(s.pan) ?? s.crop }] : [];
  });
  if (spare.length) draft.spare = spare;
  // A record without `reel`, with a newer one or with odd values opens on Short / Auto; a template that is no longer a beat template ignores it.
  const reel = normalizeReel(j.reel, tpl, true, !!j.creator);
  if (reel) draft.reel = reel;
  const edit = readEdit(j.edit, tpl);
  if (edit) draft.edit = edit;
  if (Array.isArray(j.pick)) {
    draft.pick = [...new Set(j.pick.flatMap((p) => imgs.get(p)?.src ?? []))];
    const held = Array.isArray(j.held) ? [...new Set(j.held)].filter((s) => Number.isInteger(s) && !!raw[s]).sort((a, b) => a - b) : [];
    if (held.length) draft.held = held;
    if (j.came) (draft as Draft & Came).came = j.came;
  }
  const creator = normalizeCreator(j.creator, tpl.id);
  if (creator) {
    draft.creator = creator;
    // S1 (an R1 record has no `seq` and no per-item words): an R1 Price list re-seeds its rows from the kit, an R1 Offer opens with every photo it had
    if (!j.seq && tpl.seq) {
      const spec = tpl.seq;
      if (spec.fixed && !Object.keys(j.text ?? {}).some((k) => /^b\d+\./.test(k))) {
        const seeded = withItems(draft, 0);
        draft.seq = seeded.seq;
        draft.text = { ...seeded.text, ...j.text };
        draft.raw = Array.from({ length: seeded.raw.length }, (_, i) => draft.raw[i] ?? null);
        draft.crop = Array.from({ length: seeded.raw.length }, (_, i) => draft.crop[i] ?? 'auto');
      } else if (!spec.fixed) {
        const n = Math.min(spec.max, Math.max(spec.min, raw.filter(Boolean).length));
        const sq = seqOfLength(spec, n);
        const slots = seqSlots(tpl, sq);
        draft.seq = sq;
        draft.raw = Array.from({ length: slots }, (_, i) => draft.raw[i] ?? null);
        draft.crop = Array.from({ length: slots }, (_, i) => draft.crop[i] ?? 'auto');
        draft.text = { ...Object.fromEntries(seqFields(tpl, sq).map((f) => [f.key, f.value])), ...j.text };
      }
    }
    // a perFrame the doc doesn't allow (or an R1 record with none) opens at the doc's own number
    const rawPer = (j.creator as { perFrame?: unknown } | undefined)?.perFrame;
    // (a Reel has no pages and keeps the number for the way back to a post)
    if (tpl.seq || typeof rawPer !== 'number') creator.perFrame = perFrameFor(docById(tpl.id), typeof rawPer === 'number' ? rawPer : undefined);
    // fix-2: the draft's items-per-frame decides how many slides the seq makes (SeqSpec.perPage is per template, so a copy carries this draft's number)
    if (draft.tpl.seq && creator.perFrame !== (draft.tpl.seq.perPage ?? 1)) draft.tpl = withPerFrame(draft.tpl, creator.perFrame);
  }
  return draft;
}
