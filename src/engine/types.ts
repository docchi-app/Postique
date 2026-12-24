import type { GridStyle, Layout, ResolvedGrid } from './layout';
import type { PackId } from './typestyle';
import type { SampleId } from './samples.data';
import type { BeatClock, BeatPlanSpec } from './beat/types';
import type { CreatorDraw } from '../creator/contract';

/** A picture ready to draw: a photo the user picked, a sample scene, or a filtered copy. */
export type Img = {
  el: CanvasImageSource;
  w: number;
  h: number;
  /** The original file. Saving re-reads it at full quality instead of using the preview copy. */
  src?: File;
  /** An empty spot in the editor preview: drawn as a grey box with a "+", never in a saved file. */
  ph?: boolean;
  /** The blurred stand-in a saved file puts in an empty spot (neutral.ts). A Reel does not count it as a photo. */
  fill?: boolean;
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
  /** A softened copy: the picture it was made from, so a tap on it finds the person's photo. */
  of?: Img;
  /** The person's own drag and zoom; wins over `bias` and the automatic crop. */
  pan?: Pan;
  /** Chat screenshot: the person's own "cut the top" (0..0.45 of the height); absent = automatic. It stays with the photo. */
  cut?: number;
  /** Chat screenshot: the lines the person covered ("Hide a line"), each x, y, w, h as shares of the whole picture (engine/doc/chatlines.ts). */
  covers?: [number, number, number, number][];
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
/** Zoom 1 to 4, and the point of the photo (0..1) to hold in the middle of its frame. */
export type Pan = {
  z: number;
  u: number;
  v: number;
  /** Designs: how far the print itself had been moved to keep faces off a join when the person placed the photo (design/clear.ts). It stays there. */
  at?: Record<string, number>;
};
/** What a photo slot keeps: a named crop, or the person's own drag and zoom. */
export type CropPick = CropBias | Pan;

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
   * `done` = answered, `late` = no answer (it failed, or came too late for a save; asked again when the draft is opened again), `none` = not needed (the browser's own finder answered).
   */
  refine: 'none' | 'idle' | 'queued' | 'done' | 'late';
  /** What `focus` came from: a face finder, the busiest part of the picture, or nothing found. */
  kind: 'none' | 'face' | 'saliency';
  faces: Face[];
  /** Boxes the finder is less sure of (a turned or half-hidden face, or a patch that looks like one). Only designs read them, and only after `faces`. */
  maybe?: Face[];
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
  /** Long text gets a two-row textarea. */
  multiline?: boolean;
  /** One line by nature: keeps a one-line input, so Enter adds nothing (see also engine/enter.ts). */
  oneLine?: boolean;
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
  /** Variable-slide carousels: the body slides, in order. Missing means the template's default count. */
  seq?: SeqSlide[];
  /** Beat templates: where in the beat plan this frame is (set for every frame; see engine/beat). */
  beat?: BeatClock;
  /** A `beat.split` template inside a transition: paint only the photos (they move) or only the words (they stay still). Absent = everything. */
  part?: 'photo' | 'words';
  /** `beat.split: 'framed'`: the transition's zoom, applied to the photo inside its frame (1 = at rest). */
  punch?: number;
  /** Creator posts only (Creator R1): the live shop kit, the Look and the format this frame is drawn for. Missing for every Personal draw. */
  creator?: CreatorDraw;
};

/** One body slide of a variable carousel: a stable id (text keys are `${id}.${key}`) and the variant it was made with. Never derived from position. */
export type SeqSlide = { id: string; v: number };

/** What a slide's draw() gets: the slide's own photos and words, and where it sits in the post. */
export type SlideArgs = Omit<DrawArgs, 'photos' | 'text' | 'seq'> & {
  /** This slide's photos, in the order the slide declares them. */
  photos: Img[];
  /** This slide's words. A body slide's keys are its own (`note`, not `b1.note`). */
  text: Record<string, string>;
  /** Left edge of this slide in the strip, in design units (i × 360). Slides draw in strip coordinates, so a mark that crosses a seam still lines up. */
  x: number;
  /** Position in the post, 0-based, and the number of slides. */
  i: number;
  n: number;
  /** Body slides only: position among the bodies, 0-based. -1 for the cover and the end. */
  k: number;
  /** How many body slides there are. */
  bodies: number;
  /** The number of photos shown in the whole post (see `SeqSpec.photoCount`). */
  photoTotal: number;
  /** Variable-slide posts: the slide before this one, for a layout that depends on it. From the post, never from what has been drawn. */
  prev?: Slide;
  /** The slide after this one. */
  next?: Slide;
  /** Photos shown on the slides before this one (for numbered prints). */
  num0: number;
  /** Which paint pass this is, 0-based (see `SeqSpec.passes`). */
  pass?: number;
  /** Slides with `spots`: which of them show their photo blurred, because the post already shows it big. */
  blur?: boolean[];
  /** All words of the post, for a slide that needs a word from another slide (the cover's handle). Body keys are namespaced. */
  all: Record<string, string>;
};

export type Slide = {
  /** Head and end slides: indices into the template's shared photo slots (`SeqSpec.fixed`). */
  fixed?: number[];
  /** Body slides: how many photo slots of their own. */
  slots?: number;
  /** Drawn once in the post: a slide the person adds never takes this layout (while there is another with a photo). */
  once?: boolean;
  /** Words. A body slide's keys are local; the editor namespaces them per instance. */
  fields: Field[];
  /** Sample photos for a body slide's own slots (until the person adds a photo). Taken from the template's pool when missing. */
  samples?: SampleId[];
  /** Photos this slide prints for the post's photo count and print numbers (defaults to its photo count). */
  prints?: number;
  /** Designs only: every place that shows a photo (`photo`: which of this slide's), so a photo shows big and sharp once in the post (design/photos.ts). */
  spots?: { photo: number; small: boolean }[];
  draw: (a: SlideArgs) => void;
};

/** A variable-slide carousel: 1 cover + N bodies + 1 end. Counts are of BODY slides; the post is at most 10 slides. */
export type SeqSpec = {
  /** All slides are drawn once per pass (default 1), so a print of slide 2 can lie over the ground of slide 3. */
  passes?: number;
  /** How far (design units) a slide's own parts reach past its edges (default 48). */
  reach?: number;
  /** Empty spots are never saved as a blur: empty body slides are left out and the other empty spots repeat the person's photos (ui/seqEdit.ts `savedDraft`).
   *  Its photos run across the joins, so faces are kept clear of them (crop.ts `joinCrop`). */
  own?: boolean;
  /** "+" gives the body variants with a photo spot first; one with words only comes back after those are used up (seq.ts `nextSlide`). */
  photosFirst?: boolean;
  head: Slide[];
  /** Body variants. A new slide takes the next variant in turn (A, B, A, B…) and keeps it. */
  body: Slide[];
  tail: Slide[];
  min: number;
  max: number;
  def: number;
  /** Bodies drawn on one page (frame). Undefined = 1 = one body per slide, as before. Pages = head + ceil(bodies / perPage) + tail (see seq.ts `seqPages`). */
  perPage?: number;
  /** A last page that needs something (a WhatsApp number) but also carries the person's own words: the tail for these words. `tail` is the answer without words. */
  tailFor?: (text: Record<string, string>) => SeqSpec['tail'];
  /** Do the last page's boxes belong on screen for these words? */
  tailBox?: (text: Record<string, string>) => boolean;
  /** Keep-with-next: is body `id` a section heading in these words (a price list's name with no price)? A heading is never the last of a page: it moves to the next one, so the page COUNT can follow the words (pass `text` to `seqPages`/`slidesOf`). */
  heading?: (text: Record<string, string>, id: string) => boolean;
  /** Pages by measure: do bodies `ids` fit on ONE page in these words? With `text`, this replaces the `perPage` count (a price list's rows by height; headings weigh less). */
  fits?: (text: Record<string, string>, ids: string[]) => boolean;
  /** Height of one slide in design units (default SLIDE_H = 450, 4:5). A 9:16 Creator post sets 640 (STORY_H). Widths stay SLIDE_W. */
  slideH?: number;
  /** Post-wide words that belong to no slide (Creator: the Restock stamp word). Listed first by `seqFields`; keys are plain. */
  shared?: Field[];
  /** Photo slots shared by the head and end slides (a creator's avatar). */
  fixed: number;
  /** Sample photos for those, then the pool body slides take theirs from, in order. */
  fixedSamples: SampleId[];
  samplePool: SampleId[];
  /** Name of one body slide, for the buttons and the Text tab: ["tip", "टिप"]. Plural for counts. */
  unit: { en: [string, string]; hi: [string, string] };
  /** Home badge, from the data: "3–10 slides". */
  badge: { en: string; hi: string };
  /** Fields whose default words carry a count, as templates with `{n}` (body slides) and `{photos}` (prints). Per word set. */
  counted?: Record<string, { en: string; hinglish: string; hindi: string }>;
  /** Words for a new body slide, one entry per slide number (en, Hinglish, hi). Keys are the body's local field keys. At least `max` entries. */
  bank: { en: Record<string, string>[]; hinglish: Record<string, string>[]; hindi: Record<string, string>[] };
  /** Strip-wide painting before the slides (a ground that runs across the seams), over `w` × `h` design units. */
  before?: (ctx: CanvasRenderingContext2D, w: number, h: number, accent: string, photo?: Img) => void;
  /** The post may have one more photo, which `before` paints behind all slides: this is its sample. It is optional and not counted: it comes after every slide's photos (`groundAt`), and a pick of several leaves it alone. */
  ground?: SampleId;
  /** Strip-wide painting after every slide (grain), over `w` × `h` design units. */
  after?: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  /** Example copy for the cover and end slides (the body slides' words come from `bank`). The English set is the fields' own values. */
  copy: { hinglish: Record<string, string>; hindi: Record<string, string> };
};

/**
 * story: one 9:16 frame (video or image). carousel: several 4:5 slides side by side, saved as images.
 * puzzle: a block of 3:4 tiles that make one picture on an Instagram profile, saved as one image per tile.
 */
export type Format = 'story' | 'carousel' | 'puzzle';

export type Template = {
  id: string;
  /** A design made as data (src/engine/design): what choosing one for a person's photos goes by. */
  design?: { about?: string; paper: string; /** Middle slides that only make sense with others, by number (0 the first): see DesignSlide. */ needs?: Record<number, number[]>; /** Present when every word has a `plain` text: this template with those as its words. */ plain?: () => Template; /** This is that template. */ isPlain?: true };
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
  /**
   * Video length in seconds. A beat template (`beat`) is timed by its plan instead; its `duration` is the Short plan's length with no music,
   * for any reader that does not know about plans.
   */
  duration: number;
  /** A reel timed in beats: cuts, accents and the end card come from the plan (see engine/beat), and Short/Long and transitions apply. */
  beat?: BeatPlanSpec;
  fields: Field[];
  /** Example copy sets the Text tab can switch to (the template's own field values are the English set). Keys are field keys; a missing key keeps its default. */
  copy?: { hinglish?: Record<string, string> };
  /** First one is the default. */
  accents: string[];
  /** Sample photos (registry ids, see samples.ts) shown until the user adds their own, one per slot, in slot order. */
  samples: SampleId[];
  /** Puzzle only: number of tile columns. The rows come from the chosen layout. */
  puzzle?: { cols: number };
  /**
   * Carousel only: the slides can be added and removed (cover + N bodies + end). Made by `defineSeq` (seq.ts), which also fills
   * `pages`, `slots`, `samples` and `fields` with the values for the default count, so Home, thumbnails and the QA tools work unchanged.
   */
  seq?: SeqSpec;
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
  /** Waits for files only this template needs (a Hindi face), before a picture or video is saved. */
  ready?: (text: Record<string, string>) => Promise<unknown>;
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
export function designSize(t: Template, layout?: Layout, n?: number) {
  if (isPuzzle(t)) {
    const l = layout ?? t.layouts?.[0];
    return { w: TILE_W * (t.puzzle?.cols ?? 3), h: TILE_H * (l?.rows ?? 3) };
  }
  return isCarousel(t) ? { w: SLIDE_W * pagesOf(t, layout, n), h: t.seq?.slideH ?? SLIDE_H } : { w: SLIDE_W, h: STORY_H };
}

/**
 * How many slides a carousel has: the layout's own count when it sets one, else the template's. `n` is the number of slides
 * the person's draft has (variable-slide carousels only; the template's own count is the default one).
 */
export function pagesOf(t: Template, layout?: Layout, n?: number) {
  return n ?? layout?.pages ?? t.pages ?? 3;
}
