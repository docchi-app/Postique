/*
 * Colour from the shop's photos (Creator R1, AC-A3). Pure maths, no DOM, no imports: qa/creator-colour.test.mjs runs it in Node.
 *
 * Median-cut on the pixels of the 64 px thumbs of the (up to 3) kit photos -> 8 clusters -> each cluster's mean in OKLCH.
 * The kit keeps only the hue and the chroma; the lightness of each swatch is fixed by the theme (tint 0.95 / mid 0.86 / deep 0.30, see themeOf).
 * Skin, beige and plain brown are what food, hands and wood photos are made of: such a cluster (hue 20-100, chroma < 0.09) never sets the
 * brand colour. Any other cluster with chroma > 0.06 wins by (chroma x sqrt(share)); with none, the kind's own palette (Food = the rose of
 * the approved aha screen, which a chocolate-cake shop would otherwise turn brown). Spec AC-A3 says "rejected only if another cluster has
 * C > 0.06": the stricter reading (also when none has) is deliberate, flagged in the report.
 * Deterministic: same pixels in, same colour out (stable sorts, no randomness, no time).
 */

export type ShopKind = 'food' | 'clothes' | 'beauty' | 'jewellery' | 'creator' | 'other';
export type Hc = { h: number; c: number };
export type Picked = Hc & { source: 'photos' | 'kind' };

/** Per-kind fallback when the photos give no usable colour (hue in degrees, OKLCH chroma). Food = the rose of the approved K1 kit, Beauty = K3's henna green. */
export const KIND_COLOUR: Record<ShopKind, Hc> = {
  food: { h: 8, c: 0.15 },
  clothes: { h: 268, c: 0.14 },
  beauty: { h: 122, c: 0.095 },
  jewellery: { h: 82, c: 0.11 },
  creator: { h: 300, c: 0.13 },
  other: { h: 200, c: 0.09 },
};

/** The chroma a picked colour may have: below this a brand colour looks grey, above it gamut-clips on the deep swatch. */
export const C_MIN = 0.07;
export const C_MAX = 0.16;

const lin = (v: number) => {
  const x = v / 255;
  return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
};

/** sRGB 0..255 -> OKLCH (L 0..1, C, h in degrees 0..360). */
export function rgbToOklch(r: number, g: number, b: number): { L: number; c: number; h: number } {
  const R = lin(r);
  const G = lin(g);
  const B = lin(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const c = Math.hypot(a, bb);
  let h = (Math.atan2(bb, a) * 180) / Math.PI;
  if (h < 0) h += 360;
  return { L, c, h };
}

type Cluster = { r: number; g: number; b: number; n: number };

/** Median-cut of RGBA pixels (alpha < 128 skipped) into at most `k` clusters, returned as mean colour + pixel count. */
export function medianCut(images: ArrayLike<number>[], k = 8): Cluster[] {
  const px: number[] = [];
  for (const d of images) for (let i = 0; i + 3 < d.length; i += 4) if (d[i + 3] >= 128) px.push((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
  if (!px.length) return [];
  let boxes: number[][] = [px];
  while (boxes.length < k) {
    // Split the box with the most pixels that still has some colour range.
    let bi = -1;
    let best = 1;
    for (let i = 0; i < boxes.length; i++) if (boxes[i].length > best) ((best = boxes[i].length), (bi = i));
    if (bi < 0) break;
    const box = boxes[bi];
    let rmin = 255, rmax = 0, gmin = 255, gmax = 0, bmin = 255, bmax = 0;
    for (const p of box) {
      const r = p >> 16, g = (p >> 8) & 255, b = p & 255;
      if (r < rmin) rmin = r;
      if (r > rmax) rmax = r;
      if (g < gmin) gmin = g;
      if (g > gmax) gmax = g;
      if (b < bmin) bmin = b;
      if (b > bmax) bmax = b;
    }
    const rr = rmax - rmin, gr = gmax - gmin, br = bmax - bmin;
    if (Math.max(rr, gr, br) === 0) {
      // One flat colour: nothing to split; take it out of the running.
      best = 0;
      boxes = [...boxes.slice(0, bi), ...boxes.slice(bi + 1), box];
      if (boxes.every((x) => new Set(x).size <= 1)) break;
      continue;
    }
    const shift = rr >= gr && rr >= br ? 16 : gr >= br ? 8 : 0;
    box.sort((a, b) => ((a >> shift) & 255) - ((b >> shift) & 255) || a - b);
    const mid = box.length >> 1;
    boxes.splice(bi, 1, box.slice(0, mid), box.slice(mid));
  }
  return boxes
    .filter((b) => b.length)
    .map((b) => {
      let r = 0, g = 0, bl = 0;
      for (const p of b) ((r += p >> 16), (g += (p >> 8) & 255), (bl += p & 255));
      return { r: r / b.length, g: g / b.length, b: bl / b.length, n: b.length };
    });
}

/** Hues of skin, beige, wood and brown food, at the chroma those things have. */
const isSkinZone = (h: number, c: number) => h >= 20 && h <= 100 && c < 0.09;

/** The kit colour for these thumbs (RGBA arrays, 64 px) and this kind. */
export function pickColour(images: ArrayLike<number>[], kind: ShopKind): Picked {
  const fallback: Picked = { ...KIND_COLOUR[kind], source: 'kind' };
  const clusters = medianCut(images);
  const total = clusters.reduce((n, c) => n + c.n, 0);
  if (!total) return fallback;
  const cand = clusters
    .map((k) => ({ ...rgbToOklch(k.r, k.g, k.b), share: k.n / total }))
    // Near-white, near-black and grey say nothing about a brand.
    .filter((k) => k.L >= 0.2 && k.L <= 0.95 && k.c >= 0.03);
  const score = (k: { c: number; share: number }) => Math.sqrt(k.share) * k.c;
  const byScore = (a: { c: number; share: number; h: number }, b: { c: number; share: number; h: number }) => score(b) - score(a) || a.h - b.h;
  const strong = cand.filter((k) => !isSkinZone(k.h, k.c) && k.c > 0.06).sort(byScore);
  const win = strong[0];
  if (!win) return fallback;
  return { h: Math.round(win.h * 10) / 10, c: Math.round(Math.min(C_MAX, Math.max(C_MIN, win.c)) * 1000) / 1000, source: 'photos' };
}
