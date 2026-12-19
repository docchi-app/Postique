/**
 * shareRender (B0 seam, owner D): makes the files a share target gets, in that target's own format (AC-D2).
 *  - New in → Status exports the Status variant (one frame), never slide 1 of the 4:5.
 *  - Reel = the job's Reel template + the beat engine + a music/v1 track, whatever the person did to the 4:5 (they edited another template).
 *  - A Creator draft is ONE draft whose `creator.job` names its siblings: each format is a template of its own (jobs.ts `templateFor`),
 *    all sharing the same words, photos and Look. The kit is read live (a number given a moment ago is on the post), `kit` may override the number.
 * No UI here. The Share sheet and the Today card both call `shareRender(draftId, fmt)`; the editor's sheet calls `renderDraft(d, fmt)` with the live draft.
 */
import { applyFilter, exportSide, exportSideMany, forExport, IMAGE_SIDE, VIDEO_SIDE } from '../../engine/photo';
import { neutralImg, nearestFilled } from '../../engine/neutral';
import { exportImages, exportVideo, type Exported } from '../../engine/export';
import { isLightInput } from '../../engine/render';
import { ensurePack } from '../../engine/typestyle';
import type { Img } from '../../engine/types';
import type { Draft } from '../../ui/Editor';
import { visibleSlots } from '../../ui/Editor';
import { decode, templateOf, photoIdsIn } from '../../drafts/codec';
import * as db from '../../drafts/db';
import { reelOf, beatSourceFor, sectionStart } from '../../ui/reels/reel';
import { musicBytes } from '../../ui/reels/useMusic';
import { DEFAULT_REEL } from '../../engine/beat/choice';
import { getSong } from '../../music/songs';
import { loadIndex } from '../../music/library';
import type { ReelMusic, Song, Vibe } from '../../music/types';
import type { Fmt, Kit, KitKind } from '../contract';
import { templateFor } from '../jobs';
import { creatorDraw, liveKit } from '../live';
import { kitStore } from '../kitStore';
import type { CaptionFacts } from './caption';

export type RenderOpts = {
  progress?: (p: number) => void;
  signal?: AbortSignal;
  /** The WhatsApp number to print on the post, when it is newer than the kit store's copy (the person just typed it). */
  number?: string;
};

/** The draft as the post of `fmt`: the sibling template of its job, the same words, photos and Look, no watermark (D-063). */
export function variantOf(d: Draft, fmt: Fmt): Draft | null {
  const c = d.creator;
  if (!c) return null;
  const id = templateFor(c.job, fmt);
  const tpl = id ? templateOf(id) : undefined;
  if (!tpl) return null;
  return { ...d, tpl, watermark: false, creator: { ...c, fmt: fmt === 'story916' ? 'status916' : fmt } };
}

/** The kit a render draws with: the live one, with the number the person just gave. */
function kitFor(number?: string): Kit {
  const k = liveKit();
  return number ? { ...k, wa: { number, app: k.wa?.app ?? 'wa' } } : k;
}

/** Rebuilds every photo the layout uses from its original file, one at a time (the Save sheet's `prepare`); empty spots get a blur of the nearest photo, never a grey box. */
async function prepare(d: Draft, side: number, report: (p: number) => void): Promise<Img[]> {
  const used = visibleSlots(d);
  const filled = Array.from({ length: used }, (_, i) => !!d.raw[i]);
  const photos: Img[] = new Array(used);
  let done = 0;
  for (let k = 0; k < used; k++) {
    const i = d.raw[k];
    if (!i) continue;
    const pick = d.crop?.[k] && d.crop[k] !== 'auto' && i.info ? { ...i, bias: d.crop[k] } : i;
    const best = await forExport(pick, side);
    const out = applyFilter(best, d.filter, d.strength);
    if (out !== best && best.el instanceof HTMLCanvasElement && best.el !== i.el) best.el.width = 0;
    photos[k] = out;
    report(++done / Math.max(1, used));
  }
  const light = isLightInput({ template: d.tpl, photos: [], text: d.text, accent: d.accent, watermark: false, grid: d.grid, type: d.type, seq: d.seq });
  for (let k = 0; k < used; k++) if (!photos[k]) photos[k] = neutralImg(photos[nearestFilled(k, filled)] ?? null, light, d.accent);
  return photos;
}

function release(d: Draft, photos: Img[]) {
  const originals = new Set(d.raw.map((i) => i?.el));
  for (const p of photos) if (p.el instanceof HTMLCanvasElement && !originals.has(p.el)) p.el.width = 0;
}

const abortCheck = (s?: AbortSignal) => {
  if (s?.aborted) throw new DOMException('Cancelled', 'AbortError');
};

/** Which Postique beat a shop's Reel cuts to: a vibe per kind (spec Q5: the music/v1 default for the kit's kind). */
const VIBE_OF: Record<KitKind, Vibe> = { food: 'desi', clothes: 'edm', beauty: 'lofi', jewellery: 'desi', creator: 'edm', other: 'lofi' };

/** The default song of a kind from the library: the first non-hidden track of its vibe (any track when that vibe is empty). Null when the library is not reachable. */
export async function defaultSong(kind: KitKind): Promise<{ m: ReelMusic; song: Song } | null> {
  try {
    const tracks = (await loadIndex()).filter((t) => !t.hidden);
    const pick = tracks.find((t) => t.vibe === VIBE_OF[kind]) ?? tracks[0];
    if (!pick) return null;
    const song = await getSong('own', pick.id);
    if (!song) return null;
    const first = song.downbeats?.[0] ?? song.beats?.[0] ?? song.hook ?? 0;
    return { m: { src: 'own', id: pick.id, start: first, sync: true, vol: 1 }, song };
  } catch {
    return null;
  }
}

/** The files for one format of a Creator draft. Stills: JPEG (a carousel: one per slide). Reel: one MP4, with the default song when it can be had. */
export async function renderDraft(d: Draft, fmt: Fmt, o: RenderOpts = {}): Promise<Exported[]> {
  const dv = variantOf(d, fmt);
  if (!dv) throw new Error(`renderDraft: no ${fmt} template for this post`);
  const progress = o.progress ?? (() => {});
  const used = visibleSlots(dv);
  const sideOf = dv.seq || dv.tpl.slots > 10 ? exportSideMany : exportSide;
  await ensurePack(dv.type.pack);
  abortCheck(o.signal);
  // `creator` carries the live kit with the number just given; sharp comes from the ORIGINALS recorded at intake.
  const cd = creatorDraw(dv);
  const creator = cd && { ...cd, kit: kitFor(o.number) };
  const base = { template: dv.tpl, text: dv.text, accent: dv.accent, watermark: false, grid: dv.grid, type: dv.type, seq: dv.seq, creator };
  if (fmt === 'reel916' || dv.tpl.beat) {
    const photos = await prepare(dv, sideOf(VIDEO_SIDE, used), (p) => progress(0.1 * p));
    try {
      // The Reel is always cut to the default song, the person's edits to another format do not change it.
      const song = dv.reel?.music ? null : await defaultSong(creator?.kit.kind ?? 'other');
      const m = dv.reel?.music ?? song?.m;
      const choice = { ...(dv.reel ?? DEFAULT_REEL), ...(m ? { music: m } : {}) };
      const beat = beatSourceFor(song?.song ?? (m ? await getSong(m.src, m.id).catch(() => null) : null), m);
      abortCheck(o.signal);
      const bytes = m ? await musicBytes(m) : null;
      const input = { ...base, photos, reel: reelOf({ tpl: dv.tpl, reel: choice }, beat) };
      const out = await exportVideo(input, (p) => progress(0.1 + 0.9 * p), bytes && m ? { src: bytes, start: sectionStart(m, beat), vol: m.vol } : undefined, { signal: o.signal });
      progress(1);
      return [out];
    } finally {
      release(dv, photos);
    }
  }
  const photos = await prepare(dv, sideOf(IMAGE_SIDE, used), (p) => progress(0.3 * p));
  try {
    abortCheck(o.signal);
    const outs = await exportImages({ ...base, photos }, (p) => progress(0.3 + 0.7 * p));
    progress(1);
    return outs;
  } finally {
    release(dv, photos);
  }
}

/** A saved draft from the phone, decoded like opening it (photos read back), for a share that starts outside the editor (Today card). Null when it is gone or cannot open. */
export async function loadDraft(draftId: string): Promise<Draft | null> {
  try {
    const rec = await db.getDraft(draftId);
    if (!rec || !templateOf(rec.tplId)) return null;
    const recs = await db.getPhotos(photoIdsIn(rec.json));
    const photos = new Map(recs.flatMap((r) => (r ? [[r.id, r] as const] : [])));
    const d = await decode(rec.json, rec.v, photos);
    return d.creator ? d : null;
  } catch {
    return null;
  }
}

/** B0 seam: render a saved draft in a target's format; the image blobs (or the one video blob). */
export async function shareRender(draftId: string, fmt: Fmt): Promise<Blob[]> {
  const d = await loadDraft(draftId);
  if (!d) throw new Error('shareRender: draft not found');
  return (await renderDraft(d, fmt)).map((o) => o.blob);
}

/* ------------------------------------------------------------------ what the caption may say */

/** The caption facts of a Creator draft: the shop's name, and an item only when the post's name is an item the person has in their own price list. */
export function factsOf(d: Draft): Omit<CaptionFacts, 'number'> {
  // The neutral kit's "Your shop" is a stand-in, not a fact: with no kit made the caption carries no name (X2).
  const k = liveKit();
  const job = d.creator!.job;
  const name = kitStore.peek() ? k.name.trim() : '';
  const lang = k.lang === 'hi' ? 'hi' : 'en';
  const typed = (d.text.name ?? '').trim().toLowerCase();
  const item = typed ? k.priceLists.flatMap((l) => l.items).find((i) => i.name.trim().toLowerCase() === typed) : undefined;
  return { name, lang, job, ...(item ? { item: { name: item.name, ...(item.price ? { price: item.price } : {}) } } : {}) };
}
