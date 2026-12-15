/*
 * Wave 1 drafts: six templates (and their variants) waiting for the owner's OK (docs/team/mockups/wave1/).
 * They are NOT in TEMPLATES (src/templates/index.ts), so Home and the editor never show them; only the QA harness
 * draws them. On approval the builder ports them onto the merged wave-0 kit and registers them.
 */
import type { Template } from '../../engine/types';
import { scrapbook3Copy, scrapbook3Tpl, scrapbookCopy, scrapbookTpl } from './scrapbook';
import { tripCopy, tripTpl } from './trip';
import { bestiesCopy, bestiesTpl } from './besties';
import { birthdayCopy, birthdayW1Tpl } from './birthday';
import { festive3Copy, festive3Tpl, festiveCopy, festiveTpl } from './festive';
import { beforeAfter3Copy, beforeAfter3Tpl, beforeAfterCopy, beforeAfterTpl } from './beforeafter';

export const DRAFTS: Template[] = [scrapbookTpl, scrapbook3Tpl, tripTpl, bestiesTpl, birthdayW1Tpl, beforeAfterTpl, beforeAfter3Tpl, festiveTpl, festive3Tpl];

/** Example copy per draft: English is the template's own; these are the Hinglish and Hindi sets. */
export const DRAFT_COPY: Record<string, { hinglish: Record<string, string>; hindi: Record<string, string> }> = {
  [scrapbookTpl.id]: scrapbookCopy,
  [scrapbook3Tpl.id]: scrapbook3Copy,
  [tripTpl.id]: tripCopy,
  [bestiesTpl.id]: bestiesCopy,
  [birthdayW1Tpl.id]: birthdayCopy,
  [beforeAfterTpl.id]: beforeAfterCopy,
  [beforeAfter3Tpl.id]: beforeAfter3Copy,
  [festiveTpl.id]: festiveCopy,
  [festive3Tpl.id]: festive3Copy,
};
