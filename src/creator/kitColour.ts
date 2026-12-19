/*
 * A hue and a chroma (from the photos, or the kind's palette, or the person's pick) -> the kit's seven colours (contract `KitColour`).
 * Lightness is fixed per swatch (AC-A3): tint 0.95 · mid 0.86 · deep 0.30 · seed 0.50, with chroma scaled from the brand chroma the way the
 * approved kits are (K1 rose: ground C 0.016, deep C 0.060 at brand C 0.150). Out-of-gamut colours lose chroma, never lightness (oklchToHex).
 */
import type { KitColour } from './contract';
import { hexToOklch, oklchToHex } from './oklch';

export const INK = '#1B1714';
export const PAPER = '#F6F1E9';

export function kitColourFrom(h: number, c: number): KitColour {
  return {
    seed: oklchToHex(0.5, c, h),
    tint: oklchToHex(0.95, c * 0.11, h),
    mid: oklchToHex(0.86, c * 0.5, h),
    deep: oklchToHex(0.3, c * 0.4, h),
    // Bold paints the whole post in the brand colour with Paper ink on it: kept dark enough for text (L 0.46).
    bold: oklchToHex(0.46, c, h),
    ink: INK,
    paper: PAPER,
  };
}

/** The hue and chroma a kit colour was made from (its seed). */
export function hcOf(col: KitColour): { h: number; c: number } {
  const o = hexToOklch(col.seed);
  return { h: o.H, c: o.C };
}

/** WCAG relative luminance of "#rrggbb". */
export function luminance(hex: string): number {
  const n = parseInt(hex.slice(1, 7), 16);
  const f = (v: number) => {
    const x = v / 255;
    return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f((n >> 16) & 255) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255);
}
export const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
