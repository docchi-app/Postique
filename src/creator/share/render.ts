import { withCrop, zoomedSide } from '../../engine/crop';
/**
 * shareRender (B0 seam, owner D): makes the files a share target gets, in that target's own format (AC-D2).
 *  - New in → Status exports the Status variant (one frame), never slide 1 of the 4:5.
 *  - Reel = the job's Reel template + the beat engine + a music/v1 track, whatever the person did to the 4:5 (they edited another template).
 *  - A Creator draft is ONE draft whose `creator.job` names its siblings: each format is a template of its own (jobs.ts `templateFor`),
 *    all sharing the same words, photos and Look. The kit is read live (a number given a moment ago is on the post), `kit` may override the number.
 * No UI here. The Share sheet and the Today card both call `shareRender(draftId, fmt)`; the editor's sheet calls `renderDraft(d, fmt)` with the live draft.
 */
import { oneSpaced } from '../../engine/lines';
import { motionLevel } from '../../engine/doc/motion';
import { applyFilter, exportSide, exportSideMany, forExport, IMAGE_SIDE, VIDEO_SIDE } from '../../engine/photo';
import { neutralImg, nearestFilled } from '../../engine/neutral';
import { CancelledError, cleanOldExports, exportImages, exportMotion, exportVideo, type Exported, type MotionMusic } from '../../engine/export';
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
import { headlineKey, postLang } from './headline';
import { templateFor } from '../jobs';
import { creatorDraw, liveKit } from '../live';
import { withPerFrame } from '../../engine/doc/compile';
import { docById, perFrameFor } from '../panels/model';
import { recast } from '../panels/format';
import { kitStore } from '../kitStore';
import type { CaptionFacts } from './caption';

type RenderOpts = {
  progress?: (p: number) => void;
  signal?: AbortSignal;
  /** The WhatsApp number to print on the post, when it is newer than the kit store's copy (the person just typed it). */
  number?: string;
  /** M1: a motion video of the post (Status / Story / IG Post as video, Save). Absent = the stills, as before. A Reel keeps its own beat engine. */
  motion?: boolean;
};

/** The draft as the post of `fmt`: the sibling template of its job, the same words, photos and Look, no watermark (D-063). */
export function variantOf(d: Draft, fmt: Fmt): Draft | null {
  const c = d.creator;
  if (!c) return null;
  const id = templateFor(c.job, fmt);
  const tpl = id ? templateOf(id) : undefined;
  if (!tpl) return null;
  const per = perFrameFor(docById(tpl.id), c.perFrame);
  const to = withPerFrame(tpl, per);
  return { ...d, ...(tpl.id === d.tpl.id ? {} : recast(d, to)), tpl: to, watermark: false, creator: { ...c, perFrame: per, fmt: fmt === 'story916' ? 'status916' : fmt } };
}

/** The kit a render draws with: the live one, with the number the person just gave. */
function kitFor(number?: string): Kit {
  const k = liveKit();
  return number ? { ...k, wa: { number, app: k.wa?.app ?? 'wa' } } : k;
}

/** Rebuilds every photo the layout uses from its original file, one at a time (the Save sheet's `prepare`); empty spots get a blur of the nearest photo, never a grey box. */
async function prepare(d: Draft, side: number, report: (p: number) => void, signal?: AbortSignal): Promise<Img[]> {
  const used = visibleSlots(d);
  const filled = Array.from({ length: used }, (_, i) => !!d.raw[i]);
  const photos: Img[] = new Array(used);
  let done = 0;
  for (let k = 0; k < used; k++) {
    const i = d.raw[k];
    if (!i) continue;
    abortCheck(signal);
    const pick = withCrop(i, d.crop?.[k]);
    const best = await forExport(pick, zoomedSide(pick, side));
    const out = applyFilter(best, d.filter, d.strength);
    if (out !== best && best.el instanceof HTMLCanvasElement && best.el !== i.el) best.el.width = 0;
    photos[k] = i.cut === undefined ? out : { ...out, cut: i.cut };
    report(++done / Math.max(1, used));
  }
  const light = isLightInput({ template: d.tpl, photos: [], text: d.text, accent: d.accent, watermark: false, grid: d.grid, type: d.type, seq: d.seq });
  for (let k = 0; k < used; k++) if (!photos[k]) photos[k] = neutralImg(photos[nearestFilled(k, filled)] ?? null, light, d.accent);
  return photos;
}

function release(d: Draft, photos: Img[]) {
  const originals = new Set(d.raw.map((i) => i?.el));
  for (const p of photos) {
    if (originals.has(p.el)) continue;
    if (p.el instanceof HTMLCanvasElement) p.el.width = 0;
    else if (p.el instanceof ImageBitmap) p.el.close();
  }
}

const abortCheck = (s?: AbortSignal) => {
  if (s?.aborted) throw new CancelledError();
};

/** Which Postique beat a shop's Reel cuts to: a vibe per kind (spec Q5: the music/v1 default for the kit's kind). */
const VIBE_OF: Record<KitKind, Vibe> = { food: 'desi', clothes: 'edm', beauty: 'lofi', jewellery: 'desi', creator: 'edm', other: 'lofi' };

/** The default song of a kind from the library: the first non-hidden track of its vibe (any track when that vibe is empty). Null when the library is not reachable. */
async function defaultSong(kind: KitKind): Promise<{ m: ReelMusic; song: Song } | null> {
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

/** The Reel's music and beats: the draft's own song when it has one, else the library's default for the kit's kind (null = a silent Reel, never a failure). */
async function reelMusic(dv: Draft, kind: KitKind) {
  const own = dv.reel?.music;
  const song = own ? await getSong(own.src, own.id).catch(() => null) : null;
  const picked = own ? null : await defaultSong(kind);
  const m = own ?? picked?.m;
  const beat = beatSourceFor(song ?? picked?.song, m);
  const bytes = m ? await musicBytes(m) : null;
  return { m, beat, bytes, choice: { ...(dv.reel ?? DEFAULT_REEL), ...(m ? { music: m } : {}) } };
}

/**
 * The song of a Creator motion video (Status / Story, 9:16): ONLY the one the person chose in the editor (`draft.reel.music`). No default song (owner D-090):
 * no choice = a silent video on the steady template rhythm. A song that cannot be had (not on the phone, no beats, decode fails later) = silent, never a failure.
 */
async function motionMusic(dv: Draft): Promise<MotionMusic | undefined> {
  const m = dv.reel?.music;
  if (!m || !(m.vol > 0) || dv.creator?.fmt === 'feed45') return undefined;
  try {
    const song = await getSong(m.src, m.id);
    const beat = beatSourceFor(song, m);
    if (!song || !beat?.beats?.length) return undefined;
    const src = await musicBytes(m);
    if (!src) return undefined;
    const t0 = beat.beats[0];
    const downs = song.downbeats?.length ? beat.beats.flatMap((b, j) => (song.downbeats!.some((d) => Math.abs(d - b) < 0.06) ? [j] : [])) : undefined;
    return { beat: { bpm: beat.bpm, beats: beat.beats, ...(downs?.length ? { downs } : {}), ...(song.conf !== undefined ? { conf: song.conf } : {}) }, src, start: sectionStart(m, beat) ?? t0, vol: m.vol };
  } catch {
    return undefined;
  }
}

/** The files for one format of a Creator draft. Stills: JPEG (a carousel: one per slide). Reel: one MP4, with the default song when it can be had. */
export async function renderDraft(d: Draft, fmt: Fmt, o: RenderOpts = {}): Promise<Exported[]> {
  const dv = variantOf(d, fmt);
  if (!dv) throw new Error(`renderDraft: no ${fmt} template for this post`);
  void cleanOldExports();
  const progress = o.progress ?? (() => {});
  const used = visibleSlots(dv);
  const beatVideo = fmt === 'reel916' || !!dv.tpl.beat;
  const motion = !!o.motion && !beatVideo && !!dv.tpl.seq && !!dv.creator && motionLevel(dv.creator.look) !== 'none';
  const video = beatVideo || motion;
  const sideOf = dv.seq || dv.tpl.slots > 10 ? exportSideMany : exportSide;
  await ensurePack(dv.type.pack);
  abortCheck(o.signal);
  // `creator` carries the live kit with the number just given; sharp comes from the ORIGINALS recorded at intake.
  const cd = creatorDraw(dv);
  const creator = cd && { ...cd, kit: kitFor(o.number) };
  const base = { template: dv.tpl, text: dv.text, accent: dv.accent, watermark: false, grid: dv.grid, type: dv.type, seq: dv.seq, creator };
  // The song starts loading while the photos are decoded.
  const music = beatVideo ? reelMusic(dv, creator?.kit.kind ?? 'other') : null;
  music?.catch(() => undefined);
  const mmusic = motion ? motionMusic(dv) : undefined;
  const photos = await prepare(dv, sideOf(video ? VIDEO_SIDE : IMAGE_SIDE, used), (p) => progress((video ? 0.1 : 0.3) * p), o.signal);
  try {
    abortCheck(o.signal);
    if (motion) {
      return await exportMotion({ ...base, photos }, (p) => progress(0.1 + 0.9 * p), { signal: o.signal }, await mmusic);
    }
    if (music) {
      const { m, beat, bytes, choice } = await music;
      const input = { ...base, photos, reel: reelOf({ tpl: dv.tpl, reel: choice }, beat) };
      return [await exportVideo(input, (p) => progress(0.1 + 0.9 * p), bytes && m ? { src: bytes, start: sectionStart(m, beat), vol: m.vol } : undefined, { signal: o.signal })];
    }
    // A Price list Status is a seq post (one story frame per page): exportImages writes every frame, in order.
    return await exportImages({ ...base, photos }, (p) => progress(0.3 + 0.7 * p));
  } finally {
    release(dv, photos);
    progress(1);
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

/** The caption facts of a Creator draft: the shop's name, and an item only when the post's headline is an item the person has in their own price list. */
export function factsOf(d: Draft): Omit<CaptionFacts, 'number'> {
  const job = d.creator!.job;
  // The neutral kit's "Your shop" is a stand-in, not a fact: with no kit made the caption carries no name (X2).
  const kit = kitStore.peek();
  const typed = oneSpaced(d.text[headlineKey(job)] ?? '').toLowerCase();
  const item = typed ? kit?.priceLists.flatMap((l) => l.items).find((i) => oneSpaced(i.name).toLowerCase() === typed) : undefined;
  // A creator (kind Creator, an @handle) has no shop: the lead is just "New this week." and the hashtag is the handle.
  const creator = kit?.kind === 'creator';
  return { name: creator ? '' : (kit?.name.trim() ?? ''), lang: postLang(liveKit()), job, item, ...(creator ? { tagFrom: kit.handle?.trim() || kit.name.trim() } : {}) };
}
