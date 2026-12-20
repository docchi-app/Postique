import { newDraft, type Draft } from '../ui/Editor';
import type { Img } from '../engine/types';
import { loadFile, PREVIEW_SIDE } from '../engine/photo';
import { newId } from '../drafts/store';
import { setPendingReel } from '../music/handoff';
import { offerMusic } from '../templates/creator/offerMusic';
import { saver } from '../drafts/queue';
import { templateOf } from '../drafts/codec';
import { JOBS, templateFor } from './jobs';
import { liveKit } from './live';
import { creatorState, type Fmt, type JobId, type Look } from './contract';

/**
 * A photo for a new Creator draft: the stored copy, and the size of the ORIGINAL (the stored copy is 2048 px, but bleed needs the original ≥ 1600 px: AC-A2, `sharp`).
 * `img` = the same photo already decoded (the intake sheet decoded it to show the 3 jobs): the draft reuses it instead of decoding again (saves up to 2.5 s on the tap).
 * It is kept as is: its `src` file (made from `blob` when it has none) is what gets written to the drafts store.
 */
export type CreatorPhoto = Blob | { blob: Blob; ow?: number; oh?: number; name?: string; img?: Img };

const asFile = (p: CreatorPhoto, i: number): { file: File; ow?: number; oh?: number; img?: Img } => {
  const o = p instanceof Blob ? { blob: p } : p;
  const type = o.blob.type || 'image/jpeg';
  return { file: new File([o.blob], o.name ?? `creator-${i}.${type.split('/')[1] || 'jpg'}`, { type, lastModified: Date.now() }), ow: 'ow' in o ? o.ow : undefined, oh: 'oh' in o ? o.oh : undefined, img: 'img' in o ? o.img : undefined };
};

/** Waits (at most `ms`) until the photo's first look (faces, sharpness) is done: the record keeps `ow` only for a photo that was looked at (codec keepInfo). */
async function settled(info: { state: string } | undefined, ms: number) {
  for (let t = 0; info && info.state !== 'done' && t < ms; t += 40) await new Promise((r) => setTimeout(r, 40));
}

/**
 * THE one place a Creator draft is made (B0 seam 4): A's Today card and D's intake both call it. Builds the draft for (job, fmt) with the photos in its slots,
 * the job's default Look for the live kit (or `look`), no Postique watermark (D-063), writes it to the drafts store and returns its id; the caller opens it
 * with the app's `openDraft(id)`. Rejects if the draft could not be written (the caller shows the "could not save" state).
 */
export async function createCreatorDraft(o: { job: JobId; fmt: Fmt; photos: CreatorPhoto[]; look?: Look; /** Words to start from (D's intake: the headline says "Fresh today" until an item is picked). */ text?: Record<string, string> }): Promise<string> {
  const id = templateFor(o.job, o.fmt);
  const tpl = id ? templateOf(id) : undefined;
  if (!tpl) throw new Error(`createCreatorDraft: no template for ${o.job} ${o.fmt}`);
  const look = o.look ?? JOBS[o.job].defaults(liveKit());
  // Q5 (spec defaults): the Offer Reel starts on the music/v1 default track for the kit's kind (newDraft takes the handoff once).
  if (tpl.beat && o.job === 'cr-offer') setPendingReel({ tplId: tpl.id, len: 'short', music: offerMusic(liveKit().kind) });
  const base = newDraft(tpl);
  const raw = await Promise.all(
    base.raw.map(async (_, i) => {
      const p = o.photos[i];
      if (!p) return null;
      const { file, ow, oh, img: given } = asFile(p, i);
      const img = given ? { ...given, src: given.src ?? file, info: given.info } : await loadFile(file, PREVIEW_SIDE).catch(() => null);
      if (img?.info && ow && oh) Object.assign(img.info, { ow, oh });
      await settled(img?.info, 2500);
      return img;
    }),
  );
  if (o.photos.length && !raw.some(Boolean)) throw new Error('createCreatorDraft: none of the photos could be read');
  const draft: Draft = { ...base, raw, watermark: false, text: { ...base.text, ...o.text }, creator: creatorState(o.job, o.fmt, look) };
  const did = newId();
  saver.save(did, draft, undefined, 'draft');
  if (!(await saver.flush())) throw new Error('createCreatorDraft: the draft could not be saved');
  return did;
}
