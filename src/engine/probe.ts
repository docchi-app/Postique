import type { Img } from './types';

/*
 * A dry run of a template, to learn how big each photo is drawn. While `probe.on`, `cover()` writes
 * down the biggest size (in saved-file pixels, per pixel of the original photo) it would draw each
 * photo at, and draws nothing. Used for the soft-photo hint: it never touches what is on screen.
 */
export const probe = {
  on: false,
  /** Device pixels per design unit of the canvas the dry run draws on. */
  base: 1,
  /** Pixels of the saved file per design unit. */
  unit: 6,
  list: [] as Img[],
  /** For each photo: the most saved-file pixels (across) the picture is drawn at, per original pixel. */
  scale: [] as number[],
  /** For each photo: the most of its height (0..1) any spot cuts away, zoom included. */
  vcrop: [] as number[],
};

/** Called by `cover()` in a dry run. `dw` is the drawn width of the whole picture in the current units. */
export function noteSize(img: Img, m: DOMMatrix, dw: number, dh: number, h: number) {
  const i = probe.list.indexOf(img);
  if (i < 0) return;
  const k = Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d)) / probe.base;
  const s = (dw * k * probe.unit) / (img.info?.ow ?? img.w);
  if (s > probe.scale[i]) probe.scale[i] = s;
  const v = dh > 0 ? 1 - h / dh : 0;
  if (v > probe.vcrop[i]) probe.vcrop[i] = v;
}
