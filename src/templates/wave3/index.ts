/**
 * Wave 3: season 1 (D-061, docs/team/features/season-1.md): 2026 Wrapped carousel + Reel, Ek Dor kite Reel, Three Lights.
 * Registered first in src/templates/index.ts (seasonal); Home lists them in src/ui/homeSplit.ts.
 * Each builder adds ONE line to WAVE3 and one DRAFT_COPY entry for its template; nothing else here.
 */
import type { Template } from '../../engine/types';
import { ekDorTpl } from './ekdor';
import { threeLightsCopy, threeLightsTpl } from './threelights';
import { wrapped12Copy, wrapped12Tpl } from './wrapped12';
import { wrapped12ReelCopy, wrapped12ReelTpl } from './wrapped12reel';

export const WAVE3: Template[] = [wrapped12Tpl, wrapped12ReelTpl, ekDorTpl, threeLightsTpl];

/** Example copy per template (Hinglish and Hindi sets), for the QA harness. */
export const DRAFT_COPY: Record<string, { hinglish: Record<string, string>; hindi: Record<string, string> }> = {
  [wrapped12Tpl.id]: wrapped12Copy,
  [wrapped12ReelTpl.id]: wrapped12ReelCopy,
  [ekDorTpl.id]: {
    hinglish: ekDorTpl.copy!.hinglish!,
    hindi: {
      c1: 'पहली चाय, पहली पतंग', t1: '14 जनवरी · सुबह 6:40',
      c2: 'इमरती, अभी भी गरम', t2: 'सुबह 11:30',
      c3: 'छत पहले से भरी हुई', t3: 'दोपहर 2:10',
      c4: 'छत पर चार। एक भी पतंग नहीं कटी।', t4: 'शाम 4:45',
      c5: 'आख़िरी पतंग 6:15 पर उतरी', t5: 'शाम 6:15',
      end: 'पतंग, छत, और तुम', sub: 'पूरा दिन, एक डोर में', tag: 'उत्तरायण · 14 जनवरी',
    },
  },
  [threeLightsTpl.id]: threeLightsCopy,
};
