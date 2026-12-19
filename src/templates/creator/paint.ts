/**
 * Canvas primitives for the Creator templates. Everything draws in the mockups' units (1080 px wide) so a number in
 * `_renderer/templates2.js` is the number here (kitdraw.ts `post()` scales the design-unit canvas).
 * Fonts: Instrument Serif (display), Inter Tight (body, labels, numbers), Caveat (hand); Hindi swaps to
 * Tiro Devanagari Hindi, Mukta and Kalam. Hindi is never letter-spaced (it splits the shirorekha).
 */
export { PAPER, INK } from '../../creator/oklch';
export { isDevanagari as isHi } from '../../engine/text';

const SERIF = '"Instrument Serif", "Tiro Devanagari Hindi", Georgia, serif';
const SERIF_HI = '"Tiro Devanagari Hindi", "Anek Devanagari", serif';
const SANS = '"Inter Tight", "Mukta", system-ui, sans-serif';
const SANS_HI = '"Mukta", "Anek Devanagari", sans-serif';
const HAND = 'Caveat, "Kalam", cursive';
const HAND_HI = 'Kalam, "Anek Devanagari", cursive';

export type Role = 'disp' | 'body' | 'lab' | 'num' | 'hand';
/** CSS font shorthand for a role (weights as in render.html). */
export function face(role: Role, size: number, hi: boolean, weight?: number): string {
  switch (role) {
    case 'disp':
      return `400 ${size}px ${hi ? SERIF_HI : SERIF}`;
    case 'hand':
      return `${hi ? 400 : 600} ${size}px ${hi ? HAND_HI : HAND}`;
    case 'lab':
      return `${weight ?? 600} ${size}px ${hi ? SANS_HI : SANS}`;
    case 'num':
      return `${weight ?? 600} ${size}px ${SANS}`;
    default:
      return `${weight ?? (hi ? 400 : 500)} ${size}px ${hi ? SANS_HI : SANS}`;
  }
}
/** Line height as a multiple of the font size (render.html). */
export const LEAD: Record<Role, (hi: boolean) => number> = {
  disp: (hi) => (hi ? 1.22 : 0.95),
  body: (hi) => (hi ? 1.45 : 1.3),
  lab: (hi) => (hi ? 1.45 : 1.2),
  num: () => 1,
  hand: () => 1.1,
};


