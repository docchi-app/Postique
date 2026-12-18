/**
 * Wave 3: season 1 (D-061, docs/team/features/season-1.md): 2026 Wrapped carousel + Reel, Ek Dor kite Reel, Three Lights.
 * Registered first in src/templates/index.ts (seasonal); Home lists them in src/ui/homeSplit.ts.
 * Each builder adds ONE line to WAVE3 and one DRAFT_COPY entry for its template; nothing else here.
 */
import type { Template } from '../../engine/types';
import { wrapped12ReelTpl } from './wrapped12reel';

export const WAVE3: Template[] = [wrapped12ReelTpl];

/** Example copy per template (Hinglish and Hindi sets), for the QA harness. */
export const DRAFT_COPY: Record<string, { hinglish: Record<string, string>; hindi: Record<string, string> }> = {
  [wrapped12ReelTpl.id]: {
    hinglish: wrapped12ReelTpl.copy!.hinglish!,
    hindi: {
      year: '2026',
      title: 'बारह तस्वीरें, एक साल।',
      titleHi: 'साल भर की झलक',
      c1: 'धीमी शुरुआत, गर्मजोशी बरक़रार।',
      c2: 'तीन शादियाँ, एक दुपट्टा।',
      c3: 'गुलाबी रंग ढूँढते रहे।',
      c4: 'सुनहरे खेत, जहाँ नज़र गई।',
      c5: 'उत्तर की ओर सड़क।',
      c6: 'पहली बारिश। कोई नहीं भागा।',
      c7: 'धीमा पानी, धीमे दिन।',
      c8: 'घर की लंबी ड्राइव।',
      c9: 'आख़िर खिड़की वाली सीट।',
      c10: 'गुलाबी पत्थर में खो गए।',
      c11: 'रोशनी, और घर।',
      c12: 'और हम, साल के आख़िर में।',
      end: 'सहेज लिया।',
      endHi: 'अलविदा',
      ask: 'आपका महीना कौन-सा था?',
      askB: 'नीचे बताइए',
    },
  },
};
