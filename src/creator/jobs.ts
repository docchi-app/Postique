import { newinCopy, restockCopy } from './copy-b';
import { offerSample } from './copy-b2';
import { JOB_IDS, type FrameId, type Fmt, type Job, type JobId, type Kit, type Look, type Size } from './contract';

/*
 * The four Creator jobs (spec: B0 contract + "Controlled options" in templates/index.md). Data only; the templates live in src/templates/creator/.
 * Template ids: the job's first format is the job id itself (`cr-newin`), every other format is `${job}-${fmt}` (`cr-newin-status916`).
 * These ids are stored in drafts: do not rename them.
 */
const SIZES: Size[] = ['S', 'M', 'L'];

/** The template id of a job in a format. */
export const templateId = (job: JobId, fmt: Fmt, first: Fmt): string => (fmt === first ? job : `${job}-${fmt}`);

/** The frame a kit's signature turns into for each job (K1 scallop, K2 print, K3 cameo; Offer: scallopc / ticket / circle; Restock: bleed / print / deckle). */
const SIGNATURE: Record<JobId, Partial<Record<FrameId, FrameId>>> = {
  'cr-newin': { scallop: 'scallop', print: 'print', cameo: 'cameo', stack: 'stack' },
  'cr-offer': { scallop: 'scallopc', print: 'ticket', cameo: 'circle', stack: 'ticket' },
  'cr-restock': { scallop: 'bleed', print: 'print', cameo: 'deckle', stack: 'print' },
  'cr-prices': { scallop: 'scallop', print: 'print', cameo: 'deckle', stack: 'print' },
};

/** The frame this kit's signature turns into for the job, if the job offers it. */
const signatureFrame = (job: JobId, k: Kit, frames: FrameId[]): FrameId | undefined => {
  const f = SIGNATURE[job][k.signature];
  return f && frames.includes(f) ? f : undefined;
};

function make(id: JobId, formats: Fmt[], frames: FrameId[], pages: Job['pages'] = {}, nameKeys: string[] = ['name'], sample: Job['sample'] = (k: Kit) => ({ name: k.name })): Job {
  const first = formats[0];
  return {
    id,
    formats,
    templateOf: Object.fromEntries(formats.map((f) => [f, templateId(id, f, first)])) as Job['templateOf'],
    options: { sizes: SIZES, frames, needsSharp: frames.filter((f) => f === 'bleed') },
    pages,
    nameKeys,
    sample,
    // a Price list's photo band: off for the food kit, on (M) elsewhere, as D-A4; a long Status list drops it itself
    defaults: (k: Kit): Look => ({ style: 'elegant', size: id === 'cr-prices' ? (k.kind === 'food' ? 'S' : 'M') : 'M', frame: signatureFrame(id, k, frames) ?? frames[0], swatch: 'tint' }),
  };
}

export const JOBS: Record<JobId, Job> = {
  'cr-newin': make('cr-newin', ['feed45', 'status916'], ['scallop', 'print', 'cameo', 'stack'], { feed45: 5 }, ['name'], newinCopy),
  'cr-offer': make('cr-offer', ['status916', 'reel916', 'feed45'], ['circle', 'scallopc', 'ticket', 'stamp'], {}, ['title'], offerSample),
  'cr-restock': make('cr-restock', ['status916', 'feed45'], ['bleed', 'print', 'deckle', 'cameo'], {}, ['name', 'sub'], restockCopy),
  'cr-prices': make('cr-prices', ['feed45', 'status916'], ['print', 'deckle', 'scallop'], {}, [], () => ({})),
};

export const jobOf = (id: string): Job | undefined => (JOB_IDS as string[]).includes(id) ? JOBS[id as JobId] : undefined;

/** The template id for a job in a format (Story shares the Status variant); undefined if the job has no such format. */
export function templateFor(job: JobId, fmt: Fmt): string | undefined {
  const j = JOBS[job];
  return j.templateOf[fmt === 'story916' ? 'status916' : fmt];
}

/** Every (job, format) pair with its template id: what the registry has to hold. */
export const ALL_VARIANTS: { job: JobId; fmt: Fmt; id: string }[] = JOB_IDS.flatMap((job) => JOBS[job].formats.map((fmt) => ({ job, fmt, id: JOBS[job].templateOf[fmt]! })));

/**
 * Auto-mat (AC-B2): a frame that needs a sharp original (bleed) on a soft photo falls back to the shop's signature frame for this job, else the first frame
 * that does not need one. `auto` is true when it fell back (the editor shows "Framed to look sharper" in the preview only).
 */
export function autoFrame(job: JobId, frame: FrameId, sharp: boolean, kit: Kit): { frame: FrameId; auto: boolean } {
  const o = JOBS[job].options;
  if (sharp || !o.needsSharp.includes(frame)) return { frame, auto: false };
  const sig = signatureFrame(job, kit, o.frames);
  const pick = sig && !o.needsSharp.includes(sig) ? sig : (o.frames.find((f) => !o.needsSharp.includes(f)) ?? frame);
  return { frame: pick, auto: true };
}
