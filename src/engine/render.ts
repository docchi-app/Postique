import { watermark } from './draw';
import { keepCovers, resetCovers } from './luma';
import { ladder } from './resize';
import { setPlaceholderDpr } from './placeholder';
import { drawStrip, type StripChrome } from './strip';
import { clearMarks, drawMarks } from './marks';
import { enterStyle, restoreStyle, type TypeSel } from './typestyle';
import { layoutOf, resolveGrid, type GridStyle, type ResolvedGrid } from './layout';
import { designSize, isCarousel, isPuzzle, pagesOf, SLIDE_H, SLIDE_W, TILE_H, TILE_W, type Img, type SeqSlide, type Template } from './types';
import { arrived } from './crop';
import { defaultSeq, seqPages, slideOfKey } from './seq';
import { planFor, evenPlan } from './beat/plan';
import { beatClock } from './beat/clock';
import { activeAt, compose, drift, driftOf, frozen, holding, keepAsFrozen, ONE_SIDED, readyFor, release, scratch, stats, washAlpha, zoomScale } from './beat/transitions';
import { strengthOf } from './trans/auto';
import { markLog, type CreatorDraw } from '../creator/contract';
import { breaks, cleanText, solve, withWrapped, type Block, type Frame, type Plan } from './lines';
import { beginTextLog, endTextLog, textLog, type LoggedBox } from './textlog';
import { probe } from './probe';
import { forSlide, homePieces, slidesOfKey, withWraps, type Edit } from './placed';
import { drawing, peek, withMoves } from './moved';
import { shadesOf } from './shade';
import { shrinkLog } from '../templates/wave0/kit';
import { currentStyle } from './typestyle';
import { FPS, type BeatClock, type BeatSource, type BeatTiming, type ReelLen, type TransitionId } from './beat/types';

export type RenderInput = {
  template: Template;
  photos: Img[];
  text: Record<string, string>;
  accent: string;
  watermark: boolean;
  /** Templates with layouts: the chosen layout and style. */
  grid?: GridStyle;
  /** Puzzles: faint lines between tiles. For the preview only, never saved. */
  guides?: boolean;
  /** Type style, text effect, text colour and text animation. Missing means the template's own. */
  type?: TypeSel;
  /** Carousel strip view: seam lines, slide numbers and dimming. For the preview only, never saved. */
  strip?: StripChrome;
  /** Photo slots to mark with an amber "may look soft" dot. For the preview only, never saved. */
  marks?: number[];
  /** Variable-slide carousels: the body slides of this draft. Missing means the template's default count. */
  seq?: SeqSlide[];
  /**
   * Beat templates: the length, the transition and (later) the song's timing. Missing means the Short plan with no music and no
   * transitions (a Home card).
   */
  reel?: { len: ReelLen; tr: TransitionId; music?: BeatSource; /** Motion strength (default: the song's tag, else Lively). */ motion?: 'calm' | 'lively' | 'bold' };
  /** Creator posts: the kit, Look and format (B0 seam 6: a Creator post never carries the Postique watermark, whatever `watermark` says). */
  creator?: CreatorDraw;
  /** Where the person dragged the words. Missing means every word is at the template's own place. */
  edit?: Edit;
  /** Set by the engine only (placed.ts `withWraps`): `text` carries our line breaks for the fields `keys`; `text` here is as typed. */
  wrapped?: { keys: string[]; text: Record<string, string> };
};

/** Part of the design to show, in design units. Used to show one carousel slide or puzzle tile. */
export type View = { x: number; w: number; y?: number; h?: number };
/** One slide of a carousel. */
export const slideView = (t: Template, i: number): View => ({ x: i * SLIDE_W, w: SLIDE_W, y: 0, h: t.seq?.slideH ?? SLIDE_H });

function isLight(t: Template, accent: string, grid?: GridStyle) {
  return typeof t.light === 'function' ? t.light(accent, grid) : !!t.light;
}

/** Is the corner where the watermark sits light? That is the last slide's, which a carousel may set apart (`endLight`). */
function isLightAtMark(t: Template, accent: string, grid?: GridStyle) {
  const e = t.endLight;
  return e === undefined ? isLight(t, accent, grid) : typeof e === 'function' ? e(accent, grid) : e;
}

/** Is the design light overall, so marks on top of it are drawn dark? */
export const isLightInput = (input: RenderInput) => isLight(input.template, input.accent, input.grid);

/** The layout an input asks for, if its template has layouts. */
export function inputLayout(input: RenderInput) {
  return layoutOf(input.template, input.grid?.layout);
}

/**
 * Draws one frame of a template onto a canvas. With a view, only that part is shown.
 * `glide` replaces the cells while a layout change is in progress. `video` marks a frame of a video (so a beat template's still moment is not substituted at 3.2 s).
 */
export function renderFrame(canvas: HTMLCanvasElement, input: RenderInput, t: number, view?: View, glide?: ResolvedGrid, video = false) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  // Typed line breaks are tidied for drawing only; `typed` says some field has one (none: nothing below differs).
  if (input.edit && !input.wrapped && !breaks.collect) input = withWraps(input, view);
  const text = cleanText(input.text, input.wrapped?.keys);
  const typed = Object.values(text).some((v) => typeof v === 'string' && v.includes('\n'));
  if (text !== input.text) input = { ...input, text };
  // where the extra lines go, decided once for these words by dry runs of the whole frame
  const plan = typed && !breaks.collect ? (givenPlan ?? planOf(input)) : null;
  // the words the person dragged (none: nothing below differs)
  const pieces = input.edit && !breaks.collect ? homePieces(input, view) : null;
  // which of them need a shadow to stay readable (a dry run draws none)
  const shades = pieces && !peek.take && !textLog.on && !probe.on && !ladder.rec ? shadesOf(input, pieces) : null;
  const layout = inputLayout(input);
  const { w, h } = designSize(input.template, layout, inputSeqPages(input));
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (view) {
    const sx = canvas.width / view.w;
    const sy = canvas.height / (view.h ?? h);
    ctx.setTransform(sx, 0, 0, sy, -view.x * sx, -(view.y ?? 0) * sy);
  } else {
    ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
  }
  ctx.imageSmoothingQuality = 'high';
  const grid = input.grid ? (glide ?? resolveGrid(input.template, input.grid)) : undefined;
  // A dry run that only learns which photo sizes are wanted (ladder.ts) must not wipe what the live frame noted for taps.
  if (!ladder.rec) resetCovers(input.photos);
  // Empty-spot "+" circles size themselves in CSS pixels, so they need the canvas's pixel ratio.
  if (canvas.clientWidth) setPlaceholderDpr(canvas.width / canvas.clientWidth);
  const spec = input.template.beat;
  const timing = spec ? inputTiming(input) : undefined;
  // "The still moment" of a beat template is one of its own cuts, not 3.2 s (which lands on a cut's first frame). A frame of a video at
  // exactly 3.2 s (frame 96) is a video frame, not the still: `video` says so.
  const still = !!timing && !!spec && !video && t === STILL_TIME;
  const tt = still && timing && spec ? stillSeconds(spec, timing) : t;
  const clock = timing ? { ...beatClock(timing, tt, input.template.slots), still } : undefined;
  // Transitions run on a whole video frame only: not on a view of a strip, a profile or a dry run, and never on a still (a saved picture, a
  // thumbnail): no wash, no glitch, whatever the music's timing puts near that moment.
  const live = !!clock && !!timing && !!spec && !!input.reel && !still && !view && !input.strip && !ladder.rec && !breaks.collect;
  const act = live ? activeAt(spec!, timing!, trOf(input), clock!.f, input.reel!.music) : null;
  const up = live ? readyFor(spec!, timing!, trOf(input), clock!.f, input.reel!.music) : null;
  const twoSided = !!act && !ONE_SIDED.has(act.type);
  if (!act && !up && holding(canvas)) release(canvas);

  /** Paints the template on `g` (its transform is set), at `sec`, with the beat clock `clk`. */
  const paint = (g: CanvasRenderingContext2D, sec: number, clk: BeatClock | undefined, pre?: () => void, part?: 'photo' | 'words', punch?: number) => {
    g.save();
    g.textBaseline = 'alphabetic';
    g.textAlign = 'left';
    g.globalAlpha = 1;
    const prevStyle = enterStyle(input.type, input.accent);
    try {
      if (input.strip) {
        // Nothing is drawn beside the strip, so a template's shadows never spill into the margin.
        g.beginPath();
        g.rect(0, 0, w, h);
        g.clip();
      }
      pre?.();
      if (markLog.on) markLog.base = g.getTransform();
      const template = () =>
        input.template.draw({ ctx: g, t: sec, photos: input.photos, text: input.text, accent: input.accent, grid, seq: input.seq, beat: clk, creator: input.creator, ...(part ? { part } : {}), ...(punch && punch !== 1 ? { punch } : {}) });
      const draw = pieces ? () => withMoves(g, pieces, template, shades, !!input.creator) : template;
      const wrapped = input.wrapped ? input.wrapped.keys.map((k) => input.text[k]) : null;
      withWrapped(wrapped, () => (typed ? withBreaks(g, plan, frameOf(input, w, h), draw) : draw()));
    } finally {
      restoreStyle(prevStyle);
      g.restore();
    }
  };

  /** Words stay still through a cut: only the photos are mixed, then the words of this moment go on top. */
  const split = act || up ? spec?.split : undefined;
  const cw = canvas.width;
  const ch = canvas.height;
  // The schedule hash is in the key: a new song, strength or transition changes the schedule, and a frozen frame of the old one must not be reused.
  const hash = act?.hash ?? up?.act.hash ?? '';
  const frozenKey = (cut: number, side: 'in' | 'out') => `${inputId(input)}:${hash}:${cut}:${side}:${cw}x${ch}`;
  /** The frozen side of a cut: the incoming frame at the cut ('in') or the outgoing one just before it ('out'), painted once. */
  const freeze = (cut: number, at: number, side: 'in' | 'out') =>
    frozen(canvas, frozenKey(cut, side), cw, ch, (cv) => {
      const g = cv.getContext('2d')!;
      g.setTransform(cw / w, 0, 0, ch / h, 0, 0);
      const sec = (side === 'in' ? at : at - 1) / FPS;
      // The frozen side is not what is on screen: it must not leave its photo's place in the tap records (a tap picks the visible photo).
      keepCovers(() => paint(g, sec, beatClock(timing!, sec, input.template.slots), undefined, split && 'photo'));
    });

  if (twoSided && act && timing && clock && spec) {
    // The live frame goes on a scratch canvas; the other side is frozen (painted once per cut) and the two are mixed onto the output.
    const before = act.dt < 0;
    const fz = freeze(act.cut, act.at, before ? 'in' : 'out');
    const sc = scratch(canvas, cw, ch);
    const sg = sc.getContext('2d')!;
    sg.setTransform(cw / w, 0, 0, ch / h, 0, 0);
    stats.draws++;
    paint(sg, tt, clock, undefined, split && 'photo');
    compose(ctx, cw, ch, act, before ? sc : fz, before ? fz : sc, act.cut * 7919 + hashOf(input.template.id));
    // Restore the design-unit transform for the watermark below.
    ctx.setTransform(cw / w, 0, 0, ch / h, 0, 0);
    // The last frame before the cut becomes the frozen outgoing side of the frames after it: no second render.
    if (before && act.dt >= -1) keepAsFrozen(canvas, frozenKey(act.cut, 'out'), cw, ch, sc);
  } else {
    const zoom = act && act.type === 'zoom' ? zoomScale(act) : 1;
    stats.draws++;
    const framed = split === 'framed';
    const punch = framed && act ? zoom * (act.change && act.change.drift > 1 ? driftOf(act) : 1) : 1;
    paint(ctx, tt, clock, zoom === 1 || framed ? undefined : () => (ctx.translate(w / 2, h / 2), ctx.scale(zoom, zoom), ctx.translate(-w / 2, -h / 2)), act && split ? 'photo' : undefined, punch);
    if (act && ONE_SIDED.has(act.type)) {
      const a = washAlpha(act);
      if (a > 0.001) {
        ctx.fillStyle = `rgba(255,255,255,${a})`;
        ctx.fillRect(0, 0, w, h);
      }
    }
  }
  // Auto's drift: a slow 1.00 to 1.03 scale of the finished window frame, so Auto never equals a named transition frame for frame.
  if (act && act.change && act.change.drift > 1 && split !== 'framed') drift(canvas, ctx, cw, ch, driftOf(act));
  if (act && split) paint(ctx, tt, clock, undefined, 'words');
  // The next frame opens a mix window: get its frozen side ready now (a frame before the window, so the window's frames cost only the mix).
  if (up) {
    if (up.kind === 'in') freeze(up.act.cut, up.act.at, 'in');
    // The window opens on the cut: the frame just drawn is its outgoing side. A copy, not a render.
    else if (split) freeze(up.act.cut, up.act.at, 'out');
    else if (!act) keepAsFrozen(canvas, frozenKey(up.act.cut, 'out'), cw, ch, canvas);
  }
  if (input.guides && isPuzzle(input.template)) tileGuides(ctx, input.template, w, h);
  if (input.watermark && !input.creator) watermark(ctx, isLightAtMark(input.template, input.accent, input.grid), w, h);
  if (input.strip) drawStrip(ctx, input.strip);
  if (canvas.clientWidth) {
    if (input.marks?.length) drawMarks(ctx, input.marks, canvas.width / canvas.clientWidth);
    else clearMarks();
  }
}

/* ---------- Typed line breaks ---------- */

const frameOf = (input: RenderInput, w: number, h: number): Frame => ({ w, h, slideW: isCarousel(input.template) ? SLIDE_W : null, safe: !isCarousel(input.template) && !isPuzzle(input.template) });

/** Draws with the painters told where typed lines go. A template measuring a broken string itself (for a pill, a rule) gets its widest line. */
function withBreaks(g: CanvasRenderingContext2D, plan: Plan | null, frame: Frame, draw: () => void) {
  const prev = { plan: breaks.plan, base: breaks.base, frame: breaks.frame, leadK: breaks.leadK };
  const measureText = CanvasRenderingContext2D.prototype.measureText;
  Object.assign(breaks, { plan, base: g.getTransform(), frame, leadK: currentStyle().effect === 'label' ? 1.18 : 1 });
  g.measureText = function (this: CanvasRenderingContext2D, s: string) {
    if (!s.includes('\n')) return measureText.call(this, s);
    return s.split('\n').map((l) => measureText.call(this, l)).reduce((a, b) => (b.width > a.width ? b : a));
  };
  try {
    draw();
  } finally {
    delete (g as { measureText?: unknown }).measureText;
    Object.assign(breaks, prev);
  }
}

const plans = new Map<string, Plan>();
const creatorIds = new WeakMap<object, number>();
let creatorSeq = 0;
// words measured before their font arrived must be measured again
if (typeof document !== 'undefined') document.fonts?.addEventListener('loadingdone', () => plans.clear());
let planCanvas: HTMLCanvasElement | null = null;

/** What a dry run draws: the whole design, or one slide of it. */
const runSize = (input: RenderInput, slide?: number) => (slide === undefined ? designSize(input.template, inputLayout(input), inputSeqPages(input)) : { w: SLIDE_W, h: slideView(input.template, slide).h! });

function planCanvasOf(w: number, h: number) {
  const cv = (planCanvas ??= document.createElement('canvas'));
  cv.width = Math.round(w / 2);
  cv.height = Math.round(h / 2);
  return cv;
}

/** The strings a frame draws, in design units. `slide`: only that slide, in its own units. Nothing is drawn, and whatever dry run is under way is left as it was. */
function dryRun(cv: HTMLCanvasElement, input: RenderInput, at: number, slide?: number): LoggedBox[] {
  const { w } = runSize(input, slide);
  const only = drawing.only;
  drawing.only = slide;
  const saved = { on: textLog.on, base: textLog.base, boxes: textLog.boxes, fields: textLog.fields, decor: textLog.decor, probe: probe.on, list: probe.list, shrunk: shrinkLog.length, marks: markLog.on };
  probe.on = true;
  probe.list = [];
  markLog.on = false;
  const nested = saved.on;
  if (nested) {
    textLog.boxes = [];
    textLog.base = cv.width / w;
    textLog.decor = 0;
  } else beginTextLog(cv.width / w, Object.values(input.text));
  try {
    keepCovers(() => renderFrame(cv, { ...input, watermark: false, strip: undefined, guides: false, marks: undefined, edit: undefined }, at, slide === undefined ? undefined : slideView(input.template, slide)));
    return textLog.boxes;
  } finally {
    drawing.only = only;
    if (!nested) endTextLog();
    Object.assign(textLog, { on: saved.on, base: saved.base, boxes: saved.boxes, fields: saved.fields, decor: saved.decor });
    probe.on = saved.probe;
    probe.list = saved.list;
    shrinkLog.length = saved.shrunk;
    markLog.on = saved.marks;
  }
}

let givenPlan: Plan | null = null;

/**
 * The strings of the settled frame with each of `texts` typed instead of the input's own words (placed.ts). Typed lines go where
 * `swap(string)` of the input's own words goes, so the breaks are not planned again for every one.
 */
export function wordRuns(input: RenderInput, texts: { text: Record<string, string>; swap: (s: string) => string }[], slide?: number): LoggedBox[][] {
  const { w, h } = runSize(input, slide);
  const plan = Object.values(input.text).some((v) => v.includes('\n')) ? planBreaks(input, slide) : null;
  const cv = planCanvasOf(w, h);
  const prev = givenPlan;
  try {
    return texts.map((t) => {
      givenPlan = plan && new Map([...plan, ...[...plan].map(([s, f]) => [t.swap(s), f] as const)]);
      return dryRun(cv, { ...input, text: t.text }, STILL_TIME, slide);
    });
  } finally {
    givenPlan = prev;
  }
}

/**
 * Where each block of typed lines goes. Dry runs at the still moment, then (words a reel shows only at some moments) at other
 * times until every field with a break has been seen. Kept per words and look, so every frame of a video agrees.
 */
function planBreaks(input: RenderInput, slide?: number): Plan {
  let cid = 0;
  if (input.creator) cid = creatorIds.get(input.creator) ?? (creatorIds.set(input.creator, ++creatorSeq), creatorSeq);
  const key = JSON.stringify([input.template.id, input.text, input.grid, input.type, input.seq, input.accent, input.reel?.len, cid, input.wrapped?.keys, slide, printKey(input)]);
  let plan = plans.get(key);
  if (plan) return plan;
  plan = new Map();
  const { w, h } = runSize(input, slide);
  const cv = planCanvasOf(w, h);
  const wanted = Object.values(input.text).filter((v) => v.includes('\n')).map((v) => v.toLowerCase());
  const total = inputSeconds(input);
  for (const at of [STILL_TIME, total * 0.2, total * 0.4, total * 0.6, total * 0.8, total - 0.05]) {
    const blocks: Block[] = [];
    let words: LoggedBox[];
    breaks.collect = blocks;
    breaks.photos = [];
    try {
      words = dryRun(cv, input, at, slide);
      // blocks are found in strip units, words in the slide's own
      if (slide) words = words.map((b) => ({ ...b, x: b.x + slide * SLIDE_W }));
    } finally {
      breaks.collect = null;
    }
    solve(blocks, words, frameOf(input, w, h), plan, breaks.photos);
    const seen = [...plan.keys()].map((s) => s.toLowerCase());
    if (wanted.every((v) => seen.some((s) => v.includes(s) || s.includes(v)))) break;
  }
  if (plans.size > 40) plans.clear();
  plans.set(key, plan);
  return plan;
}

/** The plan of a frame. Slides with words wrapped by us are planned one by one, so pulling a side never looks at the whole strip again. */
function planOf(input: RenderInput): Plan {
  const { template: t, wrapped } = input;
  if (!t.seq || !wrapped) return planBreaks(input);
  const text = cleanText(wrapped.text);
  const plan = new Map(Object.values(text).some((v) => v.includes('\n')) ? planBreaks({ ...input, text, wrapped: undefined }) : []);
  const seq = input.seq ?? defaultSeq(t.seq);
  const on = t.id.startsWith('cr-') ? wrapped.keys.flatMap((k) => slidesOfKey(input, k)) : wrapped.keys.map((k) => slideOfKey(t, seq, k));
  for (const i of new Set(on)) if (i >= 0) for (const [s, at] of planBreaks(forSlide({ ...input, wrapped: { ...wrapped, text } }, i), i)) plan.set(s, at);
  return plan;
}

/* ---------- Beat templates: plan, length and the still moment ---------- */

const ids = new WeakMap<object, number>();
let idSeq = 0;
/** A number for an input object, so a frozen frame is reused only for the input it was painted from. */
const inputId = (i: object) => ids.get(i) ?? (ids.set(i, ++idSeq), idSeq);
/**
 * What moves a design's prints, for a cache id of anything measured around them: the faces found, where a placed print is held
 * (not its zoom or pan, which change on every frame of a drag), and whether it is still easing there. As `clearJoins` asks.
 */
export const printKey = (input: RenderInput) =>
  input.template.id.startsWith('d-')
    ? input.photos.map((p) => {
        const info = p?.info && p.info.state !== 'pending' ? p.info : undefined;
        return p && [info?.faces?.length ? inputId(info.faces) : 0, info?.maybe?.length ? inputId(info.maybe) : 0, p.pan ? (p.pan.at ?? {}) : 0, !!info && arrived(p) < 1];
      })
    : undefined;
const hashOf = (s: string) => [...s].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) | 0, 7);

/** Look Motion of a cut Creator reel (its photos move with it); undefined for every other template, which keeps the reel's own strength. */
const reelMotion = (i: { template: Template; creator?: RenderInput['creator'] }) => (i.template.beat?.split === 'framed' && i.creator ? (i.creator.look.motion ?? 'lively') : undefined);
/** Motion None: photos still change on the beat, as plain cuts. */
const trOf = (i: RenderInput) => (reelMotion(i) === 'none' ? 'cut' : i.reel!.tr);

/** The compiled beat plan of an input whose template has one (Short with no music when the input asks for none). */
export function inputTiming(input: { template: Template; reel?: { len: ReelLen; music?: BeatSource; motion?: 'calm' | 'lively' | 'bold' }; creator?: RenderInput['creator']; photos?: RenderInput['photos'] }): BeatTiming | undefined {
  const spec = input.template.beat;
  if (!spec) return undefined;
  const len = input.reel?.len;
  const offered = spec.lengths ?? ['short', 'long'];
  const plan = planFor(spec, len && offered.includes(len) ? len : offered[0], input.reel?.music, strengthOf({ creator: reelMotion(input), reel: input.reel?.motion, song: input.reel?.music?.motion }));
  const n = spec.split === 'framed' ? (input.photos ?? []).filter((p) => p && !(p as { ph?: unknown }).ph && !(p as { fill?: unknown }).fill).length : 0;
  return n > 1 ? evenPlan(plan, n) : plan;
}

/** How long the video is, in seconds: the plan's length for a beat template, else the template's own. The one place the length is read. */
export function inputSeconds(input: { template: Template; reel?: { len: ReelLen; music?: BeatSource } }): number {
  const t = inputTiming(input);
  return t ? t.frames / FPS : input.template.duration;
}

/** Seconds of the still moment of a beat template: its `stillBeat` (4 by default), plus 0.4 s so the beat's pop has landed. */
export function stillSeconds(spec: NonNullable<Template['beat']>, timing: BeatTiming) {
  const i = Math.min(spec.stillBeat ?? 4, timing.beatFrames.length - 1);
  return Math.min(timing.frames - 1, timing.beatFrames[i] + Math.round(0.4 * FPS)) / FPS;
}

/** Faint lines where the puzzle is cut into posts. Light and dark together, so they show on any photo. */
function tileGuides(ctx: CanvasRenderingContext2D, tpl: Template, w: number, h: number) {
  const m = ctx.getTransform();
  const px = 1 / Math.max(0.0001, Math.hypot(m.a, m.b));
  ctx.save();
  ctx.lineWidth = px * 1.1;
  const cols = tpl.puzzle?.cols ?? 3;
  const line = (x0: number, y0: number, x1: number, y1: number) => {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  };
  for (const [col, dx] of [['rgba(0,0,0,0.28)', px], ['rgba(255,255,255,0.5)', 0]] as const) {
    ctx.strokeStyle = col;
    for (let c = 1; c < cols; c++) line(c * TILE_W + dx, 0, c * TILE_W + dx, h);
    for (let r = 1; r < Math.round(h / TILE_H); r++) line(0, r * TILE_H + dx, w, r * TILE_H + dx);
  }
  ctx.restore();
}

/** Slides of a variable-slide carousel with this draft's body slides; undefined for every other template (and for a draft with no `seq`: the default count). */
export function inputSeqPages(input: { template: Template; seq?: SeqSlide[]; text?: Record<string, string> }) {
  return input.template.seq && input.seq ? seqPages(input.template.seq, input.seq, input.text) : undefined;
}

/** Size of one visible frame in design units: a slide for carousels, the story or whole puzzle otherwise. */
export function frameSize(t: Template, layoutId?: string) {
  const d = designSize(t, layoutOf(t, layoutId));
  return isCarousel(t) ? { w: SLIDE_W, h: d.h } : d;
}

/** How many slides this input's carousel has (the draft's own count for a variable-slide carousel). */
export function inputPages(input: { template: Template; grid?: { layout?: string }; seq?: SeqSlide[]; text?: Record<string, string> }) {
  return pagesOf(input.template, layoutOf(input.template, input.grid?.layout), inputSeqPages(input));
}

/** The moment still images are taken: after every intro animation has finished. */
export const STILL_TIME = 3.2;
