/**
 * Words of the reel controls (music R1, W2). English and Hindi. The lead folds this into i18n.ts after W1 and W2 have both merged.
 */
import type { ReelLen, TransitionId } from '../../engine/beat/types';

export type ReelStrings = {
  /** Sub tab of the Look panel on a beat template. */
  tab: string;
  length: string;
  short: string;
  long: string;
  /** "9.6 s" */
  seconds: (s: number) => string;
  transitions: string;
  transitionsNote: string;
  tr: Record<TransitionId, string>;
  hint: Record<TransitionId, string>;
};

export const REEL_STRINGS: Record<'en' | 'hi', ReelStrings> = {
  en: {
    tab: 'Reel',
    length: 'Length',
    short: 'Short',
    long: 'Long',
    seconds: (s) => `${s.toFixed(1)} s`,
    transitions: 'Transitions',
    transitionsNote: 'On the beat · whole Reel',
    tr: { auto: 'Auto', cut: 'Cut', flash: 'Flash', zoom: 'Zoom punch', slide: 'Slide', whip: 'Whip', glitch: 'Glitch', fade: 'Fade' },
    hint: {
      auto: 'Mixes effects, a bigger one on each bar.',
      cut: 'Clean cuts, exactly on the beat.',
      flash: 'A white flash peaks on each beat.',
      zoom: 'The new photo punches in on the beat.',
      slide: 'Photos slide across and meet on the beat.',
      whip: 'A fast blurred pan that lands on the beat.',
      glitch: 'A short digital glitch on each beat.',
      fade: 'A quick cross-fade centred on the beat.',
    },
  },
  hi: {
    tab: 'रील',
    length: 'लंबाई',
    short: 'छोटी',
    long: 'लंबी',
    seconds: (s) => `${s.toFixed(1)} सेकंड`,
    transitions: 'ट्रांज़िशन',
    transitionsNote: 'बीट पर · पूरी रील',
    tr: { auto: 'ऑटो', cut: 'कट', flash: 'फ़्लैश', zoom: 'ज़ूम पंच', slide: 'स्लाइड', whip: 'व्हिप', glitch: 'ग्लिच', fade: 'फ़ेड' },
    hint: {
      auto: 'ऑटो अलग-अलग इफ़ेक्ट मिलाता है, हर बार की पहली बीट पर बड़ा इफ़ेक्ट।',
      cut: 'साफ़ कट, ठीक बीट पर।',
      flash: 'हर बीट पर सफ़ेद फ़्लैश चमकता है।',
      zoom: 'नई फ़ोटो बीट पर ज़ूम होकर आती है।',
      slide: 'फ़ोटो सरककर बीट पर मिलती हैं।',
      whip: 'तेज़ धुंधला पैन, जो बीट पर रुकता है।',
      glitch: 'हर बीट पर छोटा डिजिटल ग्लिच।',
      fade: 'बीट के आसपास तेज़ क्रॉस-फ़ेड।',
    },
  },
};

export const TRANSITION_ORDER: TransitionId[] = ['auto', 'cut', 'flash', 'zoom', 'slide', 'whip', 'glitch', 'fade'];
export const LENGTH_ORDER: ReelLen[] = ['short', 'long'];
