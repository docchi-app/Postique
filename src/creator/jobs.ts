import { JOBDOCS, sampleOf, type JobDoc } from '../engine/doc/jobdoc';
import { JOB_IDS, type FrameId, type Fmt, type Job, type JobId, type Kit, type Look, type Size } from './contract';

/*
 * The four Creator jobs (spec: B0 contract + "Controlled options" in templates/index.md). Data only; the templates live in src/templates/creator/.
 * Template ids: the job's first format is the job id itself (`cr-newin`), every other format is `${job}-${fmt}` (`cr-newin-status916`).
 * These ids are stored in drafts: do not rename them.
 */
const SIZES: Size[] = ['S', 'M', 'L'];

/** The template id of a job in a format. */
export const templateId = (job: JobId, fmt: Fmt, first: Fmt): string => (fmt === first ? job : `${job}-${fmt}`);

/** What `make` needs of a job; a JobDoc gives it all, Price list (not a JobDoc yet) gives it by hand. */
type Spec = Pick<JobDoc, 'id' | 'formats' | 'frames' | 'signature' | 'look' | 'nameKeys'> & { pages?: Job['pages']; sample: Job['sample'] };

const signatureFrame = (spec: Spec, k: Kit, frames: FrameId[]): FrameId | undefined => {
  const f = spec.signature[k.signature];
  return f && frames.includes(f) ? f : undefined;
};

function make(spec: Spec): Job {
  const { id, formats, frames } = spec;
  const first = formats[0];
  return {
    id,
    formats,
    templateOf: Object.fromEntries(formats.map((f) => [f, templateId(id, f, first)])) as Job['templateOf'],
    options: { sizes: SIZES, frames, needsSharp: frames.filter((f) => f === 'bleed') },
    pages: spec.pages ?? {},
    nameKeys: spec.nameKeys,
    sample: spec.sample,
    defaults: (k: Kit): Look => ({ style: 'elegant', size: k.kind === 'food' && spec.look.sizeFood ? spec.look.sizeFood : spec.look.size, frame: signatureFrame(spec, k, frames) ?? frames[0], swatch: 'tint' }),
  };
}

/** Price list: not a JobDoc yet (menu plugin, photo band off for the food kit, a long Status list drops it itself). */
const PRICES: Spec = { id: 'cr-prices', formats: ['feed45', 'status916'], frames: ['print', 'deckle', 'scallop'], signature: { scallop: 'scallop', print: 'print', cameo: 'deckle', stack: 'print' }, look: { size: 'M', sizeFood: 'S' }, nameKeys: [], sample: () => ({}) };

const SPECS = Object.fromEntries([...JOBDOCS.map((d): Spec => ({ ...d, sample: (k: Kit) => sampleOf(d, k) })), PRICES].map((s) => [s.id, s])) as Record<JobId, Spec>;
export const JOBS: Record<JobId, Job> = Object.fromEntries(Object.values(SPECS).map((s) => [s.id, make(s)])) as Record<JobId, Job>;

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
  const sig = signatureFrame(SPECS[job], kit, o.frames);
  const pick = sig && !o.needsSharp.includes(sig) ? sig : (o.frames.find((f) => !o.needsSharp.includes(f)) ?? frame);
  return { frame: pick, auto: true };
}
