import type { Look, Theme } from '../../creator/contract';
import { INK, PAPER } from './b2draw';

export type ThemeX = Theme & { ink2: string; onAcc: string };

function rgba(hex: string, a: number) {
  const n = parseInt(hex.slice(1, 7), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

/** The base theme plus the two the mockup's `theme()` adds: the quiet ink (62 % light / 66 % deep / 74 % Bold) and the ink that sits on the accent. */
export function themeX(th: Theme, look: Look): ThemeX {
  const bold = look.style === 'bold';
  return { ...th, ink2: rgba(th.ink, bold ? 0.74 : th.dark ? 0.66 : 0.62), onAcc: bold ? th.bg : th.dark ? INK : PAPER };
}
