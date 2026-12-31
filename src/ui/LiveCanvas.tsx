import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent, type Ref } from 'react';
import { arriving } from '../brand/arrive';
import { posterMoment } from './cardInput';
import { sheetsBack, sheetsGone } from './sheetKeep';
import { queueTakeover } from './takeover';
import { facesPending } from '../engine/design/latin';
import { cropLive } from '../engine/crop';
import { hindiVersion } from '../engine/design/hindi';
import { fontsLoaded, fontsPending, fontsReady } from '../engine/fonts';
import { GridTween, resolveGrid } from '../engine/layout';
import { designSize } from '../engine/types';
import { drawCutOff, hit, hitSlot, panTarget, slotQuads } from '../engine/luma';
import { MAX_PAN_ZOOM } from '../engine/crop';
import { markAt } from '../engine/marks';
import { PROFILE_SIZE, renderProfile } from '../engine/profile';
import { frameSize, inputPages, inputSeconds, renderFrame, STILL_TIME, type RenderInput, type View } from '../engine/render';
import { stripViewOf } from '../engine/strip';
import { isCarousel, isPuzzle, SLIDE_H, SLIDE_W , type Pan } from '../engine/types';
import { planLadder, startLadder } from '../engine/ladder';
import { ladder } from '../engine/resize';
import { isNative } from '../platform';
import { flags } from '../platform/flags';
import { noteRender } from '../platform/measure';
import { reducedMotion, settled } from './motion';
import { isScrolling, onScrollEnd } from './scrolling';
import { loadSamples, onSamples, samplesLoaded } from '../engine/samples';
import { onPaper, paperLater, papersIn } from '../templates/wave5/strip-b';
import { capture, useAbandon } from './WordBox';
import type { HandFingers, LiveWords, WordDrag, WordPinch } from './WordBox';

type Props = {
  /** Words a finger can drag. `still`: some are selected, so the picture holds its settled frame and press-and-hold does nothing. */
  words?: {
    still: boolean;
    press: (ux: number, uy: number) => WordDrag | null;
    /** A second finger came down: a pinch when the two are on the selected words. */
    pinch: (first: { x: number; y: number }, second: { x: number; y: number }, fromHandle: boolean) => WordPinch | null;
    hand: Ref<HandFingers>;
    /** Words being changed right now, here or by a handle: the picture is drawn with their edit. */
    live: () => LiveWords | null;
    /** Carousel: the strip starts to follow the finger. */
    onStrip?: () => void;
  };
  /** The photo slot that a finger on it drags, and two fingers zoom. */
  panSlot?: number;
  /** The picked photo: outlined over the picture (screen only, never drawn into it). */
  ringSlot?: number;
  /** Null: the drag was cancelled, the photo goes back to where it was. */
  onPan?: (slot: number, pan: Pan | null) => void;
  onPanning?: (on: boolean) => void;
  input: RenderInput;
  /** Change to play the animation from the start again (or from `replayFrom` seconds in). */
  replayKey?: unknown;
  /** Seconds into the animation that a replay starts at: the moment the edit shows. */
  replayFrom?: number;
  /** A tap on the picture, in design units of the whole frame (a strip: of the whole strip). Return true to say it was used. */
  onTapAt?: (ux: number, uy: number) => boolean;
  /** Change to crossfade from the current picture to the new one. */
  fadeKey?: unknown;
  /** Carousel: which slide to show. Moves there with an ease. */
  slide?: number;
  /** Carousel: glide through the slides on its own (home screen). */
  autoPan?: boolean;
  /** Seconds to hold the last frame before looping. */
  hold?: number;
  maxDpr?: number;
  /** Draw at most this many frames a second (a small card does not need more). */
  maxFps?: number;
  /** Hold the current frame while the page scrolls and carry on from it after (Home's cards; the `feedPauseOnScroll` switch). */
  pauseOnScroll?: boolean;
  className?: string;
  /** Name for the shared-element screen transition. */
  vtName?: string;
  /** Hold the intro at its first frame until the screen transition that opened this screen has finished. */
  holdIntro?: boolean;
  /** A carousel that opens at rest: its last frame from the start, the intro only when something replays it. */
  opensAtRest?: boolean;
  /** Puzzles: show the whole puzzle inside a profile mock instead. */
  profile?: boolean;
  /** Carousel editor: the strip view. A drag pans continuously and snaps to a slide on release. */
  strip?: boolean;
  /** Strip view: show every slide at once instead of one large slide. */
  whole?: boolean;
  /** The person moved to this slide by dragging or by tapping it. */
  onSlide?: (i: number) => void;
  /** Whole strip: a slide was tapped, so zoom into it. */
  onZoom?: (i: number) => void;
  /** Press and hold: compare with the original photo. */
  onHold?: (holding: boolean) => void;
  /** A photo spot was tapped. `empty` is true for a grey "+" spot. */
  onTapSlot?: (slot: number, empty: boolean) => void;
  /** The amber "may look soft" dot on a photo was tapped. */
  onMark?: (slot: number) => void;
  /** The second being drawn, as it plays (the editor keeps the words outline to what is on screen at that moment). */
  onTime?: (t: number) => void;
  /**
   * A Reel with sound (music R1, W3b): the song time heard now (latency compensated), or null when nothing plays. While it is non-null the picture is
   * drawn at `audioClock() - audioStart` instead of its own timer, so the cuts stay on the beat however the timer drifts or Bluetooth delays the sound;
   * when it turns null the picture goes on from the same moment by its own timer (no jump).
   */
  audioClock?: () => number | null;
  /** The song time at which the Reel starts (its section start). */
  audioStart?: number;
  /**
   * A card's ready-made picture (ui/posters.ts), shown under the canvas. With it the card paints nothing until the page is still
   * (ui/takeover.ts), then takes over at exactly the picture's moment. Cards only (with `pauseOnScroll`).
   */
  poster?: string;
  /** The picture cannot be had: the card is to work without it. */
  onPosterFail?: () => void;
};

/** A swipe of the strip by speed: lifted within this time, after going at least this far. */
const FLICK_MS = 350;
const FLICK_PX = 30;
/** Slower than this at the lift (slides a second), the finger was resting: a short drag goes back. */
const REST_SPEED = 0.25;
/** The editor's sheet is moving: the picture sits still (its last frame is scaled by CSS) for a moment so the move is not competing with drawing. */
let holdUntil = 0;
/** QA only (localStorage['postique.dev.hooks'] = '1'): the time of the frame being drawn is published on the canvas (data-t), for qa/music-editor.mjs. */
const QA_HOOKS = (() => {
  try {
    return localStorage.getItem('postique.dev.hooks') === '1';
  } catch {
    return false;
  }
})();

export const holdDraw = (ms: number) => void (holdUntil = performance.now() + ms);

const PAN_EVERY = 2.4;
/**
 * Home's sheet cards share these: the frame in which a sheet was last painted ahead (one a frame), when a card was last seen gliding, and
 * when a card whose turn had come was last short of a sheet.
 */
const ahead = { frame: 0, glide: 0, want: 0 };
/** While Home scrolls, up to this many cards per screen frame catch up with a fresher picture (their own photos arrived since the last draw). A card that never drew is always drawn at once. */
const CATCH_UP = 3;
const catchUp = { frame: -1, n: 0 };

/*
 * The first list of cards after the app starts waits this long (ms) for its photos, so each card is drawn once, with them, and not first with the
 * cartoons that stand in for them. Counted in steps, so time in which the page is blocked does not use it up. Afterwards no card waits.
 */
const PHOTOS_WAIT = 600;
const firstList = { left: PHOTOS_WAIT, on: false, waiting: new Set<() => void>() };
/** Runs `f` once `ids` are in, or once the wait is over. Returns the way to stop. */
function withPhotos(ids: readonly string[], f: () => void): () => void {
  const all = () => samplesLoaded(ids, 'thumb') >= ids.length;
  if (firstList.left <= 0 || all()) return f(), () => undefined;
  const stop = () => (off(), void firstList.waiting.delete(go));
  const go = () => (stop(), f());
  const off = onSamples(() => all() && go());
  firstList.waiting.add(go);
  if (!firstList.on) {
    firstList.on = true;
    const step = () => {
      firstList.left -= 50;
      if (firstList.left > 0) setTimeout(step, 50);
      else [...firstList.waiting].forEach((w) => w());
    };
    setTimeout(step, 50);
  }
  return stop;
}

/** Cards that have no bitmap yet get one while nothing else happens, one at a time, so that a scroll does not have to stop for it. */
const unsized = new Set<() => void>();
let sizing = false;
function sizeLater(f: () => void) {
  unsized.add(f);
  if (sizing) return;
  sizing = true;
  const step = () => {
    const [next] = unsized;
    if (!next) return void (sizing = false);
    if (!isScrolling()) unsized.delete(next), next();
    setTimeout(step, 40);
  };
  setTimeout(step, 3000);
}

/** After this long with the same photos and words a finished carousel card no longer changes (a crop eases for 280 ms, a layout for less than this). */
const CALM_MS = 700;
/** A card on a still screen waits this long for its ready-made picture, then paints without it. */
const POSTER_WAIT = 2500;
/** A card on screen that still shows its picture looks this often (ms) whether it can take over now, and asks again for a photo it lacks. */
const LOOK_MS = 1000;
/** Its first frame threw: the next try waits this long (ms) for each time it has. */
const BROKEN_MS = 10_000;

/** The spring behind every camera move (mode switch and snapping): about half a second to settle. */
/** The spring that moves the camera between one slide and the whole strip settles in about this long. */
const SETTLE_MS = 700;
/** Time the viewport takes to grow or shrink. It never runs while the camera spring does. */
const RESIZE_MS = 300;
const STIFF = 140;
const DAMP = 18;
const WHOLE_PAD = 24;

/** CSS pixels kept above and below the slides in the low box: room for the slide numbers and the frame. */
const WHOLE_MARGIN = 26;

/** The low box that hugs the whole strip, in the strip's own units. */
function wholeBox(pages: number, boxW: number, slideH: number) {
  const w = pages * SLIDE_W + WHOLE_PAD;
  // One CSS pixel is w / boxW units, so a fixed margin in pixels is a different number of units on each screen.
  const k = boxW > 0 ? w / boxW : w / 360;
  return { w, h: slideH + 2 * WHOLE_MARGIN * k };
}

/** One step of a spring, in small slices so it stays stable on slow frames. */
function springStep(cam: Cam, key: 'cx' | 'lw', vkey: 'vx' | 'vlw', target: number, dt: number) {
  let left = dt;
  while (left > 0) {
    const h = Math.min(left, 1 / 120);
    cam[vkey] += (STIFF * (target - cam[key]) - DAMP * cam[vkey]) * h;
    cam[key] += cam[vkey] * h;
    left -= h;
  }
}

type Cam = { cx: number; lw: number; vx: number; vlw: number; ready: boolean };

/** Plays a template on a loop, only while on screen, after fonts have loaded. */
type PanGesture = {
  slot: number;
  target: NonNullable<ReturnType<typeof panTarget>>;
  /** Fingers, in canvas pixels. */
  at: Map<number, { px: number; py: number; x: number; y: number }>;
  now: Pan;
  moved: boolean;
  raf: number;
  /** Began as a pinch: never a tap, also when nothing moved. */
  two?: boolean;
};

/** Midpoint of the fingers in the photo's drawing units, and how far apart two of them are on screen. */
function pinchOf(p: PanGesture) {
  const [a, b] = [...p.at.values()];
  const mid = b ? p.target.local((a.px + b.px) / 2, (a.py + b.py) / 2) : p.target.local(a.px, a.py);
  return { mid, gap: b ? Math.hypot(a.x - b.x, a.y - b.y) : 0 };
}

/** Moves the pan so the point of the photo under the fingers stays under them, and the frame stays full. */
function panStep(p: PanGesture, was: ReturnType<typeof pinchOf>, is: ReturnType<typeof pinchOf>) {
  const t = p.target;
  const z0 = t.z;
  const [w0, h0] = [t.w / z0, t.h / z0];
  const [cx, cy] = [t.bx + t.bw / 2, t.by + t.bh / 2];
  const { z, u, v } = p.now;
  const nz = was.gap > 0 && is.gap > 0 ? Math.min(MAX_PAN_ZOOM, Math.max(Math.min(1, z), (z * is.gap) / was.gap)) : z;
  const hold = (n: number, box: number, side: number) => (side <= box ? 0.5 : Math.min(1 - box / (2 * side), Math.max(box / (2 * side), n)));
  p.now = {
    ...p.now,
    z: nz,
    u: hold(u + (was.mid[0] - cx) / (z * w0) - (is.mid[0] - cx) / (nz * w0), t.bw, nz * w0),
    v: hold(v + (was.mid[1] - cy) / (z * h0) - (is.mid[1] - cy) / (nz * h0), t.bh, nz * h0),
  };
}

/** The moment to hold a reel at while `slot` is picked: `from` if the photo is well on screen there, else the middle of the longest stretch that shows it. */
function momentShowing(inp: RenderInput, slot: number, from: number, dur: number) {
  const { w, h } = designSize(inp.template);
  const probe = document.createElement('canvas');
  probe.width = 90;
  probe.height = Math.round((90 * h) / w);
  const g = probe.getContext('2d', { willReadFrequently: true })!;
  // The photo swapped for black, then for white: what differs is what a person can see of it, fades and overlaps included.
  const swapped = ['#000', '#fff'].map((colour) => {
    const el = document.createElement('canvas');
    el.width = el.height = 8;
    const c = el.getContext('2d')!;
    c.fillStyle = colour;
    c.fillRect(0, 0, 8, 8);
    return { ...inp, photos: inp.photos.map((p, i) => (i === slot && p ? { ...p, el } : p)) };
  });
  const shown = (t: number) => {
    const [a, b] = swapped.map((x) => (renderFrame(probe, x, t), g.getImageData(0, 0, probe.width, probe.height).data));
    let sum = 0;
    for (let i = 0; i < a.length; i += 4) sum += Math.abs(a[i + 1] - b[i + 1]);
    return sum;
  };
  const step = Math.max(0.2, dur / 80);
  const at = Array.from({ length: Math.floor(dur / step) + 1 }, (_, i) => i * step);
  const area = at.map(shown);
  const good = Math.max(...area) * 0.9;
  const t = Math.min(from, dur);
  // A little either side as well, so a photo that is still fading in does not count.
  if (!good || [t, t - 0.15, t + 0.15].every((x) => shown(Math.min(dur, Math.max(0, x))) >= good)) return from;
  let best = [0, 0];
  for (let i = 0, first = 0; i < at.length; i++) {
    if (area[i] < good) first = i + 1;
    else if (i - first >= best[1] - best[0]) best = [first, i];
  }
  return at[Math.round((best[0] + best[1]) / 2)];
}

export function LiveCanvas({
  input,
  words,
  panSlot,
  ringSlot,
  onPan,
  onPanning,
  replayKey,
  replayFrom = 0,
  onTapAt,
  fadeKey,
  slide = 0,
  autoPan,
  hold = 1.5,
  maxDpr = 3,
  maxFps,
  pauseOnScroll,
  className,
  vtName,
  holdIntro,
  opensAtRest,
  profile,
  strip,
  whole,
  onSlide,
  onZoom,
  onHold,
  onTapSlot,
  onMark,
  onTime,
  audioClock,
  audioStart = 0,
  poster,
  onPosterFail,
}: Props) {
  const pic = useRef<HTMLImageElement>(null);
  const failRef = useRef(onPosterFail);
  failRef.current = onPosterFail;
  /** A card that took over from its picture glides from then on, as if the intro had just ended. */
  const panFrom = useRef(0);
  const pan = useRef<PanGesture | null>(null);
  const panSlotRef = useRef(panSlot);
  panSlotRef.current = panSlot;
  const ringSlotRef = useRef(ringSlot);
  ringSlotRef.current = ringSlot;
  const ring = useRef<SVGSVGElement>(null);
  const stillRef = useRef(false);
  stillRef.current = !!words?.still;
  /** The finger that is on a word, and once it has travelled (`on`) the picture with the words under it. */
  const word = useRef<{ id: number; x: number; y: number; k: number; dx: number; dy: number; on: boolean; raf: number; drag: WordDrag } | null>(null);
  /** The input with the words where the finger has them. Made once per change, so what is cached per input stays good. */
  const liveInput = useRef<{ words: LiveWords; from: RenderInput; input: RenderInput } | null>(null);
  const wordsRef = useRef(words);
  wordsRef.current = words;
  const withLive = () => {
    const now = wordsRef.current?.live();
    const from = inputRef.current;
    if (!now) return (liveInput.current = null);
    if (liveInput.current?.words !== now || liveInput.current.from !== from) liveInput.current = { words: now, from, input: { ...from, edit: now.edit && { ...now.edit, live: true } } };
    return liveInput.current.input;
  };
  /** The first finger on the picture, where it is now, and the two that pinch the selected words. */
  const finger = useRef<PointerEvent<HTMLElement> | null>(null);
  const onHandle = useRef(false);
  const pinch = useRef<{ at: Map<number, { x: number; y: number }>; from: number; by: number; /** They have moved apart or together for real. */ sized: boolean; /** The line between them, in degrees; `turn` is how far it went round once `round` is on. */ line: number; way: number; round: boolean; turn: number; raf: number; words: WordPinch } | null>(null);
  /** Replay was pressed while words are selected: play once, then settle again. */
  const playOnce = useRef(false);
  const frozen = useRef<number | null>(null);
  /** The moment of the last frame painted: the one the person saw when they tapped a photo. */
  const drawnSecs = useRef<number | null>(null);
  /** The photo `frozen` was chosen for. */
  const frozenFor = useRef<number | undefined>(undefined);
  const ref = useRef<HTMLCanvasElement>(null);
  const ghost = useRef<HTMLCanvasElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  // Only the editor's preview waits for the screen transition before it plays (Home's cards just play).
  const replayHold = useRef(!!holdIntro);
  // Until the first replay: the key it opened with, when it opens at rest.
  const atRest = useRef(opensAtRest && isCarousel(input.template) ? { key: replayKey } : null);
  const inputRef = useRef(input);
  inputRef.current = input;
  const onTimeRef = useRef(onTime);
  onTimeRef.current = onTime;
  const slideRef = useRef(slide);
  slideRef.current = slide;
  const wholeRef = useRef(!!whole);
  wholeRef.current = !!whole;
  // The viewport hugs the whole strip (a low, wide box) only once the camera has settled there, and grows
  // back to the tall box before the camera leaves. The page never changes size while the spring runs.
  const [compact, setCompact] = useState(!!whole && !!strip);
  // Width of the box in CSS pixels, so the low box can keep a fixed margin (for the slide numbers) whatever the screen.
  const [boxW, setBoxW] = useState(0);
  const compactRef = useRef(compact);
  compactRef.current = compact;
  const camWhole = useRef(!!whole);
  useEffect(() => {
    if (!strip) return;
    let t = 0;
    if (whole) {
      camWhole.current = true;
      t = window.setTimeout(() => setCompact(true), SETTLE_MS);
    } else {
      setCompact(false);
      t = window.setTimeout(() => {
        camWhole.current = false;
      }, reducedMotion() ? 0 : RESIZE_MS);
    }
    return () => clearTimeout(t);
  }, [whole, strip]);
  const stripRef = useRef(!!strip);
  stripRef.current = !!strip;
  const start = useRef(performance.now());
  const profileRef = useRef(!!profile);
  profileRef.current = !!profile;
  const tween = useRef(new GridTween());
  const scratch = useRef<HTMLCanvasElement | null>(null);
  // The strip camera lives outside React: it changes every frame.
  const cam = useRef<Cam>({ cx: 0, lw: 0, vx: 0, vlw: 0, ready: false });
  const drag = useRef({ active: false, cx: 0 });
  const lastView = useRef<View>({ x: 0, w: 1, y: 0, h: 1 });
  const cb = useRef({ onSlide, onZoom, onHold, onTapSlot, onMark, onTapAt });
  cb.current = { onSlide, onZoom, onHold, onTapSlot, onMark, onTapAt };
  const audioRef = useRef({ clock: audioClock, start: audioStart });
  audioRef.current = { clock: audioClock, start: audioStart };
  const fromRef = useRef(replayFrom);
  fromRef.current = replayFrom;

  useEffect(() => {
    if (atRest.current?.key === replayKey) return;
    atRest.current = null;
    start.current = performance.now() - fromRef.current * 1000;
    panFrom.current = 0;
    playOnce.current = true;
  }, [replayKey]);

  // Crossfade: copy what is on screen into a top layer and fade it away.
  const firstFade = useRef(true);
  useLayoutEffect(() => {
    if (firstFade.current) {
      firstFade.current = false;
      return;
    }
    const c = ref.current;
    const g = ghost.current;
    if (!c || !g || !c.width) return;
    g.width = c.width;
    g.height = c.height;
    g.getContext('2d')?.drawImage(c, 0, 0);
    g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 340, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
  }, [fadeKey]);

  // Layout effect: when fonts are already in, the first frame is drawn before the
  // browser paints, so screen transitions capture a finished picture.
  useLayoutEffect(() => {
    const c = ref.current;
    if (!c) return;
    let raf = 0;
    /** On screen now: asked of the page itself where the observer below has not answered yet. */
    const inView = () => {
      const r = c.getBoundingClientRect();
      return r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
    };
    let visible = !pauseOnScroll || inView();
    let alive = true;
    let started = false;
    const hold0 = !!vtName && replayHold.current && !atRest.current;
    let x = slideRef.current * SLIDE_W;
    let last = performance.now();
    // The intro waits (frame at t=0) until the screen transition is over and the pictures are ready, then plays from the start.
    let playing = false;
    // Under a template's cover (arrive.tsx) the finished picture is there from the start: an intro from an empty page would take away what the person just saw.
    const head = hold0 && arriving() && !inputRef.current.template.beat ? STILL_TIME : 0;
    // Refresh interval of the screen, from the gaps between frame callbacks (for the 60 fps option).
    let tickAt = 0;
    let gapEma = 0;
    let skip = false;
    // Home's cards: while the page scrolls nothing is drawn (the frame stays as it is); `paused` remembers since when, so the
    // animation carries on from the same frame. `drawnStamp` is how many of the card's own photos had loaded at its last draw (-1: it
    // never drew): when that differs the picture is out of date, so a frame is drawn even while scrolling.
    let paused = false;
    let pausedAt = 0;
    let drawnStamp = -1;
    const stamp = () => (pauseOnScroll ? samplesLoaded(inputRef.current.template.samples, 'thumb') + hindiVersion() + papers : 0);
    // Drawn while a paper it uses was still being painted (strip-b.ts): `papers` counts the times such a card had to be drawn again.
    let papers = 0;
    const missed = new Set<object>();
    /** renderFrame for a card: it does not wait for a paper, it notes that one was missing. */
    const frameOf = (...a: Parameters<typeof renderFrame>) => {
      paperLater.missed = pauseOnScroll ? missed : undefined;
      try {
        renderFrame(...a);
      } finally {
        paperLater.missed = undefined;
      }
    };
    const stale = () => drawnStamp !== stamp();
    // A card with a picture, not painted yet: nothing is drawn until takeover.ts says so.
    const img = pauseOnScroll ? pic.current : null;
    let waits = !!img && drawnSecs.current === null;
    if (waits) c.setAttribute('data-blank', '');
    let taking = false;
    let drawFailed = false;
    let force = false;
    let failedOnce = false;
    let lastDraw = 0;
    // Home's carousel cards: once the intro has played, only the glide from slide to slide moves. A card between glides is left as it is,
    // and one whose slides are heavy to paint (photos, paper and shadows across the joins) glides over a finished picture of each slide.
    let calmKey: unknown[] = [];
    let calmAt = 0;
    let shownX = NaN;
    let sheets: HTMLCanvasElement[] = [];
    const dropSheets = () => {
      sheets.forEach((s) => (s.width = 0));
      sheets = [];
    };
    /** How many glides this card has made: the slide it is on is this, round the slides. */
    let panStep = 0;
    /** The finished picture of slide `i`, painted now unless it is there. */
    const sheet = (i: number, inp: RenderInput, t: number, now: number) => {
      let s = sheets[i];
      if (s) return s;
      s = document.createElement('canvas');
      s.width = c.width;
      s.height = c.height;
      cropLive.on = true;
      cropLive.now = now;
      try {
        frameOf(s, inp, t, { x: i * SLIDE_W, w: SLIDE_W }, undefined, true);
      } catch (e) {
        // As below: one bad frame must not stop the loop.
        drawFailed = true;
        if (!failedOnce) console.error('[postique] preview frame failed', e);
        failedOnce = true;
      } finally {
        cropLive.on = false;
      }
      return (sheets[i] = s);
    };
    /**
     * True once every sheet the next glide passes over is there: the slide left and the next, or all of them for the way back to the first.
     * A missing one is painted here, at most one a frame over all cards, and never while the page or a card is moving.
     */
    const sheetsFor = (inp: RenderInput, t: number, now: number) => {
      const pages = inputPages(inp);
      const from = panStep % pages;
      const to = (panStep + 1) % pages;
      for (let i = Math.min(from, to); i <= Math.max(from, to); i++) {
        if (sheets[i]) continue;
        if (ahead.frame !== now && now - ahead.glide > 100 && !isScrolling()) {
          ahead.frame = now;
          sheet(i, inp, t, now);
        }
        return false;
      }
      return true;
    };
    const calm = (inp: RenderInput, now: number) => {
      const key = [inp, stamp(), c.width, c.height];
      if (key.some((k, i) => k !== calmKey[i])) (calmKey = key), (calmAt = now), (shownX = NaN), dropSheets();
      return now - calmAt > CALM_MS;
    };
    const minGap = maxFps ? 1000 / maxFps - 5 : 0;
    // The ladder of shrunk photo copies is planned a moment after the photos, the canvas size or the layout last changed.
    let calmSrc: RenderInput | null = null;
    let calmOut: RenderInput | null = null;
    let planned: unknown = null;
    let plannedW = 0;
    let plannedKey = '';
    let planAt = 0;
    // Reused every frame, so the strip view allocates nothing while it moves. The input is made anew when it changes: written over the
    // old one, a key the new one lacks (`edit` after an undo) would stay.
    const stripView: View = { x: 0, w: 1, y: 0, h: 1 };
    let frameFrom: RenderInput | null = null;
    let frameInput = inputRef.current;
    const chrome = { focus: 0, k: 0, slide: 0, pages: 1, dpr: 1, accent: '#D7FF3D', slideH: SLIDE_H };

    // Size the bitmap to the screen's real pixels, so nothing is stretched or blurred.
    // offsetWidth ignores transforms, so entrance animations don't shrink the bitmap.
    const size = () => {
      const fs = stripRef.current ? stripViewOf(inputRef.current.template.seq?.slideH) : profileRef.current ? PROFILE_SIZE : frameSize(inputRef.current.template, inputRef.current.grid?.layout);
      const dpr = Math.min(flags.maxDpr2 ? Math.min(maxDpr, 2) : maxDpr, window.devicePixelRatio || 1);
      const cssW = c.offsetWidth || c.getBoundingClientRect().width;
      if (stripRef.current) setBoxW((v) => (Math.abs(v - cssW) > 1 ? cssW : v));
      const w = Math.max(90, Math.round(cssW * dpr));
      // The strip's viewport changes shape (see `compact`), so follow the box; the camera adapts to any shape.
      const cssH = stripRef.current ? c.offsetHeight : 0;
      const h = cssH > 0 ? Math.max(24, Math.round(cssH * dpr)) : Math.round((w * fs.h) / fs.w);
      if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
        // Setting the size clears the bitmap. A cleared canvas must never wait for the next frame callback (which a busy or throttled WebView
        // may not deliver for a while, or at all if the loop stopped): the picture is drawn again at once.
        // A card that was never drawn has no picture to lose: its first one comes with the frame, not in the middle of a scroll event.
        if (!pauseOnScroll || drawnStamp >= 0) redrawNow();
        else if (started && !raf) raf = requestAnimationFrame(loop);
      }
    };
    // Draws one frame now, in place of the pending callback (so the loop never runs twice). Used when the bitmap was just cleared.
    const redrawNow = () => {
      if (!started || !alive) return;
      cancelAnimationFrame(raf);
      raf = 0;
      force = true;
      try {
        loop(performance.now());
      } finally {
        force = false;
      }
    };
    // A card gets its bitmap when it comes on screen: Home has some fifty, and most are never looked at.
    const sizeSeen = () => {
      if (waits) return;
      if (!pauseOnScroll || visible || inView()) size();
      else sizeLater(size);
    };
    const ro = new ResizeObserver(sizeSeen);
    ro.observe(c);
    // Moving a window to a sharper screen changes the pixel ratio.
    const mq = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    mq.addEventListener?.('change', sizeSeen);
    sizeSeen();

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (!visible) sheetsGone(c, sheets.reduce((n, s) => n + s.width * s.height * 4, 0), dropSheets);
      else sheetsBack(c);
      if (visible && pauseOnScroll && !waits) size();
      if (waits) offer();
      if (visible && started && !raf) raf = requestAnimationFrame(loop);
    });
    io.observe(c);
    // The papers this card missed have come: it is drawn once more. A card that already shows its picture waits for that until the scroll stops,
    // so that no frame of the scroll is spent on fibres nobody can see yet.
    const papersCame = () => {
      if (!missed.size || !papersIn(missed) || (drawnStamp >= 0 && isScrolling())) return;
      missed.clear();
      papers++;
      if (visible && started && !raf) raf = requestAnimationFrame(loop);
    };
    // Scrolling stopped: carry on from the frame that was held.
    const offScroll = pauseOnScroll
      ? onScrollEnd(() => {
          if (!alive) return;
          papersCame();
          if (!paused) return;
          paused = false;
          const t = performance.now();
          start.current += t - pausedAt;
          last = t;
          tickAt = 0;
          if (visible && !raf) raf = requestAnimationFrame(loop);
        })
      : undefined;
    // A photo arrived: a card on screen redraws once, also while scrolling (cards off screen draw when they come into view).
    const offSamples = pauseOnScroll
      ? onSamples(() => {
          if (!visible || !started || !stale()) return;
          if (!raf) raf = requestAnimationFrame(loop);
        })
      : undefined;

    const offPaper = pauseOnScroll ? onPaper(papersCame) : undefined;

    function loop(now: number) {
      raf = 0;
      if ((!visible && !force) || !alive || !c) return;
      const holding = !force && !!pauseOnScroll && flags.feedPauseOnScroll && playing && isScrolling();
      if (holding) {
        if (!paused) {
          paused = true;
          pausedAt = now;
        }
        if (!stale()) return;
        if (drawnStamp >= 0) {
          if (catchUp.frame !== now) {
            catchUp.frame = now;
            catchUp.n = 0;
          }
          if (catchUp.n >= CATCH_UP) {
            raf = requestAnimationFrame(loop);
            return;
          }
          catchUp.n++;
        }
      }
      if (!force && playing && lastDraw > 0 && now < holdUntil) {
        raf = requestAnimationFrame(loop);
        return;
      }
      if (!holding && !force && minGap && playing && now - lastDraw < minGap) {
        raf = requestAnimationFrame(loop);
        return;
      }
      if (tickAt) {
        const gap = now - tickAt;
        if (gap > 3 && gap < 40) gapEma = gapEma ? gapEma * 0.9 + gap * 0.1 : gap;
      }
      tickAt = now;
      // 60 fps option on a 90/120 Hz screen: every second callback draws nothing. Time comes from `now`, so motion keeps its speed.
      if (flags.fps60 && playing && gapEma > 0 && gapEma < 12.5 && (skip = !skip)) {
        raf = requestAnimationFrame(loop);
        return;
      }
      let inp = withLive() ?? inputRef.current;
      // Reduced motion: Auto draws from the Calm pool (fades and soft slides, long windows, no punch). Made once per input, so the transition's frozen frame stays valid.
      if (reducedMotion() && inp.reel?.tr === 'auto') {
        if (calmSrc !== inp) (calmSrc = inp), (calmOut = { ...inp, reel: { ...inp.reel, motion: 'calm' } });
        inp = calmOut!;
      }
      // A beat template's length is its plan's (Short or Long), and it loops with no hold: the end card is inside the plan.
      const dur = inputSeconds(inp);
      const holdS = inp.template.beat ? 0 : hold;
      // A frame drawn while holding still shows the moment the animation was held at.
      const clock = holding ? pausedAt : now;
      let secs = playing ? Math.max(0, clock - start.current) / 1000 : Math.min(head, dur);
      // Sound plays: the song's clock is the time. The timer is kept in step with it, so the picture continues by itself without a jump when the sound stops.
      const ac = audioRef.current;
      const heard = playing && !holding && ac.clock ? ac.clock() : null;
      if (heard !== null) {
        const a = heard - ac.start;
        if (a > -0.25 && a < dur + holdS + 0.25) {
          secs = Math.max(0, a);
          start.current = clock - secs * 1000;
        }
      }
      // A moving post holds still while one of its photos is picked, or the photo would be gone before the finger reached it.
      if (panSlotRef.current !== undefined && !isCarousel(inp.template) && !isPuzzle(inp.template)) {
        // A photo picked from the thumbnails may not be on screen: go to a moment that shows it.
        if (frozenFor.current !== panSlotRef.current) frozen.current = null;
        frozenFor.current = panSlotRef.current;
        frozen.current ??= momentShowing(inp, panSlotRef.current, drawnSecs.current ?? secs, dur);
        secs = frozen.current;
        start.current = clock - secs * 1000;
      } else (frozen.current = null), (frozenFor.current = undefined);
      // Words are selected or under a finger: the settled frame, where their box was measured.
      if (stillRef.current || liveInput.current) {
        if (!playOnce.current || liveInput.current || secs >= Math.min(STILL_TIME, dur)) {
          playOnce.current = false;
          secs = Math.min(STILL_TIME, dur);
          start.current = clock - secs * 1000;
        }
      }
      // Stories loop. Carousels are still images, so they play once and stay.
      const once = reducedMotion() || isCarousel(inp.template) || isPuzzle(inp.template);
      const t = once ? Math.min(secs, dur) : Math.min(secs % (dur + holdS), dur);
      if (QA_HOOKS) c.dataset.t = t.toFixed(5);
      onTimeRef.current?.(t);
      const dtReal = holding ? 0 : Math.min(0.05, Math.max(0, (now - last) / 1000));
      let view: View | undefined;
      let frame: RenderInput = inp;
      if (stripRef.current && isCarousel(inp.template)) {
        const pages = inputPages(inp);
        const totalW = pages * SLIDE_W;
        const wWhole = totalW + WHOLE_PAD;
        const cur = Math.max(0, Math.min(slideRef.current, pages - 1));
        const tCx = camWhole.current ? totalW / 2 : cur * SLIDE_W + SLIDE_W / 2;
        const tLw = Math.log(camWhole.current ? wWhole : stripViewOf().w);
        const k = cam.current;
        // A NaN in the spring (a zero-size box for one frame) would stay for good: start the camera again.
        if (!Number.isFinite(k.cx + k.lw + k.vx + k.vlw)) k.ready = false;
        if (!k.ready || reducedMotion()) {
          k.cx = tCx;
          k.lw = tLw;
          k.vx = k.vlw = 0;
          k.ready = true;
        } else {
          if (drag.current.active) {
            k.cx = drag.current.cx;
            k.vx = 0;
          } else springStep(k, 'cx', 'vx', tCx, dtReal);
          springStep(k, 'lw', 'vlw', tLw, dtReal);
        }
        const w = Math.exp(k.lw);
        const h = (w * c.height) / c.width;
        stripView.x = k.cx - w / 2;
        stripView.w = w;
        stripView.y = (inp.template.seq?.slideH ?? SLIDE_H) / 2 - h / 2;
        stripView.h = h;
        lastView.current.x = stripView.x;
        lastView.current.w = w;
        lastView.current.y = stripView.y;
        lastView.current.h = h;
        view = stripView;
        // How far from the whole strip towards one large slide the camera is.
        const lo = Math.log(stripViewOf().w);
        const hi = Math.log(wWhole);
        const mix = hi - lo > 1e-6 ? (hi - k.lw) / (hi - lo) : 1;
        chrome.k = mix < 0 ? 0 : mix > 1 ? 1 : mix;
        chrome.focus = k.cx;
        chrome.slide = cur;
        chrome.pages = pages;
        chrome.slideH = inp.template.seq?.slideH ?? SLIDE_H;
        chrome.dpr = c.clientWidth ? c.width / c.clientWidth : 1;
        chrome.accent = '#D7FF3D';
        if (frameFrom !== inp) (frameFrom = inp), (frameInput = { ...inp, strip: chrome });
        frame = frameInput;
      } else if (isCarousel(inp.template)) {
        const pages = inputPages(inp);
        let slide = Math.min(slideRef.current, pages - 1);
        if (autoPan) {
          // One slide each PAN_EVERY. A card that was away goes on by one slide, not to wherever the clock has run to.
          const n = Math.floor(Math.max(0, secs - panFrom.current) / PAN_EVERY);
          if (n < panStep) panStep = n;
          else if (n > panStep) {
            // A card that glides over sheets sets off only once they are there.
            let go = !inp.template.seq?.own || t < dur;
            if (!go && calm(inp, now) && !(go = sheetsFor(inp, t, now))) ahead.want = now;
            // While one is short of a sheet no card sets off: a sheet is painted only when nothing glides, and with cards gliding one
            // after another that moment might never come.
            // `last` is this card's frame before, so a slow frame cannot make the mark look old.
            if (go && ahead.want < last) {
              panStep++;
              panFrom.current = secs - panStep * PAN_EVERY;
            }
          }
          slide = panStep % pages;
        }
        const target = slide * SLIDE_W;
        x += (target - x) * (1 - Math.exp(-dtReal * 8));
        if (Math.abs(target - x) < 0.05) x = target;
        if (autoPan && x !== target) ahead.glide = now;
        view = { x, w: SLIDE_W };
      }
      if (!holding) last = now;
      if (autoPan && view && !stripRef.current) {
        // For a cover made from this card (arrive.tsx): it is not on its first slide.
        const off = x > 1 ? '1' : '';
        if ((c.dataset.off ?? '') !== off) c.dataset.off = off;
        let rest = calm(inp, now) && t >= dur && !force && !holding;
        // Taking over from the picture, which is the slide at rest: paint it as a card at rest does, and count it as one.
        if (taking) (rest = true), (calmAt = -CALM_MS);
        if (rest && shownX === x) {
          // At rest: what the next glide needs is painted ahead.
          if (inp.template.seq?.own && x % SLIDE_W === 0) sheetsFor(inp, t, now);
          lastDraw = now;
          raf = requestAnimationFrame(loop);
          return;
        }
        shownX = rest ? x : NaN;
        const g = rest && inp.template.seq?.own ? c.getContext('2d') : null;
        if (g) {
          const w = c.width;
          const from = Math.round((x / SLIDE_W) * w);
          g.setTransform(1, 0, 0, 1, 0, 0);
          g.clearRect(0, 0, w, c.height);
          for (let i = Math.floor(from / w); i * w < from + w; i++) {
            const s = sheet(i, inp, t, now);
            g.drawImage(s, i * w - from, 0);
          }
          drawnStamp = stamp();
          drawnSecs.current = t;
          c.removeAttribute('data-blank');
          lastDraw = now;
          raf = requestAnimationFrame(loop);
          return;
        }
      }
      if (profileRef.current) {
        // A profile is a finished picture, so no intro.
        const tmp = (scratch.current ??= document.createElement('canvas'));
        cropLive.on = true;
        cropLive.now = now;
        ladder.live = flags.ladderPrefetch;
        try {
          renderProfile(c, tmp, inp);
        } finally {
          cropLive.on = false;
          ladder.live = false;
        }
        raf = requestAnimationFrame(loop);
        return;
      }
      if (flags.ladderPrefetch) {
        const key = inp.template.id + ':' + (inp.grid?.layout ?? '');
        if (planned !== inp.photos || plannedW !== c.width || plannedKey !== key) {
          planned = inp.photos;
          plannedW = c.width;
          plannedKey = key;
          planAt = now + 250;
        } else if (planAt && now >= planAt) {
          planAt = 0;
          // Only photos bigger than the canvas can need a shrunk copy; small ones (Home's thumbnails) never do.
          if (inp.photos.some((p) => Math.max(p.w, p.h) > c.width * 1.5)) void planLadder(inp, c.width);
        }
      }
      // When the layout changes, cells glide to their new places instead of jumping.
      const target = inp.grid ? resolveGrid(inp.template, inp.grid) : undefined;
      const glide = target ? tween.current.step(target, now, reducedMotion()) : undefined;
      // The preview eases a crop that changes (faces found, a new pick); saved files never do.
      cropLive.on = true;
      cropLive.now = now;
      const r0 = isNative ? performance.now() : 0;
      ladder.live = flags.ladderPrefetch;
      try {
        frameOf(c, frame, t, view, glide, true);
        if (isNative) noteRender(performance.now() - r0);
      } catch (e) {
        // One bad frame (a photo that was just released, an odd word) must not stop the loop for good: the canvas would stay blank (black)
        // until the editor is reopened. The next frame tries again.
        drawFailed = true;
        if (!failedOnce) console.error('[postique] preview frame failed', e);
        failedOnce = true;
      } finally {
        cropLive.on = false;
        ladder.live = false;
      }
      if (pan.current?.moved) {
        const g2d = c.getContext('2d');
        if (g2d) drawCutOff(g2d, pan.current.slot);
      }
      ringNow(c);
      drawnStamp = stamp();
      drawnSecs.current = t;
      c.removeAttribute('data-blank');
      lastDraw = now;
      if (!holding) raf = requestAnimationFrame(loop);
    }

    /** Puts the outline on the picked photo, from the spots of the frame just drawn. A spot off the picture gets none. */
    const ringNow = (c: HTMLCanvasElement) => {
      const svg = ring.current;
      const slot = ringSlotRef.current;
      if (!svg || slot === undefined) return;
      const k = c.width / (c.clientWidth || c.width || 1);
      // Inside the picture's edge, so a photo that fills the slide still shows its outline.
      const clamp = (v: number, max: number) => Math.round(Math.max(3 * k, Math.min(max - 3 * k, v)));
      let path = '';
      if (!(stripRef.current && camWhole.current)) {
        for (const q of slotQuads(slot)) {
          const xs = q.map((p) => p[0]);
          const ys = q.map((p) => p[1]);
          if (Math.min(c.width, Math.max(...xs)) - Math.max(0, Math.min(...xs)) < 8 * k) continue;
          if (Math.min(c.height, Math.max(...ys)) - Math.max(0, Math.min(...ys)) < 8 * k) continue;
          path += 'M' + q.map(([x, y]) => clamp(x, c.width) + ' ' + clamp(y, c.height)).join('L') + 'Z';
        }
      }
      const el = svg.firstElementChild!;
      if (el.getAttribute('d') === path) return;
      svg.setAttribute('viewBox', `0 0 ${c.width} ${c.height}`);
      el.setAttribute('d', path);
    };

    const begin = (instant: boolean) => {
      if (!alive) return;
      started = true;
      last = performance.now();
      start.current = last - (atRest.current ? inputSeconds(inputRef.current) * 1000 : 0);
      // The first frame is drawn at once (a screen transition captures it); the intro starts once the transition has finished.
      playing = !hold0;
      const first = () => {
        if (!alive || drawnStamp >= 0) return;
        force = true;
        loop(last);
        force = false;
      };
      // A card in view draws now (a screen transition captures it). One off screen draws when it comes into view (never-drawn cards are not held up while scrolling).
      if (visible || !pauseOnScroll) first();
      wrap.current?.classList.add('ready');
      if (instant) wrap.current?.classList.add('instant');
      if (hold0)
        void settled().then(() => {
          if (!alive) return;
          playing = true;
          last = performance.now();
          start.current = last - head * 1000;
        });
    };
    // ---- Taking over from the ready-made picture ----
    let unqueue: (() => void) | undefined;
    let giveUp = 0;
    let fontsAsked = false;
    const leave = () => (unqueue?.(), (unqueue = undefined));
    const picIn = () => !!img && img.complete && img.naturalWidth > 0;
    /*
     * Not every change is announced, and a notice can come a moment before what it announces is done. So a card that waits on screen also
     * looks by itself until it has taken over. Its photos are asked for again then too (engine/samples.ts fetches a failed one at most every
     * 20 s): that covers coming into view, the app coming back and the network returning.
     */
    let again = 0;
    let broken = 0;
    let notBefore = 0;
    const look = () => {
      again = 0;
      const ids = inputRef.current.template.samples;
      if (waits && alive && visible && !document.hidden && samplesLoaded(ids, 'thumb') < ids.length) void loadSamples(ids, 'thumb', true);
      offer();
    };
    /** In line when everything the first frame needs is in; out of line when off screen. Called whenever one of them may have changed. */
    const offer = () => {
      if (!waits || !alive || !visible) return leave();
      again ||= window.setTimeout(look, LOOK_MS);
      if (!picIn()) {
        giveUp ||= window.setTimeout(function late() {
          if (!alive || picIn()) return;
          // Off screen it is not waited on: the clock starts again when the card is back.
          if (!visible) giveUp = 0;
          else if (isScrolling()) giveUp = window.setTimeout(late, 500);
          else failRef.current?.();
        }, POSTER_WAIT);
        return;
      }
      wrap.current?.classList.add('pictured');
      const fonts = fontsPending();
      if (!fontsLoaded || fonts) {
        if (!fontsAsked) {
          fontsAsked = true;
          void Promise.all([fontsReady(), fonts]).then(() => ((fontsAsked = false), offer()));
        }
        return;
      }
      const ids = inputRef.current.template.samples;
      if (samplesLoaded(ids, 'thumb') < ids.length || facesPending()) return;
      if (missed.size && !papersIn(missed)) return;
      // Touching the edge of the screen is not on it (the observer above says it is): looked at again later.
      if (performance.now() < notBefore || !inView()) return leave();
      unqueue ??= queueTakeover(c, paint, take);
    };
    /** The first frame is on the canvas, not yet shown. */
    let painted = false;
    /** The clock runs from the picture's moment, `base` seconds in. */
    const playFrom = (base: number) => {
      const now = performance.now();
      started = true;
      playing = true;
      last = now;
      tickAt = 0;
      gapEma = 0;
      start.current = now - base * 1000;
      panFrom.current = isCarousel(inputRef.current.template) ? base : 0;
      return now;
    };
    const takeAt = () => posterMoment(inputRef.current).t + 0.001;
    /**
     * Paints the picture's own moment while the canvas is still unseen (no `.ready`). True when it painted now; `painted` is then set, unless
     * something was missing from the frame, and the card has left the line.
     */
    const paint = () => {
      if (painted || !waits || !alive || !inView()) return false;
      size();
      missed.clear();
      drawFailed = false;
      const now = playFrom(takeAt());
      taking = force = true;
      try {
        loop(now);
      } finally {
        taking = force = false;
      }
      // The loop is not left running: `take` starts it.
      cancelAnimationFrame(raf);
      raf = 0;
      started = false;
      if (drawFailed || missed.size || facesPending()) {
        // Not the whole picture: the ready-made one stays, and this is tried again when what was missing comes in.
        if (drawFailed) notBefore = performance.now() + BROKEN_MS * ++broken;
        drawnStamp = -1;
        drawnSecs.current = null;
        dropSheets();
        calmKey = [];
        c.setAttribute('data-blank', '');
        leave();
        return true;
      }
      return (painted = true);
    };
    /** Shows the canvas and lets it play on from the picture's moment. */
    const take = () => {
      unqueue = undefined;
      if (!painted) paint();
      if (!waits || !alive || !inView() || !painted) return;
      waits = false;
      playFrom(takeAt());
      // The canvas comes in over the picture, which stays opaque under it: a date or a sharper edge changes softly, nothing dims.
      wrap.current?.classList.add('ready', reducedMotion() ? 'instant' : 'taken');
      // The screen may have been turned or resized since the hidden paint: sizes are not followed while a card waits.
      size();
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const offOffer: (() => void)[] = [];
    if (waits && img) {
      const fail = () => failRef.current?.();
      img.addEventListener('load', offer);
      img.addEventListener('error', fail);
      // A face that came in says so here (design/hindi.ts, redrawn).
      document.fonts?.addEventListener('loadingdone', offer);
      offOffer.push(onSamples(offer), onPaper(offer), () => {
        img.removeEventListener('load', offer);
        img.removeEventListener('error', fail);
        document.fonts?.removeEventListener('loadingdone', offer);
      });
      if (picIn()) wrap.current?.classList.add('pictured');
      // Broken before anyone listened.
      else if (img.complete && img.currentSrc) fail();
    }

    startLadder();
    let offWait: (() => void) | undefined;
    const go = (instant: boolean) => {
      if (!alive) return;
      if (pauseOnScroll && visible) offWait = withPhotos(inputRef.current.template.samples, () => begin(instant));
      else begin(instant);
    };
    if (waits) offer();
    else if (fontsLoaded) go(true);
    else fontsReady().then(() => go(false));
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      sheetsBack(c);
      dropSheets();
      offScroll?.();
      offSamples?.();
      offPaper?.();
      offWait?.();
      leave();
      clearTimeout(again);
      clearTimeout(giveUp);
      offOffer.forEach((off) => off());
      unsized.delete(size);
      mq.removeEventListener?.('change', sizeSeen);
    };
  }, [hold, maxDpr, maxFps, pauseOnScroll, autoPan, strip, !!poster]);

  // ---- Touch: hold to compare, drag to pan the strip, tap to place a photo ----
  const gest = useRef<{ id: number; x: number; y: number; t: number; lastX: number; lastT: number; vx: number; held: boolean; dragging: boolean; far: boolean; timer: number; cx0: number } | null>(null);
  const interactive = !!(onHold || onTapSlot || onMark || strip);
  const pointOf = (e: PointerEvent) => ({ ...toCanvas(e), x: e.clientX, y: e.clientY });
  /** A finger down on the chosen photo starts a drag; a second finger anywhere on the card makes it a pinch. */
  const panDown = (e: PointerEvent<HTMLDivElement>) => {
    const p = pan.current;
    if (p) {
      if (p.at.size < 2) {
        p.at.set(e.pointerId, pointOf(e));
        capture(e.currentTarget, e.pointerId);
      }
      return true;
    }
    if (panSlot === undefined || wholeRef.current && strip) return false;
    const at = pointOf(e);
    const target = panTarget(panSlot, at.px, at.py);
    if (!target) return false;
    pan.current = panOf(panSlot, target, [[e.pointerId, at]]);
    return true;
  };
  const panOf = (slot: number, target: PanGesture['target'], fingers: [number, ReturnType<typeof pointOf>][]): PanGesture => ({
    slot,
    target,
    at: new Map(fingers),
    now: { z: target.z, u: (target.bx + target.bw / 2 - target.x) / target.w, v: (target.by + target.bh / 2 - target.y) / target.h, ...(target.at ? { at: target.at } : {}) },
    moved: false,
    raf: 0,
  });
  /**
   * A second finger after a first that missed the photo (just off a circle or an arch, or on words beside it): both are the photo's
   * when either is on it, or both are within its box. Not once the first is swiping the strip or dragging words.
   */
  const lateInPan = (e: PointerEvent<HTMLDivElement>) => {
    const first = finger.current;
    if (e.isPrimary || !first || first.pointerId === e.pointerId || pan.current || panSlot === undefined || (wholeRef.current && strip)) return false;
    if (gest.current?.dragging || word.current?.on) return false;
    const [a, b] = [pointOf(first), pointOf(e)];
    const on = (p: typeof a, box?: boolean) => panTarget(panSlot, p.px, p.py, box);
    const target = on(a) ?? on(b) ?? (on(a, true) && on(b, true));
    if (!target) return false;
    pan.current = panOf(panSlot, target, [[first.pointerId, a], [e.pointerId, b]]);
    pan.current.two = true;
    for (const id of pan.current.at.keys()) capture(e.currentTarget, id);
    // Whatever the first finger had started is over: no tap, no hold to compare.
    const g = gest.current;
    if (g) clearTimeout(g.timer);
    if (g?.held) cb.current.onHold?.(false);
    gest.current = null;
    word.current = null;
    tap.current = null;
    return true;
  };
  const panMove = (e: PointerEvent<HTMLDivElement>, p: PanGesture) => {
    const from = p.at.get(e.pointerId);
    if (!from) return;
    const at = pointOf(e);
    // A small wobble is still a tap.
    if (!p.moved && p.at.size === 1 && Math.hypot(at.x - from.x, at.y - from.y) < 6) return;
    if (!p.moved) {
      p.moved = true;
      capture(e.currentTarget, e.pointerId);
      onPanning?.(true);
    }
    const was = pinchOf(p);
    p.at.set(e.pointerId, at);
    panStep(p, was, pinchOf(p));
    // One update per frame, however fast the finger reports.
    if (!p.raf)
      p.raf = requestAnimationFrame(() => {
        p.raf = 0;
        onPan?.(p.slot, p.now);
      });
  };
  /** True when the lifted finger belonged to a drag that moved: it is not a tap then. */
  const panUp = (e: PointerEvent<HTMLDivElement>, p: PanGesture) => {
    p.at.delete(e.pointerId);
    if (p.at.size) return true;
    pan.current = null;
    if (!p.moved) return false;
    cancelAnimationFrame(p.raf);
    onPan?.(p.slot, e.type === 'pointercancel' ? null : p.now);
    onPanning?.(false);
    return true;
  };
  const tap = useRef<{ px: number; py: number } | null>(null);

  /** Pointer position in canvas pixels, for the hit test. */
  const toCanvas = (e: PointerEvent) => {
    const c = ref.current!;
    const r = c.getBoundingClientRect();
    return { px: ((e.clientX - r.left) * c.width) / (r.width || 1), py: ((e.clientY - r.top) * c.height) / (r.height || 1) };
  };

  const wordMove = (e: PointerEvent<HTMLDivElement>, w: NonNullable<typeof word.current>): void => {
    w.dx = (e.clientX - w.x) * w.k;
    w.dy = (e.clientY - w.y) * w.k;
    if (!w.on) {
      // Words that stay on their shape say so; the finger is the strip's then.
      if (strip && w.drag.locked) {
        word.current = null;
        w.drag.start();
        return move(e);
      }
      // From here the words follow the finger, and holding to compare is off.
      const g = gest.current;
      gest.current = null;
      if (g) clearTimeout(g.timer);
      if (g?.held) cb.current.onHold?.(false);
      if (!w.drag.start()) return void (word.current = null);
      w.on = true;
      capture(e.currentTarget, e.pointerId);
    }
    // One update per frame, however fast the finger reports.
    w.raf ||= requestAnimationFrame(() => {
      w.raf = 0;
      if (word.current === w) w.drag.move(w.dx, w.dy);
    });
  };
  const wordUp = (e: PointerEvent<HTMLDivElement>, w: NonNullable<typeof word.current>) => {
    cancelAnimationFrame(w.raf);
    const keep = e.type !== 'pointercancel';
    try {
      if (keep) w.drag.move((e.clientX - w.x) * w.k, (e.clientY - w.y) * w.k);
    } finally {
      w.drag.end(keep);
    }
  };

  /** The part of the frame that is on screen, in design units: on a strip what the camera shows. */
  const seen = () => {
    const { template, grid } = inputRef.current;
    const v = lastView.current;
    if (strip) return { x: v.x, y: v.y ?? 0, w: v.w, h: v.h ?? template.seq?.slideH ?? SLIDE_H };
    return { x: 0, y: 0, ...frameSize(template, grid?.layout) };
  };
  /** A point on the picture in design units (a strip: of the whole strip). */
  const toUnits = (e: PointerEvent) => {
    const c = ref.current!;
    const { px, py } = toCanvas(e);
    const v = seen();
    return { x: v.x + (px / (c.width || 1)) * v.w, y: v.y + (py / (c.height || 1)) * v.h };
  };
  const apart = (p: NonNullable<typeof pinch.current>) => {
    const [a, b] = [...p.at.values()];
    return Math.max(24, Math.hypot(a.x - b.x, a.y - b.y));
  };
  const lineOf = (p: NonNullable<typeof pinch.current>) => {
    const [a, b] = [...p.at.values()];
    return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  };
  /** Whatever the first finger was doing is over: a second one made it a pinch. */
  const dropFirst = () => {
    if (word.current) cancelAnimationFrame(word.current.raf);
    word.current = null;
    tap.current = null;
    const g = gest.current;
    gest.current = null;
    drag.current.active = false;
    if (g) clearTimeout(g.timer);
    if (g?.held) cb.current.onHold?.(false);
  };
  const pinchDown = (e: PointerEvent<HTMLElement>, handle = false) => {
    const one = finger.current;
    if (!one || !words || pan.current || one.pointerId === e.pointerId) return false;
    const on = words.pinch(toUnits(one), toUnits(e), handle || onHandle.current);
    if (on) {
      dropFirst();
      pinch.current = { at: new Map([one, e].map((f) => [f.pointerId, { x: f.clientX, y: f.clientY }])), from: 0, by: 1, sized: false, line: 0, way: 0, round: false, turn: 0, raf: 0, words: on };
      pinch.current.from = apart(pinch.current);
      pinch.current.line = lineOf(pinch.current);
      // both to the picture, also a finger that started on a handle
      for (const id of pinch.current.at.keys()) capture(wrap.current, id);
      return true;
    }
    return false;
  };
  const pinchMove = (e: PointerEvent<HTMLDivElement>, p: NonNullable<typeof pinch.current>) => {
    if (!p.at.has(e.pointerId)) return;
    p.at.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const now = apart(p);
    const line = lineOf(p);
    // the short way round, added up: more than half a turn is fine
    p.way += ((((line - p.line) % 360) + 540) % 360) - 180;
    p.line = line;
    // Two resting fingers change nothing; from here the size grows from what it is. The one they began with has it easier: a pinch
    // seldom keeps its line, nor a turn its distance.
    if (!p.sized && Math.abs(now - p.from) >= (p.round ? 24 : 6)) {
      p.sized = true;
      p.from = now;
    }
    if (!p.round && Math.abs(p.way) >= (p.sized ? 15 : 8)) {
      p.round = true;
      p.way = 0;
    }
    if (!p.sized && !p.round) return;
    if (p.sized) p.by = now / p.from;
    if (p.round) p.turn = p.way;
    p.raf ||= requestAnimationFrame(() => {
      p.raf = 0;
      if (pinch.current === p) p.words.move(p.by, p.turn);
    });
  };
  const pinchUp = (e: PointerEvent<HTMLDivElement>, p: NonNullable<typeof pinch.current>) => {
    if (!p.at.has(e.pointerId)) return;
    pinch.current = null;
    finger.current = null;
    cancelAnimationFrame(p.raf);
    const keep = e.type !== 'pointercancel';
    try {
      if (keep && (p.sized || p.round)) p.words.move(p.by, p.turn);
    } finally {
      p.words.end(keep);
    }
  };

  /**
   * Ends whatever is open as cancelled: the draft stays as it was before it. Every ref is cleared first, so nothing is left for the
   * next finger even if an `end` throws.
   */
  const finish = () => {
    const [p, z, w, g] = [pinch.current, pan.current, word.current, gest.current];
    pinch.current = pan.current = word.current = gest.current = finger.current = null;
    drag.current.active = false;
    if (g) clearTimeout(g.timer);
    if (g?.held) cb.current.onHold?.(false);
    if (g?.dragging) {
      // The strip is back on its slide at once: a swipe that began part-way would add the two drags up.
      cam.current.cx = Math.max(0, Math.min(slideRef.current, inputPages(inputRef.current) - 1)) * SLIDE_W + SLIDE_W / 2;
      cam.current.vx = 0;
    }
    if (p) {
      cancelAnimationFrame(p.raf);
      p.words.end(false);
    }
    if (z) cancelAnimationFrame(z.raf);
    if (z?.moved) {
      onPan?.(z.slot, null);
      onPanning?.(false);
    }
    if (w) cancelAnimationFrame(w.raf);
    if (w?.on) w.drag.end(false);
  };
  useAbandon(finish);
  /** A finger's capture taken away with no `up`. (A touch moving from the canvas to this element bubbles up here too: not a loss.) */
  const lostCapture = (e: PointerEvent<HTMLDivElement>) => {
    const id = e.pointerId;
    if (e.target !== e.currentTarget) return;
    if (pinch.current?.at.has(id) || pan.current?.at.has(id) || word.current?.id === id || gest.current?.id === id) finish();
  };

  // A finger on a handle of the selected words (the handles lie over the picture, not in it).
  useImperativeHandle(words?.hand, () => ({
    down: (e) => {
      if (pinch.current) return false;
      if (!e.isPrimary) return pinchDown(e, true);
      finger.current = e;
      onHandle.current = true;
      return false;
    },
    up: (id) => void (finger.current?.pointerId === id && (finger.current = null)),
  }));

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button > 0 || profileRef.current) return;
    if (pinch.current) return;
    if (e.isPrimary) (finger.current = e), (onHandle.current = false);
    else if (pinchDown(e) || (!words?.still && lateInPan(e))) return;
    // Any other second finger while the first is busy does nothing.
    if (!e.isPrimary && (word.current || gest.current)) return;
    tap.current = null;
    word.current = null;
    // A finger on the picked photo is the photo's, also where words lie over it (a tap still picks the words).
    if (!words?.still && panDown(e)) {
      gest.current = null;
      return;
    }
    if (words) {
      const c = ref.current!;
      const at = toUnits(e);
      const drag = words.press(at.x, at.y);
      if (drag) word.current = { id: e.pointerId, x: e.clientX, y: e.clientY, k: seen().w / (c.getBoundingClientRect().width || 1), dx: 0, dy: 0, on: false, raf: 0, drag };
    }
    const g = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, lastX: e.clientX, lastT: e.timeStamp, vx: 0, held: false, dragging: false, far: false, timer: 0, cx0: cam.current.cx };
    if (!stillRef.current) g.timer = window.setTimeout(() => {
      if (gest.current === g && !g.dragging) {
        g.held = true;
        cb.current.onHold?.(true);
      }
    }, 160);
    gest.current = g;
  };
  const move = (e: PointerEvent<HTMLDivElement>): void => {
    if (pinch.current) return pinchMove(e, pinch.current);
    if (finger.current?.pointerId === e.pointerId) finger.current = e;
    if (pan.current) return panMove(e, pan.current);
    const w = word.current;
    if (w) {
      if (w.id !== e.pointerId) return;
      if (w.on || Math.hypot(e.clientX - w.x, e.clientY - w.y) > 9) return wordMove(e, w);
    }
    const g = gest.current;
    if (g?.id !== e.pointerId) return;
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    if (!g.far && (Math.abs(dx) > 9 || Math.abs(dy) > 9)) g.far = true;
    if (strip && !wholeRef.current && !g.dragging && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      // From here the strip follows the finger, and holding to compare is off.
      g.dragging = true;
      // Capturing only now keeps a plain tap free to open a file picker.
      capture(e.currentTarget, e.pointerId);
      clearTimeout(g.timer);
      if (g.held) {
        g.held = false;
        cb.current.onHold?.(false);
      }
      drag.current.active = true;
      words?.onStrip?.();
      g.cx0 = cam.current.cx;
    }
    if (g.dragging) {
      const r = ref.current!.getBoundingClientRect();
      const unitsPerPx = lastView.current.w / (r.width || 1);
      const pages = inputPages(inputRef.current);
      const lo = SLIDE_W / 2;
      const hi = pages * SLIDE_W - SLIDE_W / 2;
      let cx = g.cx0 - dx * unitsPerPx;
      // A little resistance past the first and last slide.
      if (cx < lo) cx = lo - (lo - cx) * 0.35;
      else if (cx > hi) cx = hi + (cx - hi) * 0.35;
      drag.current.cx = cx;
      // The finger's own time, not the app's: while the app is drawing, a whole flick arrives at once and late.
      const now = e.timeStamp;
      const dt = Math.max(1, now - g.lastT);
      g.vx = g.vx * 0.6 + ((-(e.clientX - g.lastX) * unitsPerPx) / dt) * 1000 * 0.4;
      g.lastX = e.clientX;
      g.lastT = now;
    }
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    if (pinch.current) return pinchUp(e, pinch.current);
    if (finger.current?.pointerId === e.pointerId) finger.current = null;
    const p = pan.current;
    if (p) {
      const one = p.at.size === 1 && !p.two;
      if (!panUp(e, p) && one && e.type !== 'pointercancel') {
        const { px, py } = toCanvas(e);
        tap.current = { px, py };
      }
      return;
    }
    const w = word.current;
    if (w) {
      if (w.id !== e.pointerId) return;
      word.current = null;
      if (w.on) return wordUp(e, w);
    }
    const g = gest.current;
    if (g?.id !== e.pointerId) return;
    gest.current = null;
    clearTimeout(g.timer);
    if (g.held) cb.current.onHold?.(false);
    if (g.dragging) {
      drag.current.active = false;
      const pages = inputPages(inputRef.current);
      const cam0 = cam.current;
      // Snap to the nearest slide, leaning the way the finger was flicking.
      const lean = Math.max(-SLIDE_W * 0.6, Math.min(SLIDE_W * 0.6, g.vx * 0.12));
      // Counted from the slide the post is on, not from where the strip is: it may still be on its way there from the last swipe.
      const from = slideRef.current;
      // The browser took the finger for its own scroll: the place it gives is empty (0, 0), and the slide stays.
      const cut = e.type === 'pointercancel';
      const gone = (-(e.clientX - g.x) * lastView.current.w) / (ref.current!.getBoundingClientRect().width || 1) / SLIDE_W;
      let to = cut ? from : Math.round(from + gone + lean / SLIDE_W);
      // A flick, or a drag of a third, that still goes its way when the finger lifts is a swipe, however little the app saw of it.
      const flick = e.timeStamp - g.t < FLICK_MS && Math.abs(e.clientX - g.x) > FLICK_PX;
      if (to === from && !cut && g.vx * gone >= 0 && (flick || (Math.abs(gone) > 1 / 3 && Math.abs(g.vx) > REST_SPEED * SLIDE_W))) to += Math.sign(gone);
      const idx = Math.max(0, Math.min(pages - 1, to));
      cam0.cx = drag.current.cx;
      cam0.vx = cut ? 0 : g.vx;
      cb.current.onSlide?.(idx);
      return;
    }
    if (g.held || g.far || e.type === 'pointercancel') return;
    // A tap.
    const { px, py } = toCanvas(e);
    tap.current = { px, py };
  };
  // The tap is acted on at `click`, which follows the same gesture: browsers only open a file picker from a click.
  const click = () => {
    const t = tap.current;
    tap.current = null;
    if (!t) return;
    const { px, py } = t;
    // A tap on an amber dot opens its note instead of the photo picker.
    const mk = markAt(px, py);
    if (mk >= 0) {
      cb.current.onMark?.(mk);
      return;
    }
    hitSlot(px, py);
    const slot = hit.slot;
    const empty = hit.empty;
    // The words hit-test runs a dry render, which rewrites the photo spots it just found: read them first.
    if (cb.current.onTapAt && !(strip && wholeRef.current)) {
      const c = ref.current!;
      const fx = px / (c.width || 1);
      const fy = py / (c.height || 1);
      const v = lastView.current;
      const fsz = strip ? stripViewOf(inputRef.current.template.seq?.slideH) : frameSize(inputRef.current.template, inputRef.current.grid?.layout);
      const ux = strip ? v.x + fx * v.w : fx * fsz.w;
      const uy = strip ? (v.y ?? 0) + fy * (v.h ?? (inputRef.current.template.seq?.slideH ?? SLIDE_H)) : fy * fsz.h;
      if (cb.current.onTapAt(ux, uy)) return;
    }
    if (strip && wholeRef.current) {
      if (slot >= 0 && empty) {
        cb.current.onTapSlot?.(slot, true);
        return;
      }
      const v = lastView.current;
      const dx = v.x + (px / (ref.current!.width || 1)) * v.w;
      const pages = inputPages(inputRef.current);
      cb.current.onZoom?.(Math.max(0, Math.min(pages - 1, Math.floor(dx / SLIDE_W))));
      return;
    }
    // -1: a tap on no photo, which lets a picked one go.
    cb.current.onTapSlot?.(slot, empty);
  };

  const fs = strip
    ? compact
      ? wholeBox(inputPages(input), boxW, input.template.seq?.slideH ?? SLIDE_H)
      : stripViewOf(input.template.seq?.slideH)
    : profile
      ? PROFILE_SIZE
      : frameSize(input.template, input.grid?.layout);
  const style: CSSProperties = { aspectRatio: `${fs.w} / ${fs.h}`, viewTransitionName: vtName } as CSSProperties;
  if (interactive) style.touchAction = panSlot !== undefined || (words && (!strip || words.still)) ? 'none' : strip ? 'pan-y' : 'manipulation';
  return (
    <div
      ref={wrap}
      className={'live' + (strip ? ' strip-live' : '') + (className ? ' ' + className : '')}
      style={style}
      {...(interactive ? { onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up, onLostPointerCapture: lostCapture, onClick: click } : {})}
    >
      {poster && <img ref={pic} className="poster" src={poster} alt="" aria-hidden decoding="async" loading="lazy" draggable={false} />}
      <canvas ref={ref} />
      <canvas ref={ghost} className="ghost" aria-hidden />
      {ringSlot !== undefined && (
        <svg ref={ring} className="pick-ring" preserveAspectRatio="none" aria-hidden>
          <path />
        </svg>
      )}
    </div>
  );
}
