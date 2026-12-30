/*
 * The Creator frame family (AC-C1): a port of `_renderer/frames.js` (design/business-templates 4f8ec81) to canvas. Outlines are the mockup's own path
 * generators (frames-paths.ts) drawn as Path2D; edges are generated in px of the 1080-wide post, so a scallop keeps its bump size at S, M and L.
 * Shadows (the mockup's CSS drop-shadow) and the blurred echo are baked once per (frame, size, scale) / (photo, size) and drawn as images.
 *
 * Units: `box`, `clip` and `inner` are in the CALLER's units (design units, 360 wide); `marks` are in post px (see Mark). Inside, everything is px.
 * Photos go through the app's own `cover()`, so crop-to-faces, tap hit-testing, the size ladder and the dry runs all work as for any template.
 */
import { onRepaint } from '../repaint';
import { FRAME_IDS, PX, markLog, type Box, type FrameId, type FrameOpts, type FrameResult, type Mark, type Theme } from '../../creator/contract';
import { cover } from '../draw';
import { photoShape } from '../luma';
import { decklePath, ellipsePath, rrectPath, scallopCirclePath, scallopRectPath, stampPath, tagPath, ticketPath } from './paths';
import { PAPER } from '../../creator/oklch';

const INK_SHADOW = '27,23,20';

/** The mockup's house grade (tpl.js `photo()`): sepia .07, saturate 1.04, contrast .97, then 10 % multiply of the ground and a matte black point. */
const GRADE = 'sepia(.07) saturate(1.04) contrast(.97)';

/** A colour as the grade below leaves it on a photo in a frame, as "r,g,b". */
export function gradedColour(rgb: [number, number, number], ground: string): string {
  const key = rgb.join() + ground;
  let out = graded.get(key);
  if (!out) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 1;
    const g = cv.getContext('2d')!;
    if ('filter' in g) g.filter = GRADE;
    g.fillStyle = `rgb(${rgb.join()})`;
    g.fillRect(0, 0, 1, 1);
    if ('filter' in g) g.filter = 'none';
    gradeOver(g, 1, 1, ground);
    if (graded.size > 60) graded.clear();
    graded.set(key, (out = [...g.getImageData(0, 0, 1, 1).data.slice(0, 3)].join()));
  }
  return out;
}
const graded = new Map<string, string>();
/** The second half of the grade: 10 % multiply of the ground and a matte black point. */
function gradeOver(ctx: CanvasRenderingContext2D, w: number, h: number, ground: string) {
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = 0.1;
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'lighten';
  ctx.fillStyle = 'rgb(16,13,11)';
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';
}

type Rect = { x: number; y: number; w: number; h: number };
type Shadow = { a: number; y: number; b: number };

/* ------------------------------------------------------------------ baked shadow layers */

const layers = new Map<string, { cv: HTMLCanvasElement; pad: number; k: number }>();
const LAYERS_MAX = 48;

/**
 * The CSS `drop-shadow(0 y b rgba(ink, a))` of a shape, baked once: a canvas holding only the shadow, at `k` canvas px per post px.
 * Keyed by outline + shadow + scale, so every post of the same frame and size reuses it.
 */
function shadowLayer(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, sh: Shadow, k: number) {
  const id = `${key}|${w}|${h}|${sh.a}|${sh.y}|${sh.b}|${k}`;
  const hit = layers.get(id);
  if (hit) {
    // Most recently used goes last, so the oldest entry out is the one nobody is drawing.
    layers.delete(id);
    layers.set(id, hit);
    return hit;
  }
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
  if (layers.size >= LAYERS_MAX) {
    const old = layers.keys().next().value!;
    const o = layers.get(old)!;
    o.cv.width = o.cv.height = 0; // give the canvas memory back now, not at the next GC
    layers.delete(old);
  }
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
onRepaint((el) => echoes.delete(el));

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
function gradedPhotoIn(ctx: Ctx, o: FrameOpts, r: Rect, path: Path2D | null, shape: 'rect' | 'round') {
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
  cover(ctx, o.photo ?? undefined, 0, 0, r.w, r.h, o.zoom ?? 1, o.fy ?? 0.5, o.fx ?? 0.5);
  photoShape('rect');
  if ('filter' in ctx) ctx.filter = 'none';
  if (o.photo && !o.photo.ph) gradeOver(ctx, r.w, r.h, o.theme.ground);
  ctx.restore();
}

/** Path2Ds of the outlines, built once per (frame, size): the same for every frame of every post at that size. */
const paths = new Map<string, Path2D>();
function pathOf(key: string, d: () => string) {
  let p = paths.get(key);
  if (!p) {
    if (paths.size >= 200) paths.clear();
    paths.set(key, (p = new Path2D(d())));
  }
  return p;
}
const ellipse = (w: number, h: number) => pathOf(`ellipse|${w}|${h}`, () => ellipsePath(w, h));

/** Draws the baked shadow of a shape (null = the whole rectangle) whose bbox is `r`. */
function shadowOf(ctx: Ctx, key: string, r: Rect, shape: Path2D | null, sh: Shadow, k: number) {
  const L = shadowLayer(key, r.w, r.h, (g) => (shape ? g.fill(shape) : g.fillRect(0, 0, r.w, r.h)), sh, k);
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
  };
  /** The photo in a shaped window at `at` (local px): its shadow, then the photo clipped to `p`; the window joins the returned clip. */
  const windowed = (name: string, at: Rect, p: Path2D, sh: Shadow, round: boolean) => {
    if (sh.a) shadowOf(ctx, name, at, p, sh, k);
    gradedPhotoIn(ctx, o, at, p, round ? 'round' : 'rect');
    win.addPath(p, new DOMMatrix().translate(at.x, at.y));
  };

  switch (id) {
    case 'bleed': {
      gradedPhotoIn(ctx, o, R, null, 'rect');
      win.rect(0, 0, R.w, R.h);
      break;
    }
    case 'scallop': {
      const r0 = Math.max(16, Math.min(24, R.w / 34));
      // N6: on a small tile (3-4 items) a dark photo's scalloped edge turns into black beads: the photo takes a plain rounded window inside the scallop outline, the mat colour showing between
      const small = R.w < 420;
      const g = small ? r0 + 14 : 16;
      inner = { x: g, y: g, w: R.w - 2 * g, h: R.h - 2 * g };
      stroke(ctx, pathOf(`scallop-out|${R.w}|${R.h}|${r0}`, () => scallopRectPath(R.w, R.h, r0 + 2)), acc, 2, 0.9);
      if (small) {
        windowed('scallop-s', inner, pathOf(`scallop-s|${inner.w}|${inner.h}`, () => rrectPath(inner.w, inner.h, 12)), { a: 0.14, y: 14, b: 28 }, false);
        break;
      }
      windowed('scallop:' + r0, inner, pathOf(`scallop|${inner.w}|${inner.h}|${r0}`, () => scallopRectPath(inner.w, inner.h, r0)), { a: 0.14, y: 14, b: 28 }, false);
      break;
    }
    case 'scallopc': {
      const g = 18;
      inner = { x: g, y: g, w: R.w - 2 * g, h: R.w - 2 * g };
      stroke(ctx, pathOf(`scallopc-out|${R.w}`, () => scallopCirclePath(R.w, 30)), acc, 2);
      windowed('scallopc', inner, pathOf(`scallopc|${inner.w}`, () => scallopCirclePath(inner.w, 30)), { a: 0.16, y: 18, b: 36 }, true);
      break;
    }
    case 'circle': {
      const g = 26;
      inner = { x: g, y: g, w: R.w - 2 * g, h: R.w - 2 * g };
      borderEllipse(ctx, { x: 0, y: 0, w: R.w, h: R.w }, acc, 2);
      borderEllipse(ctx, { x: 10, y: 10, w: R.w - 20, h: R.w - 20 }, acc, 1, 0.6);
      windowed('circle', inner, ellipse(inner.w, inner.h), { a: 0.16, y: 18, b: 36 }, true);
      break;
    }
    case 'cameo': {
      const g = 30;
      inner = { x: g, y: g, w: R.w - 2 * g, h: R.h - 2 * g };
      borderEllipse(ctx, R, acc, 2);
      borderEllipse(ctx, { x: 12, y: 12, w: R.w - 24, h: R.h - 24 }, acc, 1, 0.55);
      windowed('cameo', inner, ellipse(inner.w, inner.h), { a: 0.14, y: 16, b: 30 }, true);
      break;
    }
    case 'deckle': {
      const seed = o.seed ?? 7;
      const p = pathOf(`deckle|${R.w}|${R.h}|${seed}`, () => decklePath(R.w, R.h, 8, seed));
      shadowOf(ctx, 'deckle:' + seed, R, p, { a: 0.18, y: 10, b: 22 }, k);
      gradedPhotoIn(ctx, o, R, p, 'rect');
      win.addPath(p);
      break;
    }
    case 'print': {
      const b = Math.round(Math.max(22, R.w * 0.034));
      const ft = o.caption ? Math.round(Math.max(96, R.h * 0.11)) : b;
      inner = { x: b, y: b, w: R.w - 2 * b, h: R.h - b - ft };
      foot = { x: inner.x, y: inner.y + inner.h, w: inner.w, h: ft };
      tilt(o.rot ?? -1.6, R);
      // The mockup's box-shadow: 0 2 3 .08 and 0 22 50 .18.
      shadowOf(ctx, 'print-a', R, null, { a: 0.08, y: 2, b: 3 }, k);
      shadowOf(ctx, 'print-b', R, null, { a: 0.18, y: 22, b: 50 }, k);
      ctx.fillStyle = th.paper;
      ctx.fillRect(0, 0, R.w, R.h);
      gradedPhotoIn(ctx, o, inner, null, 'rect');
      win.rect(inner.x, inner.y, inner.w, inner.h);
      break;
    }
    case 'stack': {
      const rr = 18;
      // Back card (tinted, 4.5°), middle card (mat, −3°), then the photo card on top.
      const c1: Rect = { x: 10, y: 30, w: R.w - 20, h: R.h - 40 };
      ctx.save();
      rotAbout(ctx, c1, 4.5);
      fillRound(ctx, c1, rr, th.stackBack.color, th.stackBack.alpha);
      ctx.restore();
      const c2: Rect = { x: 4, y: 14, w: R.w - 8, h: R.h - 20 };
      ctx.save();
      rotAbout(ctx, c2, -3);
      fillRound(ctx, c2, rr, th.mat);
      ctx.restore();
      inner = { x: 18, y: 18, w: R.w - 36, h: R.h - 36 };
      windowed('stack:' + rr, inner, pathOf(`stack|${inner.w}|${inner.h}`, () => rrectPath(inner.w, inner.h, rr)), { a: 0.18, y: 18, b: 36 }, false);
      break;
    }
    case 'ticket': {
      const fy = o.fyLine ?? 0.76;
      const y = R.h * fy;
      const p = pathOf(`ticket|${R.w}|${R.h}|${fy}`, () => ticketPath(R.w, R.h, fy));
      inner = { x: 0, y: 0, w: R.w, h: y };
      foot = { x: 0, y, w: R.w, h: R.h - y };
      shadowOf(ctx, 'ticket:' + fy, R, p, { a: 0.16, y: 18, b: 36 }, k);
      ctx.fillStyle = th.paper;
      ctx.fill(p);
      // The photo covers the part above the perforation, cut by the ticket's own outline.
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, R.w, y);
      ctx.clip();
      gradedPhotoIn(ctx, o, { x: 0, y: 0, w: R.w, h: y }, p, 'rect');
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = 0.7;
      ctx.strokeStyle = acc;
      ctx.lineWidth = 3;
      ctx.setLineDash([9, 6]);
      ctx.beginPath();
      ctx.moveTo(44, y + 0.5);
      ctx.lineTo(R.w - 44, y + 0.5);
      ctx.stroke();
      ctx.restore();
      win.rect(0, 0, R.w, y);
      break;
    }
    case 'stamp': {
      const m = Math.round(Math.max(22, R.w * 0.04));
      const p = pathOf(`stamp|${R.w}|${R.h}`, () => stampPath(R.w, R.h));
      inner = { x: m, y: m, w: R.w - 2 * m, h: R.h - 2 * m };
      tilt(o.rot ?? 0, R);
      shadowOf(ctx, 'stamp', R, p, { a: 0.16, y: 14, b: 28 }, k);
      ctx.fillStyle = th.paper;
      ctx.fill(p);
      gradedPhotoIn(ctx, o, inner, null, 'rect');
      win.rect(inner.x, inner.y, inner.w, inner.h);
      break;
    }
    case 'tag': {
      // gift tag: chamfered top, eyelet and string; photo inset under the eyelet (frames.js 'tag')
      const c = R.w * 0.18;
      const m = 26;
      const top = Math.round(R.w * 0.2);
      const p = pathOf(`tag|${R.w}|${R.h}`, () => tagPath(R.w, R.h, c));
      inner = { x: m, y: top, w: R.w - 2 * m, h: R.h - top - m };
      tilt(o.rot ?? 3, R);
      shadowOf(ctx, 'tag', R, p, { a: 0.18, y: 18, b: 36 }, k);
      ctx.fillStyle = th.paper;
      ctx.fill(p);
      windowed('tag-ph', inner, pathOf(`tag-in|${inner.w}|${inner.h}`, () => rrectPath(inner.w, inner.h, 10)), { a: 0, y: 0, b: 1 }, false);
      const ex = R.w / 2;
      const ey = top / 2;
      ctx.save();
      ctx.fillStyle = th.bg;
      ctx.beginPath();
      ctx.arc(ex, ey, 20.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = acc;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      const rise = Math.min(260, o.stringRise ?? 260);
      const sk = rise / 260;
      ctx.bezierCurveTo(ex - 40, ey - 120 * sk, ex + 160, -150 * sk, ex + 80 * Math.max(0.4, sk), -rise);
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
      break;
    }
    case 'roundel': {
      // festive roundel: circle photo in a ring of line ornaments (frames.js 'roundel')
      const D = R.w;
      const c = D / 2;
      const rIn = D * 0.36;
      inner = { x: c - rIn, y: c - rIn, w: 2 * rIn, h: 2 * rIn };
      ctx.save();
      ctx.strokeStyle = acc;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(c, c, rIn + 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      ctx.setLineDash([0.01, 10]);
      ctx.beginPath();
      ctx.arc(c, c, c - 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineCap = 'butt';
      const occ = o.occasion;
      const n = occ === 'kites' ? 12 : 24;
      const rr = (rIn + 14 + c - 6) / 2;
      const len = (c - 6 - rIn - 14) * 0.42;
      ctx.lineWidth = 2;
      ctx.fillStyle = acc;
      for (let i = 0; i < n; i++) {
        ctx.save();
        ctx.translate(c, c);
        ctx.rotate(((i * 360) / n) * (Math.PI / 180));
        ctx.translate(-c, -c);
        if (occ === 'christmas') {
          ctx.save();
          ctx.translate(c, c - rr);
          ctx.rotate((28 * Math.PI) / 180);
          ctx.translate(-c, -(c - rr));
          ctx.stroke(new Path2D(`M${c} ${c - rr - len} C ${c + len * 0.55} ${c - rr - len * 0.3}, ${c + len * 0.4} ${c - rr + len * 0.6}, ${c} ${c - rr + len} C ${c - len * 0.4} ${c - rr + len * 0.6}, ${c - len * 0.55} ${c - rr - len * 0.3}, ${c} ${c - rr - len} Z`));
          ctx.restore();
          if (i % 2) (ctx.beginPath(), ctx.arc(c + len * 0.7, c - rr + len * 0.5, 5, 0, Math.PI * 2), ctx.fill());
        } else if (occ === 'kites') {
          ctx.stroke(new Path2D(`M${c} ${c - rr - len} L${c + len * 0.7} ${c - rr} L${c} ${c - rr + len} L${c - len * 0.7} ${c - rr} Z M${c} ${c - rr - len} L${c} ${c - rr + len}`));
        } else {
          ctx.stroke(new Path2D(`M${c} ${c - rr - len} C ${c + len * 0.5} ${c - rr - len * 0.2}, ${c + len * 0.5} ${c - rr + len * 0.6}, ${c} ${c - rr + len} C ${c - len * 0.5} ${c - rr + len * 0.6}, ${c - len * 0.5} ${c - rr - len * 0.2}, ${c} ${c - rr - len} Z`));
          ctx.beginPath();
          ctx.arc(c, c - rr - len - 14, 4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore();
      windowed('roundel', inner, ellipse(inner.w, inner.h), { a: 0.2, y: 16, b: 34 }, true);
      break;
    }
    case 'garland': {
      // full-width photo with a line garland strung across its top edge (frames.js 'garland')
      gradedPhotoIn(ctx, o, R, null, 'rect');
      win.rect(0, 0, R.w, R.h);
      const gr = ctx.createLinearGradient(0, 0, 0, 260);
      gr.addColorStop(0, 'rgba(27,23,20,.45)');
      gr.addColorStop(1, 'rgba(27,23,20,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, R.w, Math.min(260, R.h));
      ctx.save();
      ctx.strokeStyle = PAPER;
      ctx.lineWidth = 2;
      ctx.stroke(new Path2D(`M0 30 Q${R.w / 2} 150 ${R.w} 30`));
      for (let i = 1; i < 14; i++) {
        const x = (i * R.w) / 14;
        const t = x / R.w;
        const y = 30 + 4 * 120 * t * (1 - t);
        ctx.lineWidth = 1.5;
        if (o.occasion === 'kites') {
          ctx.stroke(new Path2D(`M${x} ${y} l0 ${18 + (i % 3) * 10}`));
          ctx.lineWidth = 2;
          ctx.stroke(new Path2D(`M${x} ${y + 30 + (i % 3) * 10} l14 18 l-14 22 l-14 -22 Z`));
        } else {
          ctx.stroke(new Path2D(`M${x} ${y} l0 16`));
          ctx.lineWidth = 2;
          if (i % 2) {
            ctx.beginPath();
            ctx.arc(x, y + 28, 11, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(x, y + 52, 9, 0, Math.PI * 2);
            ctx.stroke();
          } else ctx.stroke(new Path2D(`M${x} ${y + 16} c12 18 8 40 0 54 c-8 -14 -12 -36 0 -54 Z`));
        }
      }
      ctx.restore();
      break;
    }
  }

  o.decorate?.(ctx, { w: R.w, h: R.h, inner, foot });
  ctx.restore();

  // Where the photo is, for the template (design units, tilt included) ...
  const c = new DOMMatrix().translate(R.w / 2, R.h / 2).rotate(rot).translate(-R.w / 2, -R.h / 2);
  const clip = new Path2D();
  clip.addPath(win, new DOMMatrix().translate(box.x, box.y).scale(1 / PX, 1 / PX).multiply(c));
  const innerD: Box = { x: box.x + inner.x / PX, y: box.y + inner.y / PX, w: inner.w / PX, h: inner.h / PX };
  const footD = foot && { x: box.x + foot.x / PX, y: box.y + foot.y / PX, w: foot.w / PX, h: foot.h / PX };
  // ... and for the checker (post px): only built while the checker is on.
  const marks: Mark[] = [];
  if (markLog.on) {
    const shape = new Path2D();
    shape.addPath(win, new DOMMatrix().translate(box.x * PX, box.y * PX).multiply(c));
    marks.push({ kind: 'photo', x: box.x * PX + inner.x, y: box.y * PX + inner.y, w: inner.w, h: inner.h, tag: 'frame:' + id, shape });
  }
  return { clip, inner: innerD, rot, foot: footD, marks };
}
