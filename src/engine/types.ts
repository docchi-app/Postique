import type { GridStyle, Layout, ResolvedGrid } from './layout';
import type { PackId } from './typestyle';
import type { SampleId } from './samples.data';

/** A picture ready to draw: a photo the user picked, a sample scene, or a filtered copy. */
export type Img = {
  el: CanvasImageSource;
  w: number;
  h: number;
  /** The original file. Saving re-reads it at full quality instead of using the preview copy. */
  src?: File;
  /** An empty spot in the editor preview: drawn as a grey box with a "+", never in a saved file. */
  ph?: boolean;
  /** A sample photo (a stock picture shown until the person adds their own). Never saved, never analysed. */
  sample?: SampleMark;
  /**
   * What we know about a photo the person picked: its original size, where its faces are and how sharp it
   * is. One object shared by every copy of the picture (filtered, resized, re-read for saving), so faces
   * found a moment after the photo appears reach every copy at once.
   */
  info?: PhotoInfo;
  /** The person's choice of crop for this photo. Missing or `auto` lets the faces decide. */
  bias?: CropBias;
};

/**
 * What we know about a sample photo before it has loaded: where its subject is, and its brightness, so
 * the crop and the text colour are right from the first frame. Shared by every copy of the picture.
 */
export type SampleMark = {
  id: string;
  /** The point to keep in frame (0..1 of the picture), set by hand. */
  focus: { x: number; y: number };
  /** 16×16 brightness of the real photo (0 dark … 1 white). Null once the photo failed to load: the cartoon's own pixels count then. */
  luma: Float32Array | null;
};

/** Up and down position of the crop when a photo is taller than its spot. */
export type CropBias = 'auto' | 'top' | 'centre' | 'bottom';

/** A face box in 0..1 of the picture. */
export type Face = { x: number; y: number; w: number; h: number; score?: number };

export type PhotoInfo = {
  /** Size of the original file in pixels (the `Img` itself may be a smaller copy). */
  ow: number;
  oh: number;
  /** `pending` until the first look (browser face finder or the busiest-part guess) is over. */
  state: 'pending' | 'done';
  /**
   * The bigger face finder (MediaPipe, a download of about 2 MB): `idle` = not asked for yet, `queued` = on its way,
   * `done` = answered or failed, `none` = not needed (the browser's own finder answered).
   */
  refine: 'none' | 'idle' | 'queued' | 'done';
  /** What `focus` came from: a face finder, the busiest part of the picture, or nothing found. */
  kind: 'none' | 'face' | 'saliency';
  faces: Face[];
  /** The point to keep in frame (0..1 of the picture). */
  focus: { x: number; y: number } | null;
  /** Variance of the Laplacian on a fixed-size grey copy; higher is sharper. */
  sharp?: number;
  /** How much stronger JPEG 8×8 block edges are than the rest (1 = none). */
  blocky?: number;
  /** Crop easing, kept by the preview. */
  ease?: { cfg: unknown; from: unknown; t0: number };
};

export type Field = {
  key: string;
  label: string;
  labelHi: string;
  value: string;
  /** Long text gets a textarea. */
  multiline?: boolean;
  /** A heading [English, Hindi] the editor shows above this field and the ones after it, up to the next field that has one. Use it on templates with many fields. */
  group?: [string, string];
  /** Shown greyed in the editor while the field is empty. Use it for a field that starts blank (a handle): the saved file shows nothing, never the hint. */
  placeholder?: string;
};

export type Category = 'trending' | 'carousel' | 'grids' | 'flashy' | 'friends' | 'travel' | 'birthday' | 'shops' | 'recap';

export type SceneName = 'portrait' | 'beach' | 'city' | 'mountain' | 'cafe' | 'product' | 'friends' | 'food';

export type DrawArgs = {
  ctx: CanvasRenderingContext2D;
  /** Seconds since the start of the animation. */
  t: number;
  /** One picture per slot, filters already applied. */
  photos: Img[];
  text: Record<string, string>;
  accent: string;
  /** Templates with layouts: the chosen layout and where its cells are, already worked out. */
  grid?: ResolvedGrid;
};

/**
 * story: one 9:16 frame (video or image). carousel: several 4:5 slides side by side, saved as images.
 * puzzle: a block of 3:4 tiles that make one picture on an Instagram profile, saved as one image per tile.
 */
export type Format = 'story' | 'carousel' | 'puzzle';

export type Template = {
  id: string;
  format?: Format;
  /** Carousel only: number of slides. */
  pages?: number;
  /** Light background, so the watermark is drawn dark. */
  light?: boolean | ((accent: string, grid?: GridStyle) => boolean);
  /**
   * Carousels: is the corner of the LAST slide light, when that differs from `light` (a light carousel that ends on a dark
   * slide)? The watermark sits there on a saved slide, so this picks its colour. `light` still picks the swipe video's backdrop.
   */
  endLight?: boolean | ((accent: string, grid?: GridStyle) => boolean);
  name: string;
  nameHi: string;
  categories: Category[];
  /** Kept out of the Home list (near-duplicate of a better template). The file, the id and an opened editor still work. */
  hidden?: boolean;
  /** How many photos the template needs. */
  slots: number;
  /** Video length in seconds. */
  duration: number;
  fields: Field[];
  /** Example copy sets the Text tab can switch to (the template's own field values are the English set). Keys are field keys; a missing key keeps its default. */
  copy?: { hinglish?: Record<string, string> };
  /** First one is the default. */
  accents: string[];
  /** Sample photos (registry ids, see samples.ts) shown until the user adds their own, one per slot, in slot order. */
  samples: SampleId[];
  /** Puzzle only: number of tile columns. The rows come from the chosen layout. */
  puzzle?: { cols: number };
  /** Ways to arrange the photos. The first is the default. `slots` is the most photos any of them uses. */
  layouts?: Layout[];
  /** Which style toggles this template honours. Missing means all three. */
  gridOptions?: { spacing?: boolean; corners?: boolean; bg?: boolean };
  /** Style a new draft starts with. */
  gridDefault?: Partial<Omit<GridStyle, 'layout'>>;
  /** Where the layout's cells go, in design units. Missing means the whole frame. */
  gridArea?: { x: number; y: number; w: number; h: number };
  /** The layouts are looks, not photo counts: do not switch layout by itself when photos are added. */
  noAuto?: boolean;
  /** Type style a new draft starts with. Missing means Original. */
  typeDefault?: PackId;
  /** Draws one frame in design units: 360×640 for a story, (360 × pages)×450 for a carousel. */
  draw: (a: DrawArgs) => void;
};

export const SLIDE_W = 360;
export const STORY_H = 640;
export const SLIDE_H = 450;
/**
 * Where story text may sit: below the top band and above the bottom band of the Story and Status safe zones (13% each
 * end of 640, and Status 10% / 12%), so no app button covers it. Photos and backgrounds may run under the bands; text
 * stays between these. A little inside the bands themselves (83 and 557), for the box a line of text really takes.
 */
export const SAFE_TOP = 86;
export const SAFE_BOTTOM = 554;
/** One profile tile: 3:4, the shape Instagram shows posts in on a profile. */
export const TILE_W = 270;
export const TILE_H = 360;

export function isCarousel(t: Template) {
  return t.format === 'carousel';
}

export function isPuzzle(t: Template) {
  return t.format === 'puzzle';
}

/** The whole drawing area in design units. A puzzle is as tall as the layout's rows. */
export function designSize(t: Template, layout?: Layout) {
  if (isPuzzle(t)) {
    const l = layout ?? t.layouts?.[0];
    return { w: TILE_W * (t.puzzle?.cols ?? 3), h: TILE_H * (l?.rows ?? 3) };
  }
  return isCarousel(t) ? { w: SLIDE_W * pagesOf(t, layout), h: SLIDE_H } : { w: SLIDE_W, h: STORY_H };
}

/** How many slides a carousel has: the layout's own count when it sets one, else the template's. */
export function pagesOf(t: Template, layout?: Layout) {
  return layout?.pages ?? t.pages ?? 3;
}
