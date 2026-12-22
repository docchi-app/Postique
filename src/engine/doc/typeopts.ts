/*
 * Text options of a Creator post (S1.3): 5 type pairs (each with a Devanagari partner), size S/M/L, case, align.
 * Closed lists; the engine applies them. Fonts: Instrument Serif / Inter Tight / Caveat / Anton / Space Mono are the app's own (index.html),
 * Tiro Devanagari Hindi / Mukta / Kalam are the Creator fonts (src/creator/fonts.ts); Anek Devanagari is in index.html.
 */
import { DEFAULT_CREATOR_TYPE, type CreatorType, type Size, type TypePair } from '../../creator/contract';

export type DocRole = 'display' | 'body' | 'label' | 'num';
type Spec = { latin: string; hi: string; weight: number; hiWeight: number; lead: number; hiLead: number; track: number };

const mk = (latin: string, hi: string, weight: number, hiWeight: number, lead: number, hiLead: number, track = 0): Spec => ({ latin, hi, weight, hiWeight, lead, hiLead, track });
const SANS = mk('"Inter Tight", system-ui, sans-serif', 'Mukta, "Anek Devanagari", sans-serif', 500, 400, 1.3, 1.45);
const SANS_B = mk('"Inter Tight", system-ui, sans-serif', 'Mukta, "Anek Devanagari", sans-serif', 700, 700, 1.05, 1.35);
const NUM = mk('"Inter Tight", system-ui, sans-serif', 'Mukta, sans-serif', 600, 600, 1, 1.2);

/** [display, body, label, num] per pair. */
const PAIRS: Record<TypePair, Record<DocRole, Spec>> = {
  classic: { display: mk('"Instrument Serif", Georgia, serif', '"Tiro Devanagari Hindi", "Anek Devanagari", serif', 400, 400, 0.95, 1.22), body: SANS, label: { ...SANS, weight: 600, lead: 1.2 }, num: NUM },
  modern: { display: SANS_B, body: SANS, label: { ...SANS, weight: 600, lead: 1.2 }, num: NUM },
  hand: { display: mk('Caveat, cursive', 'Kalam, "Anek Devanagari", cursive', 700, 700, 1.0, 1.3), body: mk('Caveat, cursive', 'Kalam, "Anek Devanagari", cursive', 600, 400, 1.05, 1.35), label: SANS_B, num: NUM },
  display: { display: mk('Anton, Impact, sans-serif', '"Anek Devanagari", Mukta, sans-serif', 400, 700, 1.0, 1.25, 0.01), body: SANS, label: { ...SANS, weight: 600, lead: 1.2 }, num: NUM },
  mono: { display: mk('"Space Mono", ui-monospace, monospace', 'Mukta, sans-serif', 700, 700, 1.1, 1.35), body: mk('"Space Mono", ui-monospace, monospace', 'Mukta, sans-serif', 400, 400, 1.3, 1.45), label: mk('"Space Mono", ui-monospace, monospace', 'Mukta, sans-serif', 700, 600, 1.2, 1.4), num: mk('"Space Mono", ui-monospace, monospace', 'Mukta, sans-serif', 700, 700, 1, 1.2) },
};

/** S/M/L scale the fit MAXIMUM; the 26 px floor never moves. */
export const SIZE_SCALE: Record<Size, number> = { S: 0.86, M: 1, L: 1.14 };
export const FLOOR = 26;

export type TextOpts = { pair: TypePair; scale: number; upper: boolean; centre: boolean };
export const optsOf = (t: CreatorType | undefined): TextOpts => {
  const o = t ?? DEFAULT_CREATOR_TYPE;
  return { pair: o.pair, scale: SIZE_SCALE[o.size], upper: o.case === 'upper', centre: o.align === 'centre' };
};

export const fontOf = (pair: TypePair, role: DocRole, px: number, hi: boolean) => {
  const s = PAIRS[pair][role];
  return `${hi ? s.hiWeight : s.weight} ${px}px ${hi ? s.hi : s.latin}`;
};
export const leadOf = (pair: TypePair, role: DocRole, hi: boolean) => (hi ? PAIRS[pair][role].hiLead : PAIRS[pair][role].lead);
export const trackOf = (pair: TypePair, role: DocRole, hi: boolean) => (hi ? 0 : PAIRS[pair][role].track);
