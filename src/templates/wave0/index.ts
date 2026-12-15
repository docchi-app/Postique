/*
 * Wave 0 drafts: three hero templates waiting for the owner's OK (docs/team/mockups/wave0/).
 * They are NOT in TEMPLATES (src/templates/index.ts), so Home and the editor never show them; only the QA harness
 * draws them. On approval the builder registers them (or, once the slice's `hidden` flag is on main, adds them with
 * `hidden: true` first).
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
