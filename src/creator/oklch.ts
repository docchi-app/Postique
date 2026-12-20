/*
 * OKLCH → hex in plain maths (no CSS `oklch()` / `color-mix()`: a canvas fill must work in every WebView), and the theme of a post.
 * B0: working. C refines `themeOf` against the mockups' own theme() (_renderer/tpl.js) when the diff sheets run.
 */
import type { Kit, Look, Theme } from './contract';

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const toGamma = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
const fromGamma = (v: number) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));

export type Oklch = { L: number; C: number; H: number };

/** Linear sRGB of an OKLCH colour (may fall outside 0..1: out of gamut). */
function linear(L: number, C: number, H: number): [number, number, number] {
  const h = (H * Math.PI) / 180;
  const a = C * Math.cos(h);
  const b = C * Math.sin(h);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}

const inGamut = (rgb: number[]) => rgb.every((v) => v >= -0.0005 && v <= 1.0005);

/** OKLCH (L 0..1, C ~0..0.4, H degrees) → "#rrggbb". An out-of-gamut colour keeps its L and H and loses chroma until it fits (CSS Color 4's way). */
export function oklchToHex(L: number, C: number, H: number): string {
  let rgb = linear(L, C, H);
  if (!inGamut(rgb)) {
    let lo = 0;
    let hi = C;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (inGamut(linear(L, mid, H))) lo = mid;
      else hi = mid;
    }
    rgb = linear(L, lo, H);
  }
  return '#' + rgb.map((v) => Math.round(clamp01(toGamma(clamp01(v))) * 255).toString(16).padStart(2, '0')).join('');
}

/** "#rrggbb" → OKLCH. */
export function hexToOklch(hex: string): Oklch {
  const n = parseInt(hex.slice(1, 7), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => fromGamma(v / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const C = Math.hypot(a, bb);
  return { L, C, H: C < 1e-4 ? 0 : ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360 };
}

/** What `color-mix(in oklch, a p%, b)` gives: L and C mixed linearly, hue on the short way round (an achromatic side keeps the other's hue). */
export function mixOklch(a: string, b: string, p: number): string {
  const x = hexToOklch(a);
  const y = hexToOklch(b);
  const q = 1 - p;
  let H = x.H;
  if (x.C < 1e-3) H = y.H;
  else if (y.C >= 1e-3) {
    let d = y.H - x.H;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    H = (x.H + d * q + 360) % 360;
  }
  return oklchToHex(x.L * p + y.L * q, x.C * p + y.C * q, H);
}

/** The lightness / chroma of a hex shifted: `shift(hex, -0.05, 0.01)`. */
export function shift(hex: string, dL: number, dC = 0): string {
  const o = hexToOklch(hex);
  return oklchToHex(Math.min(1, Math.max(0, o.L + dL)), Math.max(0, o.C + dC), o.H);
}

export const PAPER = '#F6F1E9';
export const INK = '#1B1714';

/**
 * The colours a Creator post paints with, from the kit and the Look (the mockups' `theme(k, look)` in _renderer/tpl.js):
 * - Elegant: ground = the swatch (tint / mid / deep), ink Ink, accent the brand colour; a deep ground flips ink to Paper and lightens the accent.
 * - Bold: the brand colour as ground, Paper ink, accent Paper, mat 22 % darker.
 */
export function themeOf(kit: Kit, look: Look): Theme {
  const t = baseTheme(kit, look);
  if (!look.paper && !look.ink) return t;
  return { ...t, ...(look.paper ? { paper: look.paper } : {}), ...(look.ink && !t.dark ? { ink: look.ink } : {}) };
}
function baseTheme(kit: Kit, look: Look): Theme {
  const c = kit.colour;
  const o = hexToOklch(c.seed);
  const paper = c.paper || PAPER;
  const stackLight = { color: oklchToHex(0.8, Math.min(0.09, Math.max(0.065, o.C * 0.62)), o.H), alpha: 0.75 };
  const onDark = { paper: 'rgba(246,241,233,.96)', stackBack: { color: PAPER, alpha: 0.18 * 0.75 } };
  if (look.style === 'bold') return { bg: c.bold, ground: c.bold, mat: mixOklch(c.bold, '#000000', 0.78), ink: paper, acc: paper, dark: true, ...onDark };
  if (look.swatch === 'deep') {
    return { bg: c.deep, ground: c.deep, mat: shift(c.deep, 0.065, 0.005), ink: paper, acc: oklchToHex(0.8, Math.min(o.C, 0.11) * 0.7, o.H), dark: true, ...onDark };
  }
  const ground = look.swatch === 'mid' ? c.mid : c.tint;
  // The mat is a step darker than the ground (the mockup's mat is L −0.053, chroma +0.01 against its ground; mid mixes 14 % of the brand colour in).
  const mat = look.swatch === 'mid' ? mixOklch(ground, c.seed, 0.86) : shift(ground, -0.053, 0.01);
  return { bg: ground, ground, mat, ink: c.ink || INK, acc: c.seed, dark: false, paper: PAPER, stackBack: stackLight };
}
