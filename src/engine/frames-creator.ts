/*
 * The Creator frame family (AC-C1): a port of `_renderer/frames.js` (design/business-templates 4f8ec81) to canvas. Outlines are the mockup's own path
 * generators (frames-paths.ts) drawn as Path2D; edges are generated in px of the 1080-wide post, so a scallop keeps its bump size at S, M and L.
 * Shadows (the mockup's CSS drop-shadow) and the blurred echo are baked once per (frame, size, scale) / (photo, size) and drawn as images.
 *
 * Units: `box`, `clip` and `inner` are in the CALLER's units (design units, 360 wide); `marks` are in post px (see Mark). Inside, everything is px.
 * Photos go through the app's own `cover()`, so crop-to-faces, tap hit-testing, the size ladder and the dry runs all work as for any template.
 */
import { FRAME_IDS, PX, type Box, type FrameId, type FrameOpts, type FrameResult, type Mark, type Theme } from '../creator/contract';
import { cover } from './draw';
import { photoShape } from './luma';
import { decklePath, ellipsePath, rrectPath, scallopCirclePath, scallopRectPath, stampPath, ticketPath } from './frames-paths';

const INK_SHADOW = '27,23,20';

/** The mockup's house grade (tpl.js `photo()`): sepia .07, saturate 1.04, contrast .97, then 10 % multiply of the ground and a matte black point. */
const GRADE = 'sepia(.07) saturate(1.04) contrast(.97)';

type Rect = { x: number; y: number; w: number; h: number };
type Shadow = { a: number; y: number; b: number };

/* ------------------------------------------------------------------ baked shadow layers */

const layers = new Map<string, { cv: HTMLCanvasElement; pad: number; k: number }>();
const LAYERS_MAX = 48;

/**
 * The CSS `drop-shadow(0 y b rgba(ink, a))` of a shape, baked once: a canvas holding only the shadow, at `k` canvas px per post px.
 * `place` positions the shape inside a w × h area at the pad. Keyed by outline + shadow + scale, so every post of the same frame and size reuses it.
 */
function shadowLayer(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, sh: Shadow, k: number) {
  const id = `${key}|${w}|${h}|${sh.a}|${sh.y}|${sh.b}|${k}`;
  const hit = layers.get(id);
  if (hit) return hit;
  const pad = Math.ceil(sh.b * 1.6 + sh.y + 4);
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.ceil((w + 2 * pad) * k));
  cv.height = Math.max(1, Math.ceil((h + 2 * pad) * k));
  const g = cv.getContext('2d')!;
  // Draw the shape far to the left and let only its shadow land on the canvas (the shape itself must not show).
  const OFF = cv.width + 200;
  g.shadowColor = `rgba(${INK_SHADOW},${sh.a})`;
  g.shadowBlur = sh.b * k;
  g.shadowOffsetX = OFF;
  g.shadowOffsetY = sh.y * k;
  g.fillStyle = '#000';
  g.setTransform(k, 0, 0, k, -OFF + pad * k, pad * k);
  draw(g);
  if (layers.size >= LAYERS_MAX) layers.delete(layers.keys().next().value!);
  const out = { cv, pad, k };
  layers.set(id, out);
  return out;
}

/** Pixels the canvas has per post px right now (the frame draws in post px under a `1/PX` scale). */
function scaleOf(ctx: CanvasRenderingContext2D) {
  const m = ctx.getTransform();
  return Math.min(1, Math.max(0.1, Math.round(Math.hypot(m.a, m.b) * 8) / 8));
}

/* ------------------------------------------------------------------ the echo (blurred copy of the photo, behind) */

const echoes = new WeakMap<object, Map<string, HTMLCanvasElement>>();

function echoLayer(img: NonNullable<FrameOpts['photo']>, w: number, h: number, k: number): HTMLCanvasElement | null {
  if (img.ph || !img.el) return null;
  const key = `${w}|${h}|${k}`;
  let m = echoes.get(img.el);
  if (!m) echoes.set(img.el, (m = new Map()));
  const hit = m.get(key);
  if (hit) return hit;
  // Small is enough for a 50 px blur: draw at a quarter of the size, blur, and the upscale smooths further.
  const s = k * 0.25;
  const cv = document.createElement('canvas');
  cv.width = Math.max(2, Math.ceil(w * s));
  cv.height = Math.max(2, Math.ceil(h * s));
  const g = cv.getContext('2d')!;
  const z = Math.max(cv.width / img.w, cv.height / img.h) * 1.5;
  const dw = img.w * z;
  const dh = img.h * z;
  if ('filter' in g) g.filter = `blur(${12.5 * k}px) saturate(1.1)`;
  g.drawImage(img.el, (cv.width - dw) / 2, (cv.height - dh) / 2, dw, dh);
  if (m.size >= 4) m.delete(m.keys().next().value!);
  m.set(key, cv);
  return cv;
}

/* ------------------------------------------------------------------ drawing helpers (all in px, origin = frame's top-left) */

type Ctx = CanvasRenderingContext2D;

/** The photo, cover-fitted into `r` and clipped to `path` (local to r's origin), with the house grade. */
function photoIn(ctx: Ctx, o: FrameOpts, r: Rect, path: Path2D | null, shape: 'rect' | 'round') {
  ctx.save();
  ctx.translate(r.x, r.y);
  if (path) ctx.clip(path);
  else {
    ctx.beginPath();
    ctx.rect(0, 0, r.w, r.h);
    ctx.clip();
  }
  if ('filter' in ctx) ctx.filter = GRADE;
  photoShape(shape);
  cover(ctx, o.photo ?? undefined, 0, 0, r.w, r.h, o.zoom ?? 1, o.fy ?? 0.5);
  photoShape('rect');
  if ('filter' in ctx) ctx.filter = 'none';
  if (o.photo && !o.photo.ph) {
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = 0.1;
    ctx.fillStyle = o.theme.ground;
    ctx.fillRect(0, 0, r.w, r.h);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'lighten';
    ctx.fillStyle = 'rgb(16,13,11)';
    ctx.fillRect(0, 0, r.w, r.h);
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
}

/** Draws the baked shadow of a shape whose bbox is `r`. */
function shadowOf(ctx: Ctx, key: string, r: Rect, d: string | null, sh: Shadow, k: number, shape?: (g: Ctx) => void) {
  const L = shadowLayer(key, r.w, r.h, shape ?? ((g) => g.fill(new Path2D(d!))), sh, k);
  ctx.drawImage(L.cv, r.x - L.pad, r.y - L.pad, L.cv.width / L.k, L.cv.height / L.k);
}

function stroke(ctx: Ctx, d: Path2D, col: string, lw: number, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = col;
  ctx.lineWidth = lw;
  ctx.stroke(d);
  ctx.restore();
}

/** A CSS `border: lw solid` on an ellipse box: the stroke sits inside the box edge. */
const borderEllipse = (ctx: Ctx, r: Rect, col: string, lw: number, alpha = 1) => {
  ctx.save();
  ctx.translate(r.x + lw / 2, r.y + lw / 2);
  stroke(ctx, new Path2D(ellipsePath(r.w - lw, r.h - lw)), col, lw, alpha);
  ctx.restore();
};

const fillRound = (ctx: Ctx, r: Rect, rad: number, col: string, alpha = 1) => {
  ctx.save();
  ctx.translate(r.x, r.y);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = col;
  ctx.fill(new Path2D(rrectPath(r.w, r.h, rad)));
  ctx.restore();
};

/** Rotates about the centre of a rect (CSS transform-origin: center). */
const rotAbout = (ctx: Ctx, r: Rect, deg: number) => {
  if (!deg) return;
  ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
  ctx.rotate((deg * Math.PI) / 180);
  ctx.translate(-(r.x + r.w / 2), -(r.y + r.h / 2));
};

/* ------------------------------------------------------------------ the frames */

export const isFrame = (s: string): s is FrameId => (FRAME_IDS as string[]).includes(s);

/**
 * Draws `photo` in the frame `id` filling `box` (the whole framed object, decoration included, like the mockup's outer box R).
 * Square frames (scallopc, circle) take R.w × R.w from the top of the box. Returns the photo's shape and window; see `FrameResult`.
 */
export function drawFrame(ctx: CanvasRenderingContext2D, id: FrameId, box: Box, o: FrameOpts): FrameResult {
  const th: Theme = o.theme;
  const acc = th.acc;
  const R: Rect = { x: 0, y: 0, w: Math.round(box.w * PX * 10) / 10, h: Math.round(box.h * PX * 10) / 10 };
  ctx.save();
  ctx.translate(box.x, box.y);
  ctx.scale(1 / PX, 1 / PX);
  const k = scaleOf(ctx);
  const marks: Mark[] = [];
  /** Local px → caller's units, for the returned clip. */
  let toDesign = new DOMMatrix().scale(1 / PX, 1 / PX);
  let toPost = new DOMMatrix().translate(box.x * PX, box.y * PX);
  let rot = 0;
  let foot: Rect | null = null;
  let inner: Rect = R;
  let win: Path2D = new Path2D();

  if (o.echo && o.photo) {
    const e = echoLayer(o.photo, R.w + 80, R.h + 80, k);
    if (e) {
      ctx.save();
      ctx.globalAlpha = 0.3;
      ctx.drawImage(e, -40, -40, R.w + 80, R.h + 80);
      ctx.restore();
    }
  }

  const tilt = (deg: number, r: Rect) => {
    rot = deg;
    rotAbout(ctx, r, deg);
    const c = new DOMMatrix().translate(r.x + r.w / 2, r.y + r.h / 2).rotate(deg).translate(-(r.x + r.w / 2), -(r.y + r.h / 2));
    toDesign = new DOMMatrix().scale(1 / PX, 1 / PX).multiply(c);
    toPost = new DOMMatrix().translate(box.x * PX, box.y * PX).multiply(c);
  };

  switch (id) {
    case 'bleed': {
      photoIn(ctx, o, R, null, 'rect');
      win.rect(0, 0, R.w, R.h);
      break;
    }
    case 'scallop': {
      const r0 = Math.max(16, Math.min(24, R.w / 34));
      const g = 16;
      inner = { x: g, y: g, w: R.w - 2 * g, h: R.h - 2 * g };
      stroke(ctx, new Path2D(scallopRectPath(R.w, R.h, r0 + 2)), acc, 2, 0.9);
      const d = scallopRectPath(inner.w, inner.h, r0);
      shadowOf(ctx, 'scallop:' + r0, inner, d, { a: 0.14, y: 14, b: 28 }, k);
      photoIn(ctx, o, inner, new Path2D(d), 'rect');
      win.addPath(new Path2D(d), new DOMMatrix().translate(inner.x, inner.y));
      break;
    }
    case 'scallopc': {
      const g = 18;
      inner = { x: g, y: g, w: R.w - 2 * g, h: R.w - 2 * g };
      stroke(ctx, new Path2D(scallopCirclePath(R.w, 30)), acc, 2);
      const d = scallopCirclePath(inner.w, 30);
      shadowOf(ctx, 'scallopc', inner, d, { a: 0.16, y: 18, b: 36 }, k);
      photoIn(ctx, o, inner, new Path2D(d), 'round');
      win.addPath(new Path2D(d), new DOMMatrix().translate(inner.x, inner.y));
      break;
    }
    case 'circle': {
      const g = 26;
      inner = { x: g, y: g, w: R.w - 2 * g, h: R.w - 2 * g };
      borderEllipse(ctx, { x: 0, y: 0, w: R.w, h: R.w }, acc, 2);
      borderEllipse(ctx, { x: 10, y: 10, w: R.w - 20, h: R.w - 20 }, acc, 1, 0.6);
      const d = ellipsePath(inner.w, inner.h);
      shadowOf(ctx, 'circle', inner, d, { a: 0.16, y: 18, b: 36 }, k);
      photoIn(ctx, o, inner, new Path2D(d), 'round');
      win.addPath(new Path2D(d), new DOMMatrix().translate(inner.x, inner.y));
      break;
    }
    case 'cameo': {
      const g = 30;
      inner = { x: g, y: g, w: R.w - 2 * g, h: R.h - 2 * g };
      borderEllipse(ctx, R, acc, 2);
      borderEllipse(ctx, { x: 12, y: 12, w: R.w - 24, h: R.h - 24 }, acc, 1, 0.55);
      const d = ellipsePath(inner.w, inner.h);
      shadowOf(ctx, 'cameo', inner, d, { a: 0.14, y: 16, b: 30 }, k);
      photoIn(ctx, o, inner, new Path2D(d), 'round');
      win.addPath(new Path2D(d), new DOMMatrix().translate(inner.x, inner.y));
      break;
    }
    case 'deckle': {
      const d = decklePath(R.w, R.h, 8, o.seed ?? 7);
      shadowOf(ctx, 'deckle:' + (o.seed ?? 7), R, d, { a: 0.18, y: 10, b: 22 }, k);
      photoIn(ctx, o, R, new Path2D(d), 'rect');
      win.addPath(new Path2D(d));
      break;
    }
    case 'print': {
      const b = Math.round(Math.max(22, R.w * 0.034));
      const ft = o.caption ? Math.round(Math.max(96, R.h * 0.11)) : b;
      inner = { x: b, y: b, w: R.w - 2 * b, h: R.h - b - ft };
      foot = { x: inner.x, y: inner.y + inner.h, w: inner.w, h: ft };
      tilt(o.rot ?? -1.6, R);
      // Two stacked shadows, as the mockup's box-shadow: 0 2 3 .08 and 0 22 50 .18.
      shadowOf(ctx, 'print-a', R, null, { a: 0.08, y: 2, b: 3 }, k, (g) => g.fillRect(0, 0, R.w, R.h));
      shadowOf(ctx, 'print-b', R, null, { a: 0.18, y: 22, b: 50 }, k, (g) => g.fillRect(0, 0, R.w, R.h));
      ctx.fillStyle = th.paper;
      ctx.fillRect(0, 0, R.w, R.h);
      photoIn(ctx, o, inner, null, 'rect');
      win.rect(inner.x, inner.y, inner.w, inner.h);
      break;
    }
    case 'stack': {
      const rr = 18;
      tilt(0, R);
      // Back card (tinted, 4.5°), middle card (mat, −3°), then the photo card on top.
      ctx.save();
      const c1: Rect = { x: 10, y: 30, w: R.w - 20, h: R.h - 40 };
      rotAbout(ctx, c1, 4.5);
      fillRound(ctx, c1, rr, th.dark ? 'rgba(246,241,233,1)' : th.accLight, th.dark ? 0.18 * 0.75 : 0.75);
      ctx.restore();
      ctx.save();
      const c2: Rect = { x: 4, y: 14, w: R.w - 8, h: R.h - 20 };
      rotAbout(ctx, c2, -3);
      fillRound(ctx, c2, rr, th.mat);
      ctx.restore();
      inner = { x: 18, y: 18, w: R.w - 36, h: R.h - 36 };
      const d = rrectPath(inner.w, inner.h, rr);
      shadowOf(ctx, 'stack:' + rr, inner, d, { a: 0.18, y: 18, b: 36 }, k);
      photoIn(ctx, o, inner, new Path2D(d), 'rect');
      win.addPath(new Path2D(d), new DOMMatrix().translate(inner.x, inner.y));
      break;
    }
    case 'ticket': {
      const fy = o.fyLine ?? 0.76;
      const y = R.h * fy;
      const d = ticketPath(R.w, R.h, fy);
      inner = { x: 0, y: 0, w: R.w, h: y };
      foot = { x: 0, y, w: R.w, h: R.h - y };
      shadowOf(ctx, 'ticket:' + fy, R, d, { a: 0.16, y: 18, b: 36 }, k);
      ctx.fillStyle = th.paper;
      ctx.fill(new Path2D(d));
      // The photo covers the part above the perforation, cut by the ticket's own outline.
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, R.w, y);
      ctx.clip();
      photoIn(ctx, o, { x: 0, y: 0, w: R.w, h: y }, new Path2D(d), 'rect');
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = 0.7;
      ctx.strokeStyle = acc;
      ctx.lineWidth = 3;
      ctx.setLineDash([9, 6]);
      ctx.beginPath();
      ctx.moveTo(44, y - 1 + 1.5);
      ctx.lineTo(R.w - 44, y - 1 + 1.5);
      ctx.stroke();
      ctx.restore();
      win.rect(0, 0, R.w, y);
      break;
    }
    case 'stamp': {
      const m = Math.round(Math.max(22, R.w * 0.04));
      const d = stampPath(R.w, R.h);
      inner = { x: m, y: m, w: R.w - 2 * m, h: R.h - 2 * m };
      tilt(o.rot ?? 0, R);
      shadowOf(ctx, 'stamp', R, d, { a: 0.16, y: 14, b: 28 }, k);
      ctx.fillStyle = th.paper;
      ctx.fill(new Path2D(d));
      photoIn(ctx, o, inner, null, 'rect');
      win.rect(inner.x, inner.y, inner.w, inner.h);
      break;
    }
  }

  o.decorate?.(ctx, { w: R.w, h: R.h, inner, foot });
  ctx.restore();

  // Where the photo is, for the template (design units) and the checker (post px).
  const clip = new Path2D();
  clip.addPath(win, new DOMMatrix().translate(box.x, box.y).multiply(toDesign));
  const shapePx = new Path2D();
  shapePx.addPath(win, toPost);
  const innerD: Box = { x: box.x + inner.x / PX, y: box.y + inner.y / PX, w: inner.w / PX, h: inner.h / PX };
  // For a tilted frame `inner` stays the unrotated window; `rot` says how far the whole thing is turned.
  marks.push({ kind: 'photo', x: box.x * PX + inner.x, y: box.y * PX + inner.y, w: inner.w, h: inner.h, tag: 'frame:' + id, shape: shapePx });
  const footD = foot && { x: box.x + foot.x / PX, y: box.y + foot.y / PX, w: foot.w / PX, h: foot.h / PX };
  return { clip, inner: innerD, rot, foot: footD, marks };
}
