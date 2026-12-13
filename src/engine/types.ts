/** A picture ready to draw: a photo the user picked, a sample scene, or a filtered copy. */
export type Img = {
  el: CanvasImageSource;
  w: number;
  h: number;
  /** The original file. Saving re-reads it at full quality instead of using the preview copy. */
  src?: File;
  /** A sample picture. Saving redraws it at a higher resolution. */
  scene?: SceneName;
};

export type Field = {
  key: string;
  label: string;
  labelHi: string;
  value: string;
  /** Long text gets a textarea. */
  multiline?: boolean;
};

export type Category = 'trending' | 'carousel' | 'flashy' | 'friends' | 'travel' | 'birthday' | 'shops' | 'recap';

export type SceneName = 'portrait' | 'beach' | 'city' | 'mountain' | 'cafe' | 'product' | 'friends' | 'food';

export type DrawArgs = {
  ctx: CanvasRenderingContext2D;
  /** Seconds since the start of the animation. */
  t: number;
  /** One picture per slot, filters already applied. */
  photos: Img[];
  text: Record<string, string>;
  accent: string;
};

/** story: one 9:16 frame (video or image). carousel: several 4:5 slides side by side, saved as images. */
export type Format = 'story' | 'carousel';

export type Template = {
  id: string;
  format?: Format;
  /** Carousel only: number of slides. */
  pages?: number;
  /** Light background, so the watermark is drawn dark. */
  light?: boolean | ((accent: string) => boolean);
  name: string;
  nameHi: string;
  categories: Category[];
  /** How many photos the template needs. */
  slots: number;
  /** Video length in seconds. */
  duration: number;
  fields: Field[];
  /** First one is the default. */
  accents: string[];
  /** Sample pictures used until the user adds their own. */
  samples: SceneName[];
  /** Draws one frame in design units: 360×640 for a story, (360 × pages)×450 for a carousel. */
  draw: (a: DrawArgs) => void;
};

export const SLIDE_W = 360;
export const STORY_H = 640;
export const SLIDE_H = 450;

export function isCarousel(t: Template) {
  return t.format === 'carousel';
}

/** The whole drawing area in design units. */
export function designSize(t: Template) {
  return isCarousel(t) ? { w: SLIDE_W * (t.pages ?? 3), h: SLIDE_H } : { w: SLIDE_W, h: STORY_H };
}
