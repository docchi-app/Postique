/**
 * Where a Creator post keeps "what is it" and what language its words are in. A leaf module (no UI, no draft store), so the editor, the intake and the
 * caption all read the same field and cannot disagree. The field is the job's own: `Job.nameKeys[0]` (contract.ts), never guessed from a template.
 */
import type { JobId, Kit } from '../contract';
import { JOBS, templateFor } from '../jobs';
import { templateOf } from '../../drafts/codec';
import { DSTRINGS } from '../strings-d';

export const headlineKey = (job: JobId): string => JOBS[job].nameKeys[0] ?? 'name';

/**
 * The key a given draft's post really shows that headline under. New in and Restock keep the name per item (`b1.name`), with no shared `name`; a doc with
 * both (Product Reel) wears item 1's own word only with several products on. Reading the job's bare key there finds nothing the person typed.
 */
export const headlineKeyIn = (job: JobId, tpl: { fields: { key: string }[] } | undefined, show?: Record<string, boolean>): string => {
  const key = headlineKey(job);
  const has = (k: string) => !!tpl?.fields.some((f) => f.key === k);
  return has(`b1.${key}`) && (!has(key) || show?.several === true) ? `b1.${key}` : key;
};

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
