/**
 * Where a Creator post keeps "what is it" and what language its words are in. A leaf module (no UI, no draft store), so the editor, the intake and the
 * caption all read the same field and cannot disagree. The field is the job's own: `Job.nameKeys[0]` (contract.ts), never guessed from a template.
 */
import type { JobId, Kit } from '../contract';
import { JOBS, templateFor } from '../jobs';
import { templateOf } from '../../drafts/codec';
import { DSTRINGS } from '../strings-d';

export const headlineKey = (job: JobId): string => JOBS[job].nameKeys[0] ?? 'name';

/** The language of the POST (the kit's), not of the app around it: a Devanagari shop gets Hindi words whatever the menus say (X3). */
export const postLang = (kit: Pick<Kit, 'lang'>): 'en' | 'hi' => (kit.lang === 'hi' ? 'hi' : 'en');

/** What a post made from a shared photo says until an item is picked: the one true thing we know (the photo is from today). */
export const freshText = (lang: 'en' | 'hi') => DSTRINGS[lang].freshToday;
export const isFresh = (s: string) => s === DSTRINGS.en.freshToday || s === DSTRINGS.hi.freshToday;

/**
 * Slides in the 4:5 post RIGHT NOW: read from the live template (its `pages` follows the live kit: New in is 5 slides with a number, 4 without;
 * a Price list takes as many as its rows need), never from a constant.
 */
export const feedSlidesOf = (job: JobId): number => {
  const id = templateFor(job, 'feed45');
  return (id && templateOf(id)?.pages) || 1;
};
