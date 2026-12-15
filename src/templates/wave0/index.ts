/*
 * The three wave-0 templates (registered in src/templates/index.ts) and their Hinglish / Hindi example copy, which the QA
 * harness and qa/wave0.mjs read for the mockup sheets. Each template also carries its Hinglish set as `copy.hinglish` (the Text tab's switch).
 */
import type { Template } from '../../engine/types';
import { dumpCopy, dumpW0Tpl } from './dump';
import { tipsCopy, tipsTpl } from './tips';
import { wrappedTpl, wrappedCopy } from './wrapped';

export const DRAFTS: Template[] = [wrappedTpl, dumpW0Tpl, tipsTpl];

/** Example copy per draft: English is the template's own; these are the Hinglish and Hindi sets. */
export const DRAFT_COPY: Record<string, { hinglish: Record<string, string>; hindi: Record<string, string> }> = {
  [wrappedTpl.id]: wrappedCopy,
  [dumpW0Tpl.id]: dumpCopy,
  [tipsTpl.id]: tipsCopy,
};
