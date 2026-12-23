/*
 * Ek Dor / एक डोर: the kite Reel (season 1, W-B; D-061). A beat template with a travelling object.
 * Concept: one kite, one string, one day. The kite glides along a rooftop skyline from dawn to dusk; its string draws a line and five photos
 * unroll from it, hang on two threads, swing once and settle. The camera follows the kite on a spring (the kite leads, the camera catches
 * up, each photo rests centred with a small push in); the finale pulls back to the whole day strung across the sky, with a Devanagari line.
 * Design source: scout/2026-12 docs/team/mockups/scout-2026-12-r5 (travel-kite.*), re-laid for the Reels bands (captions sit above y 494).
 *
 * Timing (all from the beat plan, see travel.ts): an intro of 2 beats (the kite rises in), then five stations, one photo each, landing on
 * the beat, then a pull-back that always lasts about 2 s. A station gets about (free beats / 5) beats: 1 glide, the rest hover (2 at 3 beats).
 * `noCuts`: there is no cut, no end card and so no transition point; hits of a song are ignored.
 * Drawing: no panorama bitmap. Each frame paints only what is in view: a sky sprite, roofs (Path2D chunks in world units), the string, one or
 * two prints (more in the pull-back), the kite. The camera is precomputed per plan (travel.ts) and read at the frame, so draw() is a pure
 * function of the frame.
 * Scale: print 336 × 440 units at rest; captions 17 italic · times 9 mono · the closing line 38, all above the Reels bottom band.
 */
import { clamp, cover, easeInOut, easeOut, ellipsize, fitFont, grain, spaced, wrap } from '../../engine/draw';
import { cropFor } from '../../engine/crop';
import { keepCovers } from '../../engine/luma';
import { probe } from '../../engine/probe';
import { ladder } from '../../engine/resize';
import { hprog, paintText } from '../../engine/text';
import { REELS_CX, REELS_W } from '../../engine/beat/safe';
import { FPS, type BeatTiming } from '../../engine/beat/types';
import type { Img, Template } from '../../engine/types';
import { MONO, SERIF, f } from '../fonts';
import { seeded as rng, TAU } from '../wave0/kit';
import { beatSec, cached, layer, lerp, makePath, makeProgress, mix, ramp, rgba, sample, springTrack, sprite, swing, visibleX, type Key, type Pt, type TPath, type View } from './travel';

const W = 360;
const H = 640;

// ---- the world (design units; x runs from dawn on the left to dusk on the right) ---------------------------------------------------------
const STATIONS = 5;
const X0 = 190;
const PITCH_X = 370;
/** Height of the string at a station, and of a print under it. */
const TY = 58;
const THREAD = 8;
/** The two threads hang this far either side of the print's middle. */
const HANG = 83;
const PRINT_TOP = TY + THREAD;
const MAT = 5;
const MAT_TOP = 6;
const PW = 326;
const PH = 380;
const SILL = 48;
const FW = PW + 2 * MAT;
const FH = MAT_TOP + PH + SILL;
/** The push in at rest, and how far ahead of the print the kite is when it lands, and the camera's lead. */
const DK = 0.06;
const POP_LEAD = 70;
const LEAD = 80;
/** The kite is never more than this far (design units) ahead of the camera's middle: it stays inside the frame with a wide margin. */
const MAX_AHEAD = 88;
const DRIFT = 14;
/** Kite size: 1 is the mockup's (62 units tall with its tail); it flies over the sky strip and the top of the print. */
const KITE_S = 1.05;
const WORLD_W = 1950;
const HOR = 520;
const stationX = (i: number) => X0 + i * PITCH_X;

/** Where the screen puts things at rest (the world is scaled DK around the middle): used to anchor the captions. */
const scr = (wy: number) => H / 2 + (wy - H / 2) * (1 + DK);
const SILL_TOP = PRINT_TOP + MAT_TOP + PH;
const TIME_Y = scr(SILL_TOP + 12);
const CAP_Y = scr(SILL_TOP + 28);
const TEXT_X = 22;
const TEXT_W = 268;

/** The pull-back: the view that shows the whole string. */
const END_S = (W * 0.92) / (stationX(STATIONS - 1) - stationX(0) + FW);
const END_CX = (stationX(0) + stationX(STATIONS - 1)) / 2;
const END_CY = -50;

// ---- sky, ink and roofs (built once, never per photo) ------------------------------------------------------------------------------------
const SKY_TOP: [number, string][] = [[0, '#E6C2BD'], [0.22, '#CADDE8'], [0.55, '#BED6E6'], [0.7, '#C9B8C0'], [0.82, '#B98A8C'], [0.92, '#6A4F6E'], [1, '#2B2A54']];
const SKY_HOR: [number, string][] = [[0, '#F8DCC4'], [0.22, '#F3EEE4'], [0.55, '#EEF0EA'], [0.8, '#F4C08C'], [1, '#E8875A']];
const INK_NEAR: [number, string][] = [[0, '#4A2F44'], [0.5, '#5A4A55'], [0.82, '#3E2D44'], [1, '#1C1A31']];
const INK_FAR: [number, string][] = [[0, '#C9A2A4'], [0.5, '#AFAAB0'], [1, '#6B5475']];
const SKY_X0 = -700;
const SKY_X1 = 2600;

let skyTex: HTMLCanvasElement | null = null;
/** The sky as a 256 × 40 picture (colour along the world, top to horizon down), stretched over the view: one drawImage a frame. */
function sky() {
  return (skyTex ??= sprite(256, 40, (g) => {
    for (let c = 0; c < 256; c++) {
      const u = (SKY_X0 + ((c + 0.5) / 256) * (SKY_X1 - SKY_X0)) / WORLD_W;
      const gr = g.createLinearGradient(0, 0, 0, 40);
      gr.addColorStop(0, ramp(SKY_TOP, u));
      gr.addColorStop(1, ramp(SKY_HOR, u));
      g.fillStyle = gr;
      g.fillRect(c, 0, 1, 40);
    }
  }));
}
const glows = new Map<string, HTMLCanvasElement>();
/** A soft sun: glow and disc on a 64 px sprite. */
function sun(c: string) {
  let s = glows.get(c);
  if (!s) {
    s = sprite(64, 64, (g) => {
      const gr = g.createRadialGradient(32, 32, 7, 32, 32, 32);
      gr.addColorStop(0, rgba(c, 0.42));
      gr.addColorStop(1, rgba(c, 0));
      g.fillStyle = gr;
      g.fillRect(0, 0, 64, 64);
      g.fillStyle = c;
      g.beginPath();
      g.arc(32, 32, 8, 0, TAU);
      g.fill();
    });
    glows.set(c, s);
  }
  return s;
}

const stopsCache = new Map<object, string[]>();
/** The nine colours of an ink ramp across the world, worked out once. */
function inkStops(ink: [number, string][]) {
  let c = stopsCache.get(ink);
  if (!c) stopsCache.set(ink, (c = Array.from({ length: 9 }, (_, k) => ramp(ink, (SKY_X0 + (k / 8) * (SKY_X1 - SKY_X0)) / WORLD_W))));
  return c;
}

type Chunk = { x0: number; x1: number; path: Path2D };
/**
 * A row of rooftops as chunks of Path2D in world units (water tanks, chhatris, antennas, stair rooms, jaali posts); drawing takes the chunks
 * in view. Heights and widths follow the mockup's, divided by 3.
 */
function roofs(seed: number, x0: number, x1: number, base: number, hmin: number, hmax: number, gaps: boolean): Chunk[] {
  const R = rng(seed);
  const out: Chunk[] = [];
  let x = x0;
  let cur: Chunk | null = null;
  while (x < x1) {
    const w = 37 + R() * 77;
    const top = base - (hmin + R() * (hmax - hmin));
    const [a, b, c, d] = [R(), R(), R(), R()];
    if (!cur || x - cur.x0 > 260) {
      cur = { x0: x, x1: x, path: new Path2D() };
      out.push(cur);
    }
    const p = cur.path;
    p.rect(x, top, w, base + 6 - top);
    p.rect(x - 2, top - 4.7, w + 4, 4.7);
    if (a < 0.32) {
      const tx = x + w * (0.2 + b * 0.5);
      p.rect(tx, top - 26, 19, 15);
      p.rect(tx + 2, top - 11, 1.3, 11);
      p.rect(tx + 16, top - 11, 1.3, 11);
      p.ellipse(tx + 9.7, top - 26, 9.7, 2.3, 0, 0, TAU);
    } else if (a < 0.5) {
      const cx = x + w * (0.3 + b * 0.4);
      p.rect(cx - 12, top - 23, 2, 23);
      p.rect(cx + 10, top - 23, 2, 23);
      p.rect(cx - 14.7, top - 26.7, 29.3, 4);
      p.moveTo(cx + 12, top - 26.7);
      p.arc(cx, top - 26.7, 12, 0, Math.PI, true);
      p.rect(cx - 0.7, top - 45.3, 1.3, 7.3);
    } else if (a < 0.66) {
      const ax = x + w * (0.25 + b * 0.5);
      p.rect(ax, top - 50, 1, 50);
      p.rect(ax - 10, top - 43.3, 21, 1);
      p.rect(ax - 6.7, top - 36, 14.3, 1);
    } else if (a < 0.8) p.rect(x + w * 0.15, top - 15.3, w * 0.35, 15.3);
    if (c < 0.5) for (let i = 0; i < Math.floor(w / 8.7); i++) p.rect(x + 2 + i * 8.7, top - 10, 2.7, 5.3);
    cur.x1 = x + w + 4;
    x += w + (gaps && d < 0.25 ? 7 + R() * 13 : -0.7);
  }
  return out;
}
let FAR: Chunk[] | null = null;
let NEAR: Chunk[] | null = null;
const farRoofs = () => (FAR ??= roofs(5, -520, 2500, HOR, 20, 87, true));
const NEAR_BASE = 640;
const nearRoofs = () => (NEAR ??= roofs(23, -520, 2500, NEAR_BASE, 50, 100, false));

/** Far kites (parallax 0.22): [x, y, size, colour a, colour b], fixed. */
const FAR_KITES: [number, number, number, string, string][] = (() => {
  const R = rng(11);
  return Array.from({ length: 16 }, () => {
    const c = R();
    const x = -60 + R() * 760;
    return [x, 50 + R() * 240, 5 + R() * 7, c < 0.33 ? '#D9824F' : c < 0.66 ? '#B85566' : '#5E7E9A', c < 0.5 ? '#8E3B4A' : '#C9873C'] as [number, number, number, string, string];
  });
})();

// ---- the path of the kite ----------------------------------------------------------------------------------------------------------------
let PATH: TPath | null = null;
function path(): TPath {
  if (PATH) return PATH;
  const pts: Pt[] = [[60, 300], [70, 170]];
  for (let i = 0; i < STATIONS; i++) {
    const x = stationX(i);
    pts.push([x - 100, TY], [x, TY], [x + 100, TY]);
    if (i < STATIONS - 1) pts.push([x + PITCH_X / 2, TY + (i % 2 ? -6 : 6)]);
  }
  const xe = stationX(STATIONS - 1) + 100;
  pts.push([xe + 90, 30], [xe + 70, -90], [xe + 10, -280], [xe - 10, -520]);
  return (PATH = makePath(pts));
}

type Stop = {
  x: number;
  /** Beat position of the landing, and when the print lands / the kite leaves (seconds). */
  b: number;
  tL: number;
  tRest: number;
  d: number;
  peg: [number, number];
};
type Scene = {
  T: number;
  stops: Stop[];
  cam: Float32Array;
  prog: (t: number) => number;
  /** Pull-back: starts at tP, the view is moving for zd seconds, the closing words come at tText. */
  tP: number;
  zd: number;
  tText: number;
};

/** The whole show worked out from a plan: station beats, the kite's progress along its path, the spring camera (240 Hz). */
const scene = cached((timing: BeatTiming): Scene => {
  const P = path();
  const nb = timing.beatFrames.length - 1;
  const T = timing.frames / FPS;
  // One beat of intro (photo 1 lands on beat 1) and a two-beat pull-back: every other beat is a station's.
  const intro = 1;
  const pull = nb >= 5 ? 2 : 1;
  const free = Math.max(1, nb - intro - pull);
  const pitch = free / STATIONS;
  // Landings sit on beats from 4 beats a station, on half beats from 1.25; below that the show is evenly spaced (a very slow song).
  const unit = pitch >= 4 ? 1 : pitch >= 1.25 ? 0.5 : 0;
  const tP = beatSec(timing, nb - pull);
  const bs: number[] = [];
  for (let i = 0; i < STATIONS; i++) bs.push(intro + (unit ? unit * Math.round((i * pitch) / unit) : i * pitch));
  let from = 0;
  const stops: Stop[] = bs.map((b, i) => {
    const x = stationX(i);
    const tL = beatSec(timing, b);
    const last = i + 1 === STATIONS;
    const gapSec = (last ? tP : beatSec(timing, bs[i + 1])) - tL;
    // Hovering has priority: the glide to the next station takes 30% of the gap (0.3 to 1 s); the last station rests until the pull-back.
    const tRest = last ? tP : tL + gapSec - Math.min(1, Math.max(0.3, 0.3 * gapSec));
    const d = P.dAtX(x + POP_LEAD, from);
    from = d;
    return { x, b, tL, tRest, d, peg: [P.yAtX(x - HANG), P.yAtX(x + HANG)] };
  });
  const keys: Key[] = [[0, 0, 0.8]];
  for (const s of stops) keys.push([s.tL, s.d, 0.15], [s.tRest, s.d + DRIFT, 0.15]);
  keys.push([T, P.len - 13, 0.5]);
  const prog = makeProgress(keys);
  const objX = (t: number) => P.at(prog(t)).x;
  const w = 14;
  const lastX = stops[STATIONS - 1].x;
  // The camera follows the kite between stations but HOLDS on a station's x for its whole rest, so the print is settled and centred.
  const cam = springTrack(T, w, W / 2, (t) => {
    for (const s of stops) if (t >= s.tL - 0.05 && t <= s.tRest) return s.x;
    return clamp(objX(t) - LEAD + (0.45 * 2 * (objX(t + 0.02) - objX(t - 0.02))) / 0.04 / w, W / 2, lastX + 30);
  }, (t) => objX(t) - MAX_AHEAD);
  const zd = Math.min(1, (T - tP) * 0.55);
  return { T, stops, cam, prog, tP, zd, tText: tP + zd * 0.4 };
});

/** Where the camera looks at time t: on the spring, a push in around each landing, and the pull-back at the end. */
function viewAt(sc: Scene, t: number): View & { e: number } {
  const cx = sample(sc.cam, t);
  let a = 0;
  for (const s of sc.stops) {
    const u = t - s.tL;
    const rest = s.tRest - s.tL;
    let b = 0;
    if (u > -0.12 && u < rest + 0.45) b = u < 0.3 ? easeInOut((u + 0.12) / 0.42) : u < rest ? 1 : 1 - easeInOut((u - rest) / 0.45);
    if (b > a) a = b;
  }
  const s0 = 1 + DK * a;
  if (t < sc.tP) return { cx, cy: H / 2, s: s0, e: 0 };
  const e = easeInOut((t - sc.tP) / sc.zd);
  return { cx: lerp(cx, END_CX, e), cy: lerp(H / 2, END_CY, e), s: Math.exp(lerp(Math.log(s0), Math.log(END_S), e)), e };
}

// ---- drawing -----------------------------------------------------------------------------------------------------------------------------
/** A kite at (x, y), tilted by `a`, scaled by `sc`: paper in two colours with a lit corner, a spine and a bow, and a tail. */
function drawKite(ctx: CanvasRenderingContext2D, x: number, y: number, a: number, sc: number, c1: string, c2: string, c3: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.scale(sc, sc);
  const w = 22;
  const t = 30.7;
  const b = 24.7;
  ctx.beginPath();
  ctx.moveTo(0, -t);
  ctx.lineTo(w, 0);
  ctx.lineTo(0, b);
  ctx.lineTo(-w, 0);
  ctx.closePath();
  ctx.save();
  ctx.clip();
  ctx.globalAlpha *= 0.92;
  ctx.fillStyle = c2;
  ctx.fillRect(-w, -t, 2 * w, t + b);
  ctx.fillStyle = c1;
  ctx.fillRect(-w, -t, w, t + b);
  ctx.fillStyle = c3;
  ctx.beginPath();
  ctx.moveTo(0, -t);
  ctx.lineTo(w * 0.42, -t * 0.58);
  ctx.lineTo(-w * 0.42, -t * 0.58);
  ctx.fill();
  ctx.globalAlpha *= 0.2;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(0, -t);
  ctx.lineTo(w, 0);
  ctx.lineTo(0, 0);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(70,40,30,.38)';
  ctx.lineWidth = 0.45;
  ctx.beginPath();
  ctx.moveTo(0, -t + 0.7);
  ctx.lineTo(0, b - 0.7);
  ctx.moveTo(-w + 1, 0);
  ctx.quadraticCurveTo(0, -t * 0.6, w - 1, 0);
  ctx.stroke();
  ctx.fillStyle = c3;
  ctx.beginPath();
  ctx.moveTo(0, b - 1.3);
  ctx.lineTo(4, b + 6.7);
  ctx.lineTo(-4, b + 6.7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * From this scale down (the pull-back) a print is drawn from a small picture of itself, mat and photo, made once per photo at the pixels it is
 * wanted at. The engine's own shrinking ladder steps through about a dozen sizes per photo as the view zooms out, and that costs more than
 * the rest of the frame; one sprite per photo costs one drawImage. Remade if the photo, the screen's pixel scale or the face crop changes.
 */
const SWITCH = 0.9;
type Sprite = { k: number; fx: number; fy: number; c: HTMLCanvasElement };
const sprites = new WeakMap<object, Sprite>();
function printSprite(img: Img, base: number): HTMLCanvasElement | null {
  if (img.ph || ladder.rec || probe.on) return null;
  // A fixed step of the pixel scale, so the same canvas always picks the same sprite whatever frames came before.
  const k = Math.min(2, Math.max(0.5, Math.ceil(base * SWITCH * 4) / 4));
  const sc = Math.max(PW / img.w, PH / img.h);
  const crop = cropFor(img, img.w * sc, img.h * sc, PW, PH, 0.45);
  let sp = sprites.get(img.el as object);
  if (!sp || sp.k !== k || Math.abs(sp.fx - crop.fx) > 0.002 || Math.abs(sp.fy - crop.fy) > 0.002) {
    const c = sprite(Math.ceil(FW * k), Math.ceil(FH * k), (g) => {
      g.scale(k, k);
      g.imageSmoothingQuality = 'high';
      g.fillStyle = '#F7F1E6';
      g.fillRect(0, 0, FW, FH);
      g.beginPath();
      g.rect(MAT, MAT_TOP, PW, PH);
      g.clip();
      keepCovers(() => cover(g, img, MAT, MAT_TOP, PW, PH, 1, 0.45));
    });
    sprites.set(img.el as object, (sp = { k, fx: crop.fx, fy: crop.fy, c }));
  }
  return sp.c;
}

/** One print on its two threads: it unrolls from the string, swings once and settles. Mat, photo; no caption (the caption is the screen's). */
function drawPrint(ctx: CanvasRenderingContext2D, s: Stop, img: Img | undefined, t: number, small: number) {
  const dt = t - s.tL + 0.1;
  if (dt <= 0) return;
  const u = easeOut(dt / 0.36);
  const hv = Math.max(1, FH * u);
  const ang = swing(dt, 0.035, 9, 5.5);
  const c = Math.cos(ang);
  const sn = Math.sin(ang);
  ctx.strokeStyle = 'rgba(60,35,40,.75)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  [-HANG, HANG].forEach((dx, k) => {
    ctx.moveTo(s.x + dx, s.peg[k]);
    ctx.lineTo(s.x + dx * c, PRINT_TOP + dx * sn);
  });
  ctx.stroke();
  ctx.fillStyle = '#C99A4B';
  ctx.beginPath();
  [-HANG, HANG].forEach((dx, k) => {
    ctx.moveTo(s.x + dx + 2.3, s.peg[k]);
    ctx.arc(s.x + dx, s.peg[k], 2.3, 0, TAU);
  });
  ctx.fill();
  ctx.save();
  ctx.translate(s.x, PRINT_TOP);
  ctx.rotate(ang);
  ctx.beginPath();
  ctx.rect(-FW / 2 - 12, -2, FW + 24, hv + 16);
  ctx.clip();
  // A soft shadow from a few stacked, fading rectangles (a blur would cost a lot of pixels a frame).
  ctx.fillStyle = 'rgba(30,15,25,0.055)';
  for (let k = 4; k >= 1; k--) ctx.fillRect(-FW / 2 - k * 2.2, k * 1.4 + 1, FW + k * 4.4, hv + k * 1.6);
  // The paper itself (mat, photo, roll) exists only down to the unrolled edge.
  ctx.beginPath();
  ctx.rect(-FW / 2 - 6, -2, FW + 12, hv + 2 + (u < 0.995 ? 3 : 0));
  ctx.clip();
  ctx.fillStyle = '#F7F1E6';
  ctx.fillRect(-FW / 2, 0, FW, hv);
  const sp = small > 0 && img ? printSprite(img, small) : null;
  if (sp) ctx.drawImage(sp, -FW / 2, 0, FW, FH);
  else {
    // cover() fills the box but does not clip: a photo taller than the box would run over the sill.
    ctx.save();
    ctx.beginPath();
    ctx.rect(-FW / 2 + MAT, MAT_TOP, PW, PH);
    ctx.clip();
    cover(ctx, img, -FW / 2 + MAT, MAT_TOP, PW, PH, 1, 0.45);
    ctx.restore();
  }
  if (u < 0.995) {
    // The roll: a soft shade above the unrolling edge and a rolled lip.
    const g = ctx.createLinearGradient(0, hv - 14, 0, hv);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(40,20,20,.25)');
    ctx.fillStyle = g;
    ctx.fillRect(-FW / 2, hv - 14, FW, 14);
    ctx.fillStyle = '#EFE6D6';
    ctx.fillRect(-FW / 2 - 2, hv - 3, FW + 4, 5.5);
  }
  ctx.restore();
}

const strokeW = (s: number) => 1.1 / Math.min(1, Math.max(s, 0.35));

/** Lines that fit: the biggest size that wraps into `maxLines` lines no wider than `maxW`, else the smallest, with the last line cut. */
function fitBlock(ctx: CanvasRenderingContext2D, make: (s: number) => string, text: string, maxW: number, size: number, min: number, maxLines: number, oneLineMin = min) {
  // One line if it fits at `oneLineMin` or more, else the biggest size that wraps.
  for (let s = size; s >= oneLineMin; s -= 2) {
    ctx.font = make(s);
    if (ctx.measureText(text).width <= maxW && !text.includes('\n')) return { size: s, lines: [text] };
  }
  for (let s = size; s >= min; s -= 2) {
    ctx.font = make(s);
    const lines = wrap(ctx, text, maxW);
    if (lines.length <= maxLines && lines.every((l) => ctx.measureText(l).width <= maxW)) return { size: s, lines };
  }
  ctx.font = make(min);
  const lines = wrap(ctx, text, maxW).slice(0, maxLines);
  lines[lines.length - 1] = ellipsize(ctx, lines[lines.length - 1], maxW);
  return { size: min, lines };
}

/**
 * Fitting text costs a dozen measureText calls (more for Devanagari); a caption or the closing line is the same on every frame, so the fit is
 * remembered by font, text and width. A font that arrives later (a type style loading) clears it.
 */
const fits = new Map<string, unknown>();
let fitsWatch = false;
function memo<T>(key: string, make: () => T): T {
  if (!fitsWatch && typeof document !== 'undefined' && document.fonts) {
    fitsWatch = true;
    document.fonts.addEventListener('loadingdone', () => fits.clear());
  }
  let v = fits.get(key) as T | undefined;
  if (v === undefined) {
    if (fits.size > 96) fits.clear();
    fits.set(key, (v = make()));
  }
  return v;
}
/** One line of `text` in `make(size)`, the biggest size from `size` down to `min` that fits `maxW`, cut with an ellipsis if even that does not. */
function oneLine(ctx: CanvasRenderingContext2D, make: (s: number) => string, text: string, maxW: number, size: number, min: number, extra = 0) {
  return memo(`1|${make(size)}|${text}|${maxW}|${min}|${extra}`, () => {
    const z = fitFont(ctx, make, text, maxW, size, min);
    return { size: z, text: ellipsize(ctx, text, maxW, extra) };
  });
}

export const ekDorTpl: Template = {
  id: 'w3-ekdor',
  name: 'Ek Dor: the kite reel',
  nameHi: 'एक डोर',
  categories: ['trending', 'friends', 'travel'],
  slots: STATIONS,
  // The Short plan with no music (3 bars of 3.2 s); the real length comes from `beat`.
  duration: 9.6,
  // No cuts and no end card: the kite's photos land on beats by the template's own timing, so transitions have nothing to sit on.
  // stillBeat 1: the first print has just landed (the intro is 1 beat), so a saved picture or thumbnail shows a full print.
  beat: { cutEvery: { short: 1, long: 1 }, noCuts: true, accents: 'beat', autoPref: 'whip', stillBeat: 1,
    // Change points: the landing of each of the five stations (no end card).
    changes: (t) => scene(t).stops.map((s) => ({ land: Math.round(s.tL * FPS), kind: 'step' as const, keep: 'must' as const })) },
  accents: ['#E9893F', '#E0536B', '#3B9AD9', '#7DBB4C'],
  samples: ['kulhad-chai', 'mithai', 'jaipur-gate', 'friends-sunset-backs', 'sunset-tall'],
  fields: [
    { key: 'c1', label: 'Caption', labelHi: 'कैप्शन', value: 'First chai, first kite', group: ['Photo 1', 'फ़ोटो 1'] },
    { key: 't1', label: 'Time', labelHi: 'समय', value: '14 JAN · 6:40 AM' },
    { key: 'c2', label: 'Caption', labelHi: 'कैप्शन', value: 'Imarti, still warm', group: ['Photo 2', 'फ़ोटो 2'] },
    { key: 't2', label: 'Time', labelHi: 'समय', value: '11:30 AM' },
    { key: 'c3', label: 'Caption', labelHi: 'कैप्शन', value: 'The roof, already full', group: ['Photo 3', 'फ़ोटो 3'] },
    { key: 't3', label: 'Time', labelHi: 'समय', value: '2:10 PM' },
    { key: 'c4', label: 'Caption', labelHi: 'कैप्शन', value: 'Four on the chhat. Zero kites cut.', group: ['Photo 4', 'फ़ोटो 4'] },
    { key: 't4', label: 'Time', labelHi: 'समय', value: '4:45 PM' },
    { key: 'c5', label: 'Caption', labelHi: 'कैप्शन', value: 'Last kite down at 6:15', group: ['Photo 5', 'फ़ोटो 5'] },
    { key: 't5', label: 'Time', labelHi: 'समय', value: '6:15 PM' },
    { key: 'end', label: 'Closing line', labelHi: 'अंतिम पंक्ति', value: 'पतंग, छत, और तुम', group: ['Closing', 'अंत'] },
    { key: 'sub', label: 'Under it', labelHi: 'उसके नीचे', value: 'a whole day, on one string' },
    { key: 'tag', label: 'Small print', labelHi: 'छोटा टेक्स्ट', value: 'UTTARAYAN · 14 JANUARY' },
  ],
  copy: {
    hinglish: {
      c1: 'Pehli chai, pehli patang', t1: '14 JAN · 6:40 AM',
      c2: 'Imarti, abhi bhi garam', t2: '11:30 AM',
      c3: 'Chhat pehle se full', t3: '2:10 PM',
      c4: 'Chhat par chaar. Ek bhi patang nahi kati.', t4: '4:45 PM',
      c5: 'Aakhri patang 6:15 par utri', t5: '6:15 PM',
      end: 'Patang, chhat, aur tum', sub: 'poora din, ek dor mein', tag: 'UTTARAYAN · 14 JANUARY',
    },
  },
  draw({ ctx, photos, text, accent, beat }) {
    ctx.fillStyle = '#1C1A31';
    ctx.fillRect(0, 0, W, H);
    if (!beat) return;
    const sc = scene(beat.timing);
    const P = path();
    const t = beat.f / FPS;
    const v = viewAt(sc, t);
    const d = sc.prog(t);
    const o = P.at(d);
    const pull = v.e;

    // Sky, suns and far kites: parallax layers, each one a handful of draw calls.
    ctx.save();
    layer(ctx, v, 1);
    {
      // A smooth sky needs no more than bilinear filtering (the engine's default 'high' is for photos).
      ctx.imageSmoothingQuality = 'low';
      const sk = sky();
      const [wx0, wx1] = visibleX(v, 1, 2);
      const sx = ((wx0 - SKY_X0) / (SKY_X1 - SKY_X0)) * 256;
      const sw = ((wx1 - wx0) / (SKY_X1 - SKY_X0)) * 256;
      const hy = H / 2 / v.s;
      const y0 = v.cy - hy;
      const y1 = v.cy + hy;
      if (y0 < 0) ctx.drawImage(sk, sx, 0, sw, 1, wx0, y0 - 2, wx1 - wx0, -y0 + 2);
      ctx.drawImage(sk, sx, 0, sw, 40, wx0, 0, wx1 - wx0, HOR);
      if (y1 > HOR) ctx.drawImage(sk, sx, 39, sw, 1, wx0, HOR - 1, wx1 - wx0, y1 - HOR + 2);
      ctx.imageSmoothingQuality = 'high';
    }
    ctx.restore();
    ctx.save();
    layer(ctx, v, 0.3);
    ctx.drawImage(sun('#F6B48A'), 213 - 52, 393 - 52, 104, 104);
    ctx.drawImage(sun('#F0874A'), 823 - 90, 430 - 90, 180, 180);
    ctx.restore();
    ctx.save();
    layer(ctx, v, 0.22);
    {
      const [x0, x1] = visibleX(v, 0.22, 20);
      ctx.globalAlpha = 0.42;
      FAR_KITES.forEach(([x, y, s, c1, c2], i) => {
        if (x < x0 || x > x1) return;
        const kx = x + 4 * Math.sin(t * 1.3 + i);
        const ky = y + 2.7 * Math.cos(t * 1.7 + i);
        ctx.fillStyle = c1;
        ctx.beginPath();
        ctx.moveTo(kx, ky - s * 1.3);
        ctx.lineTo(kx + s, ky);
        ctx.lineTo(kx, ky + s * 1.1);
        ctx.lineTo(kx - s, ky);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = c2;
        ctx.beginPath();
        ctx.moveTo(kx, ky - s * 1.3);
        ctx.lineTo(kx + s, ky);
        ctx.lineTo(kx, ky + s * 1.1);
        ctx.closePath();
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    // Roofs: only the chunks in view.
    const roofLayer = (p: number, chunks: Chunk[], ink: [number, string][], base: number) => {
      ctx.save();
      layer(ctx, v, p);
      const [x0, x1] = visibleX(v, p, 10);
      // The ink changes along the world as one gradient, so the ground under the roofs has no seams.
      const g = ctx.createLinearGradient(SKY_X0, 0, SKY_X1, 0);
      inkStops(ink).forEach((c, k) => g.addColorStop(k / 8, c));
      ctx.fillStyle = g;
      for (const c of chunks) if (c.x1 >= x0 && c.x0 <= x1) ctx.fill(c.path);
      ctx.fillRect(x0, base, x1 - x0, 3000);
      ctx.restore();
    };
    roofLayer(0.55, farRoofs(), INK_FAR, HOR);
    roofLayer(1, nearRoofs(), INK_NEAR, NEAR_BASE);

    // The string, the prints on it and the kite: the world itself.
    ctx.save();
    layer(ctx, v, 1);
    const [vx0, vx1] = visibleX(v, 1, 0);
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#B3323F';
    ctx.lineWidth = strokeW(v.s);
    ctx.beginPath();
    P.trace(ctx, 0, d, vx0, vx1);
    ctx.stroke();
    const small = v.s < SWITCH ? ctx.getTransform().a / v.s : 0;
    sc.stops.forEach((s, i) => {
      if (s.x + FW / 2 + 20 < vx0 || s.x - FW / 2 - 20 > vx1) return;
      drawPrint(ctx, s, photos[i % photos.length], t, small);
    });
    {
      const bob = 3 * Math.sin(t * 3.1);
      const sway = 0.1 * Math.sin(t * 2.3) + 0.06 * Math.sin(t * 5.2);
      const tilt = clamp(o.ang, -1.2, 1.2) * 0.12;
      const ks = KITE_S * (1 + 1.4 * pull);
      ctx.strokeStyle = '#B3323F';
      ctx.lineWidth = strokeW(v.s) * 0.8;
      ctx.beginPath();
      ctx.moveTo(o.x, o.y);
      ctx.lineTo(o.x, o.y - 3 + bob);
      ctx.stroke();
      // Lowered a little at rest so its crest stays on screen; its tail then touches the print's top corner, as in the mockup.
      drawKite(ctx, o.x, o.y - 3 - 24.7 * ks + 14 * (1 - pull) + bob, sway + tilt + 0.12, ks, accent, '#F6EEE2', '#B3323F');
    }
    ctx.restore();

    // From here on the screen's own: captions (never in the world, so they cannot swing out under an app button), the pull-back's dusk and words.
    ctx.textAlign = 'left';
    sc.stops.forEach((s, i) => {
      const a = clamp((t - s.tL - 0.14) / 0.12) * (1 - clamp((t - (s.tRest + 0.1)) / 0.15));
      if (a <= 0) return;
      ctx.globalAlpha = a;
      const time = (text['t' + (i + 1)] || '').toUpperCase();
      const cap = text['c' + (i + 1)] || '';
      if (time) {
        ctx.fillStyle = '#8A5B47';
        const tl = oneLine(ctx, (z) => f(700, z, MONO), time, TEXT_W, 9, 9, 1.2);
        ctx.font = f(700, tl.size, MONO);
        spaced(ctx, tl.text, TEXT_X, TIME_Y, 1.2);
      }
      if (cap) {
        ctx.fillStyle = '#3A2A30';
        const c = oneLine(ctx, (z) => f(400, z, SERIF, true), cap, TEXT_W, 18, 11);
        // two typed lines are set smaller, so the second stays on the card
        ctx.font = f(400, cap.includes('\n') ? Math.min(c.size, 14) : c.size, SERIF, true);
        paintText(ctx, c.text, TEXT_X, CAP_Y, { t: t - s.tL, start: 0.14, plain: true, keep: true });
      }
      ctx.globalAlpha = 1;
    });
    if (pull > 0) {
      const wash = clamp((t - sc.tP) / (sc.zd * 0.8));
      if (wash > 0) {
        const g = ctx.createLinearGradient(0, 0, 0, 360);
        g.addColorStop(0, 'rgba(28,26,49,0.94)');
        g.addColorStop(0.75, 'rgba(28,26,49,0.78)');
        g.addColorStop(1, 'rgba(28,26,49,0)');
        ctx.globalAlpha = wash;
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, 360);
        ctx.globalAlpha = 1;
      }
      const k = hprog(easeOut((t - sc.tText) / Math.min(0.5, 0.4 * (sc.T - sc.tP))));
      if (k > 0) {
        const dy = 8 * (1 - k);
        ctx.globalAlpha = k;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#F6EEE2';
        const end = text.end || '';
        const fit = memo(`b|${f(400, 38, SERIF)}|${end}`, () => fitBlock(ctx, (z) => f(400, z, SERIF), end, REELS_W, 38, 16, 3, 28));
        ctx.font = f(400, fit.size, SERIF);
        const lh = fit.size * 1.25;
        // The block (lines, the sub line, the small print) ends above y 262, where the dark wash is still strong; a short line sits at 196.
        // Three big lines would climb into the Story top band (83): the block is held at 120 (its first line then starts at about 89), the wash is still strong there.
        const y0 = Math.max(120, Math.min(196, 262 - ((fit.lines.length - 1) * lh + 58))) + dy;
        fit.lines.forEach((l, i) => paintText(ctx, l, REELS_CX, y0 + i * lh, { t: t - sc.tText, start: 0, plain: true }));
        const yb = y0 + (fit.lines.length - 1) * lh + 34;
        ctx.fillStyle = 'rgba(246,238,226,.88)';
        const sb = oneLine(ctx, (z) => f(400, z, SERIF, true), text.sub || '', REELS_W, 19, 11);
        ctx.font = f(400, sb.size, SERIF, true);
        paintText(ctx, sb.text, REELS_CX, yb, { t: t - sc.tText, start: 0.1, plain: true });
        ctx.fillStyle = mix('#F2B791', accent, 0.1);
        const tg = oneLine(ctx, (z) => f(400, z, MONO), (text.tag || '').toUpperCase(), REELS_W, 9, 9, 2.4);
        ctx.font = f(400, tg.size, MONO);
        spaced(ctx, tg.text, REELS_CX, yb + 24, 2.4, 'center');
        ctx.globalAlpha = 1;
        ctx.textAlign = 'left';
      }
    }
    grain(ctx, 0.12);
  },
};

/** The show's timing for a plan, for qa/ekdor.mjs: beat position and seconds of each landing and of the kite leaving, the pull-back's start, the length. */
export function ekDorSchedule(timing: BeatTiming) {
  const sc = scene(timing);
  return { T: sc.T, tP: sc.tP, zd: sc.zd, stops: sc.stops.map((s) => ({ b: s.b, tL: s.tL, tRest: s.tRest })) };
}

/** Screen x (360 wide) of the kite's middle at second t, for qa/ekdor.mjs: it must stay well inside the frame until the pull-back. */
export function ekDorKiteX(timing: BeatTiming, t: number) {
  const sc = scene(timing);
  const v = viewAt(sc, t);
  return W / 2 + (path().at(sc.prog(t)).x - v.cx) * v.s;
}
