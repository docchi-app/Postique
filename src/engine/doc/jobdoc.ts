/*
 * JobDoc (factory F1): one JSON per Creator job in src/templates/creator/jobs/, so a job is DATA. It holds what used to be hand-coded per job in TS:
 * the names (compile.ts / stubs.ts), the kit-signature → frame table, the look defaults, the card-title keys, the Words "Quick lines", the feed-card sample words.
 * Pure: imports types and the JSON only. Price list is not a JobDoc yet (it keeps its entry in src/creator/jobs.ts).
 */
import type { FrameId, Fmt, JobId, Size } from '../../creator/contract';
import newin from '../../templates/creator/jobs/newin.json';
import offer from '../../templates/creator/jobs/offer.json';
import restock from '../../templates/creator/jobs/restock.json';
import love from '../../templates/creator/jobs/love.json';
import ba from '../../templates/creator/jobs/ba.json';
import reel from '../../templates/creator/jobs/reel.json';
import fest from '../../templates/creator/jobs/fest.json';

export type JobDoc = {
  schema: 1;
  id: JobId;
  name: [string, string];
  /** The first format is the job id's own template (`cr-newin`); the others are `${job}-${fmt}`. */
  formats: Fmt[];
  /** The frames the Look panel offers, in order (the first is the default when no kit signature maps). */
  frames: FrameId[];
  /** Slides per format for a carousel with fixed pages. */
  pages?: Partial<Record<Fmt, number>>;
  /** A kit's signature frame → this job's frame. */
  signature: Partial<Record<FrameId, FrameId>>;
  look: { size: Size; sizeFood?: Size };
  /** The card title keys of the job's words. */
  nameKeys: string[];
  /** Words "Quick lines": key → chips per language of the post. */
  phrases?: Record<string, { en: string[]; hi: string[] }>;
  /** AC-B5: the TRUE starter words of a new draft by language (a label, a heading true for any shop; never a number, price, date or name). */
  day1?: Record<'en' | 'hi', Record<string, string>>;
  /** Feed-card / checker sample words by kit: Hindi kit, a food shop, anything else. `{wa}` is the kit's number. Never a new draft's words. */
  sample: Record<'food' | 'other' | 'hi', Record<string, string>>;
};

export const JOBDOCS: JobDoc[] = [newin, offer, restock, love, ba, reel, fest] as unknown as JobDoc[];
const BY_ID = new Map<string, JobDoc>(JOBDOCS.map((d) => [d.id, d]));

/** Jobs that are not JobDocs yet. */
const LEGACY_NAMES: Record<string, [string, string]> = { 'cr-prices': ['Price list', 'रेट लिस्ट'] };

export const jobDoc = (id: string): JobDoc | undefined => BY_ID.get(id);
/** The job's name [English, Hindi]. */
export const jobName = (id: string): [string, string] => BY_ID.get(id)?.name ?? LEGACY_NAMES[id];

/** The sample words of a JobDoc for a kit (`{wa}` filled with the kit's number). */
export function sampleOf(d: JobDoc, k: { lang: string; kind: string; wa?: { number: string } | null }): Record<string, string> {
  const set = k.lang === 'hi' ? d.sample.hi : k.kind === 'food' ? d.sample.food : d.sample.other;
  const wa = k.wa?.number ?? '';
  return Object.fromEntries(Object.entries(set).map(([key, v]) => [key, v.split('{wa}').join(wa)]));
}
