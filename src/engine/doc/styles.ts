/** Style tokens (S1): Elegant and Bold only (Minimal / Playful are LATER). A style is a token set; docs never name colours. */
import type { Look } from '../../creator/contract';

export type StyleTokens = { pillSolid: boolean; ruleW: number; nameWeight?: number; shadeBottom: number };
export const STYLES: Record<Look['style'], StyleTokens> = {
  elegant: { pillSolid: false, ruleW: 2, shadeBottom: 0.7 },
  bold: { pillSolid: true, ruleW: 4, nameWeight: 700, shadeBottom: 0.78 },
};
