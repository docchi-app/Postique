/** Wave 4: birthday carousels (D-099). Registered first in src/templates/index.ts; Home lists them in src/ui/homeSplit.ts. */
import type { Template } from '../../engine/types';
import { superhitCopy, superhitTpl } from './superhit';
import { partyTableCopy, partyTableTpl } from './table';

export const WAVE4: Template[] = [partyTableTpl, superhitTpl];

/** Example copy per template (Hinglish and Hindi sets), for the QA harness. */
export const DRAFT_COPY: Record<string, { hinglish: Record<string, string>; hindi: Record<string, string> }> = {
  [partyTableTpl.id]: partyTableCopy,
  [superhitTpl.id]: superhitCopy,
};
