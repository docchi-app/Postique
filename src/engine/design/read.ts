/* What the engine can tell about a person's photo without a new model or the network. Nothing in the live app calls this yet. */
import { refineFaces } from '../focus';
import { lumaGrid } from '../luma';
import { SHARP_LOW } from '../quality';
import { resize } from '../resize';
import type { Face, Img } from '../types';

export type Reading = {
  /** Width ÷ height of the original. */
  shape: number;
  /** Null: the finder gave no answer. */
  faces: Face[] | null;
  light: 'dark' | 'washed' | 'fine';
  /** Mean colour, and how colourful it is (0 grey … 1). */
  colour: [r: number, g: number, b: number];
  vivid: number;
  /** Variance from quality.ts; -1 when not measured. */
  sharp: number;
  soft: boolean;
  /** 8 × 8 brightness, 0…1. */
  grid: number[];
  /** Milliseconds, from the file's EXIF; null when it has none. */
  taken: number | null;
};

/** 16 × 16 → 8 × 8. */
export const halve = (g: ArrayLike<number>) => Array.from({ length: 64 }, (_, i) => {
  const at = (i >> 3) * 32 + (i & 7) * 2;
  return (g[at] + g[at + 1] + g[at + 16] + g[at + 17]) / 4;
});
/**
 * A photo is 'dark' when hardly anything in it is seen: even its brightest 2 in 100 pixels are under a quarter of white. A night, a concert or a
 * silhouette has lights or a sky far above that, so how dark it is on the whole says nothing (measured: features/first-time-2-photos.md).
 */
export const DARK_PEAK = 64;
/** The brightness, 0…255, that 98 in 100 pixels of an RGBA picture are under. */
export function peakOf(px: ArrayLike<number>): number {
  const l = Float64Array.from({ length: px.length / 4 }, (_, i) => 0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2]).sort();
  return l[Math.floor(0.98 * (l.length - 1))];
}
export function lightOf(grid: number[], peak: number): Reading['light'] {
  const mean = grid.reduce((a, b) => a + b, 0) / grid.length;
  if (peak < DARK_PEAK) return 'dark';
  return mean > 0.6 && Math.min(...grid) > 0.3 ? 'washed' : 'fine';
}
/** The same moment twice: same shape, and nearly the same light all over once overall brightness is taken out. */
export function alike(a: Reading, b: Reading) {
  if (Math.abs(a.shape / b.shape - 1) > 0.05) return false;
  const flat = (g: number[]) => {
    const m = g.reduce((s, v) => s + v, 0) / 64;
    const d = Math.sqrt(g.reduce((s, v) => s + (v - m) ** 2, 0)) || 1;
    return g.map((v) => (v - m) / d);
  };
  const [p, q] = [flat(a.grid), flat(b.grid)];
  return p.reduce((s, v, i) => s + v * q[i], 0) > 0.93;
}

/** DateTimeOriginal of a JPEG, read as UTC so every phone gets the same number. */
export function takenAt(buf: ArrayBuffer): number | null {
  try {
    const d = new DataView(buf);
    if (d.getUint16(0) !== 0xffd8) return null;
    for (let p = 2; p + 10 < d.byteLength && d.getUint8(p) === 0xff; p += 2 + d.getUint16(p + 2)) {
      if (d.getUint8(p + 1) !== 0xe1 || d.getUint32(p + 4) !== 0x45786966) continue;
      const t = p + 10;
      const le = d.getUint16(t) === 0x4949;
      const find = (dir: number, tag: number) => {
        for (let i = 0, n = d.getUint16(dir, le); i < n; i++) if (d.getUint16(dir + 2 + i * 12, le) === tag) return t + d.getUint32(dir + 10 + i * 12, le);
        return 0;
      };
      const exif = find(t + d.getUint32(t + 4, le), 0x8769);
      const at = exif && find(exif, 0x9003);
      if (!at) return null;
      const m = /^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/.exec(String.fromCharCode(...new Uint8Array(buf, at, 19)));
      return m && +m[1] > 1970 ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]) : null;
    }
  } catch {
    // Cut short or broken: no date.
  }
  return null;
}

/** Reads one photo opened with `loadFile`. Waits at most `ms` for the face finder and the sharpness. */
export async function readPhoto(img: Img, ms = 3000): Promise<Reading> {
  const info = img.info;
  const until = performance.now() + ms;
  const wait = async (busy: () => boolean) => {
    while (busy() && performance.now() < until) await new Promise((r) => setTimeout(r, 20));
  };
  if (info) {
    await wait(() => info.state === 'pending');
    refineFaces(info, img, true);
    await wait(() => info.refine === 'queued' || info.sharp === undefined);
  }
  const answered = !!info && info.state === 'done' && (info.refine === 'done' || info.refine === 'none');
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(resize(img.el, img.w, img.h, 64).el, 0, 0, 32, 32);
  const px = g.getImageData(0, 0, 32, 32).data;
  const sum = [0, 0, 0];
  let vivid = 0;
  for (let i = 0; i < px.length; i += 4) {
    for (let k = 0; k < 3; k++) sum[k] += px[i + k] / 1024;
    vivid += (Math.max(px[i], px[i + 1], px[i + 2]) - Math.min(px[i], px[i + 1], px[i + 2])) / 255 / 1024;
  }
  const grid = halve(lumaGrid(img));
  const sharp = info?.sharp ?? -1;
  return {
    shape: info ? info.ow / info.oh : img.w / img.h,
    faces: answered ? info.faces : null,
    light: lightOf(grid, peakOf(px)),
    colour: sum.map(Math.round) as Reading['colour'],
    vivid,
    sharp,
    soft: sharp >= 0 && sharp < SHARP_LOW,
    grid,
    taken: img.src ? takenAt(await img.src.slice(0, 131072).arrayBuffer()) : null,
  };
}
