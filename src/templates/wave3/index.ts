/**
 * Wave 3: season 1 (D-061, docs/team/features/season-1.md): 2026 Wrapped carousel + Reel, Ek Dor kite Reel, Three Lights.
 * Registered first in src/templates/index.ts (seasonal); Home lists them in src/ui/homeSplit.ts.
 * Each builder adds ONE line to WAVE3 and one DRAFT_COPY entry for its template; nothing else here.
 */
import type { Template } from '../../engine/types';
import { threeLightsCopy, threeLightsTpl } from './threelights';

export const WAVE3: Template[] = [threeLightsTpl];

/** Example copy per template (Hinglish and Hindi sets), for the QA harness. */
export const DRAFT_COPY: Record<string, { hinglish: Record<string, string>; hindi: Record<string, string> }> = {
  [threeLightsTpl.id]: threeLightsCopy,
};
