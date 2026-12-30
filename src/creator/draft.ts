import { bestProductName } from '../engine/doc/productwords';
import { newDraft, type Draft } from '../ui/Editor';
import { seqFields, seqOfLength, seqSlots } from '../engine/seq';
import type { Img } from '../engine/types';
import { loadFile, PREVIEW_SIDE } from '../engine/photo';
import { newId } from '../drafts/store';
import { listDrafts } from '../drafts/db';
import { setPendingReel } from '../music/handoff';
import { offerMusic } from '../templates/plugins/offerMusic';
import { saver } from '../drafts/queue';
import { templateOf } from '../drafts/codec';
import { JOBS, templateFor } from './jobs';
import { jobDoc } from '../engine/doc/jobdoc';
import { liveKit } from './live';
import { openingGreet } from './festivalDays';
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
 * A doc template's items for a new draft (S2.3). A photo job: one item per photo, 1 to 3 (up to its max), so no "Sample" slot is ever shown. A price list:
 * one row per line of the kit's price list (up to its max), the first photo is the band. Any other template is returned as it is.
 */
export function withItems(base: Draft, photoCount: number, listId?: string): Draft {
  const tpl = base.tpl;
  if (!tpl.seq) return base;
  const spec = tpl.seq;
  let n = spec.min;
  const seeded: Record<string, string> = {};
  const rows = liveKit().priceLists;
  const list = spec.fixed ? (rows.find((l) => l.id === listId) ?? rows[0]) : undefined;
  if (list) {
    const items = list.items.filter((i) => i.name.trim() || i.price.trim()).slice(0, spec.max);
    n = Math.max(spec.min, items.length);
    items.forEach((it, k) => ((seeded[`b${k + 1}.name`] = it.name), (seeded[`b${k + 1}.price`] = it.price)));
  } else if (!spec.fixed) n = Math.min(spec.max, Math.max(spec.min, Math.min(3, Math.ceil(photoCount / Math.max(1, spec.body[0]?.slots ?? 1)))));
  const seq = seqOfLength(spec, n);
  const slots = seqSlots(tpl, seq);
  const text = { ...Object.fromEntries(seqFields(tpl, seq).map((f) => [f.key, f.value])), ...base.text, ...seeded };
  return { ...base, seq, raw: Array(slots).fill(null), crop: Array(slots).fill('auto'), text };
}

/**
 * THE one place a Creator draft is made (B0 seam 4): A's Today card and D's intake both call it. Builds the draft for (job, fmt) with the photos in its slots,
 * the job's default Look for the live kit (or `look`), no Postique watermark (D-063), writes it to the drafts store and returns its id; the caller opens it
 * with the app's `openDraft(id)`. Rejects if the draft could not be written (the caller shows the "could not save" state).
 */
export type CreatorDraftIn = { job: JobId; fmt: Fmt; photos: CreatorPhoto[]; look?: Look; /** Price list: which of the kit's lists seeds the rows (default: the first). */ listId?: string; /** Words to start from (D's intake: the headline says "Fresh today" until an item is picked). */ text?: Record<string, string>; /** S1: made from the Today card. */ src?: 'today' };

/** AC-B5: a job's true starter words (JobDoc.day1) in the kit's language: only words that are true for any shop (a label, a heading), never a number, price, date or name. */
const day1Of = (job: JobId): Record<string, string> => {
  const w = jobDoc(job)?.day1?.[liveKit().lang === 'hi' ? 'hi' : 'en'] ?? {};
  const best = job === 'cr-reel' ? bestProductName(liveKit()) : '';
  if (job === 'cr-fest') return { ...w, greet: openingGreet(liveKit().lang === 'hi') };
  return best ? { ...w, name: best } : w;
};

/** The draft of `createCreatorDraft`, built but NOT written: the editor opens it as a new post, which becomes a draft on the first real change. */
export async function buildCreatorDraft(o: CreatorDraftIn): Promise<Draft> {
  const id = templateFor(o.job, o.fmt);
  const tpl = id ? templateOf(id) : undefined;
  if (!tpl) throw new Error(`createCreatorDraft: no template for ${o.job} ${o.fmt}`);
  const look = o.look ?? JOBS[o.job].defaults(liveKit());
  // Q5 (spec defaults): the Offer Reel starts on the music/v1 default track for the kit's kind (newDraft takes the handoff once).
  if (tpl.beat && o.job === 'cr-offer') setPendingReel({ tplId: tpl.id, len: 'short', music: offerMusic(liveKit().kind) });
  const base = withItems(newDraft(tpl), o.photos.length, o.listId);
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
  // a shared-in chat screenshot keeps the top of the chat, like one added in the editor
  const crop = o.job === 'cr-love' ? base.crop.map(() => 'top' as const) : base.crop;
  const draft: Draft = { ...base, raw, crop, watermark: false, text: { ...base.text, ...day1Of(o.job), ...o.text }, creator: creatorState(o.job, o.fmt, look, { perFrame: tpl.seq?.perPage ?? 1, src: o.src }) };
  return draft;
}

/** Builds the draft and writes it (Share needs an id at once, and the tests/other callers want one): see `buildCreatorDraft` for the lazy kind. */
export async function createCreatorDraft(o: CreatorDraftIn): Promise<string> {
  const draft = await buildCreatorDraft(o);
  const did = newId();
  saver.save(did, draft, undefined, 'draft');
  if (!(await saver.flush()) && saver.waiting(did)) {
    await saver.refuse(did);
    throw new Error('createCreatorDraft: the draft could not be saved');
  }
  return did;
}

const sameDay = (a: number, b: number) => new Date(a).toDateString() === new Date(b).toDateString();

/**
 * The id of the newest unfinished draft of this job that was last changed today, or null. Opening a template that has one CONTINUES it (owner, D-0xx):
 * a fresh draft comes only from "Start new". A draft already shared or saved ("Saved ✓") is finished work, so it does not count.
 */
export async function todayDraftOf(job: JobId, src?: 'today', now = Date.now()): Promise<string | null> {
  try {
    const recs = await listDrafts();
    const mine = recs
      .filter((r) => r.status === 'draft' && sameDay(r.updated, now))
      .sort((a, b) => b.updated - a.updated)
      .find((r) => {
        try {
          const c = (JSON.parse(r.json) as { creator?: { job?: string; src?: string } }).creator;
          return c?.job === job && c?.src === src;
        } catch {
          return false;
        }
      });
    return mine?.id ?? null;
  } catch {
    return null;
  }
}
