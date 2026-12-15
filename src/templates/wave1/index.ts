/*
 * The wave-1 templates (registered in src/templates/index.ts) and their Hinglish / Hindi example copy, which the QA
 * harness and qa/wave1.mjs read for the mockup sheets. Each template also carries its Hinglish set as `copy.hinglish`
 * (the Text tab's switch). Scrapbook, Before / after and the Festive card are ONE template each: the 1-slide and 3-slide
 * versions (and the festive occasions) are the layout chips, see each file.
 */
import type { Template } from '../../engine/types';
import { scrapbookCopy, scrapbookTpl } from './scrapbook';
import { tripCopy, tripTpl } from './trip';
import { bestiesCopy, bestiesTpl } from './besties';
import { birthdayCopy, birthdayW1Tpl } from './birthday';
import { festiveCopy, festiveTpl } from './festive';
import { beforeAfterCopy, beforeAfterTpl } from './beforeafter';

export { scrapbookTpl, tripTpl, bestiesTpl, birthdayW1Tpl, festiveTpl, beforeAfterTpl };

export const WAVE1: Template[] = [scrapbookTpl, tripTpl, bestiesTpl, birthdayW1Tpl, beforeAfterTpl, festiveTpl];

/** Example copy per template: English is the template's own; these are the Hinglish and Hindi sets. */
export const DRAFT_COPY: Record<string, { hinglish: Record<string, string>; hindi: Record<string, string> }> = {
  [scrapbookTpl.id]: scrapbookCopy,
  [tripTpl.id]: tripCopy,
  [bestiesTpl.id]: bestiesCopy,
  [birthdayW1Tpl.id]: birthdayCopy,
  [beforeAfterTpl.id]: beforeAfterCopy,
  [festiveTpl.id]: festiveCopy,
};
