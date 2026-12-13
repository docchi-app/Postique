/** A picture ready to draw: a photo the user picked, a sample scene, or a filtered copy. */
export type Img = { el: CanvasImageSource; w: number; h: number };

export type Field = {
  key: string;
  label: string;
  labelHi: string;
  value: string;
  /** Long text gets a textarea. */
  multiline?: boolean;
};

export type Category = 'trending' | 'friends' | 'travel' | 'birthday' | 'shops' | 'recap';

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

export type Template = {
  id: string;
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
  /** Draws one frame in design units: 360 wide, 640 tall. */
  draw: (a: DrawArgs) => void;
};

export const DESIGN_W = 360;
export const DESIGN_H = 640;
