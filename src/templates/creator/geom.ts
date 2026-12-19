/**
 * Layout numbers for the Creator templates, in the mockups' own units (1080 px wide: 4:5 = 1080×1350, 9:16 = 1080×1920).
 * The templates draw in these units and scale by W/1080, so every number here can be diffed against `_renderer/templates2.js`.
 */
import type { LookSize } from '../../creator/lookRules';

export type R = { x: number; y: number; w: number; h: number };
export type Sized = Record<LookSize, R>;

export const NEWIN_R = {
  feed: { S: { x: 240, y: 168, w: 600, h: 836 }, M: { x: 150, y: 150, w: 780, h: 850 }, L: { x: 72, y: 136, w: 936, h: 864 } },
  story: { S: { x: 210, y: 364, w: 660, h: 840 }, M: { x: 120, y: 350, w: 840, h: 862 }, L: { x: 60, y: 336, w: 960, h: 880 } },
} satisfies Record<string, Sized>;

export const RESTOCK_R = {
  story: { S: { x: 230, y: 430, w: 620, h: 760 }, M: { x: 150, y: 410, w: 780, h: 870 }, L: { x: 72, y: 390, w: 936, h: 900 } },
  feed: { S: { x: 250, y: 150, w: 580, h: 700 }, M: { x: 170, y: 136, w: 740, h: 780 }, L: { x: 96, y: 126, w: 888, h: 800 } },
} satisfies Record<string, Sized>;

/** Safe zones from the templates index (x 66–1014; feed y 56–1294; Status y 250–1670). */
export const SAFE = { feed: { x0: 66, x1: 1014, y0: 56, y1: 1294 }, status: { x0: 66, x1: 1014, y0: 250, y1: 1670 } };

/** The three detail reframes of the cover photo (zoom, focus x%, focus y%). */
export const DETAIL = [
  { z: 1.0, fx: 50, fy: 50, rot: -1.2 },
  { z: 1.35, fx: 40, fy: 55, rot: 1.0 },
  { z: 1.7, fx: 62, fy: 45, rot: -0.6 },
] as const;

export const pickSize = (size: LookSize, t: Sized): R => t[size] ?? t.M;
