/*
 * Draws dragged words at their new place (basic-editing spec, slice 3a). While a frame with places is painted, `paintText`,
 * `paintUnits`, `spaced` and the frame's own `fillText` offer every string here first. A string of a moved field gets one fixed move
 * and scale in frame units, outside the template's animation, and is drawn after everything else, so no photo covers it.
 * Kept apart from placed.ts: text.ts and draw.ts use it, and placed.ts needs render.ts.
 */
import { SLIDE_W } from './types';
import { fontPx, reachDown, reachUp, textLog } from './textlog';

/** `p` becomes `k * p + (x, y)`, in design units; with `r`, `k * p` is first turned by so many degrees, clockwise. */
export type Move = { k: number; x: number; y: number; r?: number; /** The field, when the person placed it (none: words kept where they were). */ key?: string };
/** A string of the settled frame: its box at home, and the move of its field (none: a fixed label, or words left where they are). */
export type HomePiece = { text: string; x: number; y: number; w: number; h: number; size: number; move?: Move; /** Carousels: the slide it is on. Only strings of that slide are taken for it. */ slide?: number };

/** A soft shadow behind moved words that are hard to read where they lie (shade.ts). */
export type Shade = 'dark' | 'light';
/** A moved string, drawn after the template. `px`: its letter size in canvas pixels. `by`: drawn that many canvas pixels to the right. */
type Late = { key?: string; slide?: number; px: number; draw: (by?: number) => void };
/** Set by shade.ts for one frame: gets the moved strings instead of having them drawn. */
export const peek: { take: ((ctx: CanvasRenderingContext2D, later: Late[]) => void) | null } = { take: null };

/** Set by seq.ts while it draws: `slide`, the slide of a variable-slide carousel being drawn. Set by a dry run: `only`, the one slide wanted. */
export const drawing: { slide?: number; only?: number } = {};

type State = { ctx: CanvasRenderingContext2D; base: DOMMatrix; inv: DOMMatrix; byText: Map<string, HomePiece[]>; moved: HomePiece[]; later: Late[] };
let on: State | null = null;
/** > 0 inside a string already looked up: the letters it is drawn with are not words of their own. */
let depth = 0;

/** Must this string be offered to `intercept`? False on every frame without dragged words. */
export const moving = (ctx: CanvasRenderingContext2D) => !!on && depth === 0 && on.ctx === ctx;

function moveOf(s: State, ctx: CanvasRenderingContext2D, text: string, left: number, y: number, w: number): Move | undefined {
  const here = s.byText.get(text)?.filter((p) => p.slide === drawing.slide);
  const same = here?.length ? here : undefined;
  if (same && !same.some((p) => p.move)) return undefined;
  const size = fontPx(ctx.font);
  const m = s.inv.multiply(ctx.getTransform());
  const mid = m.transformPoint(new DOMPoint(left + w / 2, y + (reachDown(size, text) - reachUp(size, text)) / 2));
  const far = (p: HomePiece) => Math.hypot(p.x + p.w / 2 - mid.x, p.y + p.h / 2 - mid.y);
  if (same) return same.reduce((a, b) => (far(b) < far(a) ? b : a)).move;
  // words that type themselves: the start of a moved piece, drawn on its line
  const start = text.replace(/[…|▌\s]+$/, '');
  if (!start) return undefined;
  const near = s.moved.filter((p) => p.slide === drawing.slide && p.text.startsWith(start) && Math.abs(p.y + p.h / 2 - mid.y) < p.size && mid.x > p.x - p.size && mid.x < p.x + p.w + p.size);
  return near.length ? near.reduce((a, b) => (far(b) < far(a) ? b : a)).move : undefined;
}

const KEEP = ['font', 'letterSpacing', 'fontKerning', 'direction', 'textAlign', 'textBaseline', 'fillStyle', 'strokeStyle', 'lineWidth', 'lineJoin', 'lineCap', 'miterLimit', 'globalAlpha', 'globalCompositeOperation', 'shadowColor', 'shadowBlur', 'shadowOffsetX', 'shadowOffsetY', 'filter'] as const;

/**
 * Draws `text` (at `left`, baseline `y`, width `w`, current units) by calling `draw`: now when it stays, after the template when its
 * field was moved. Call only when `moving(ctx)`; `draw` may run later, so it must not read anything that changes.
 */
export function intercept(ctx: CanvasRenderingContext2D, text: string, left: number, y: number, w: number, draw: () => void) {
  const s = on!;
  const inside = () => {
    depth++;
    try {
      draw();
    } finally {
      depth--;
    }
  };
  const mv = moveOf(s, ctx, text, left, y, w);
  if (!mv) return inside();
  const turn = ((mv.r ?? 0) * Math.PI) / 180;
  const [cos, sin] = mv.r ? [mv.k * Math.cos(turn), mv.k * Math.sin(turn)] : [mv.k, 0];
  const at = s.base.multiply(new DOMMatrix([cos, sin, -sin, cos, mv.x, mv.y])).multiply(s.inv).multiply(ctx.getTransform());
  const placed = (by = 0) => {
    ctx.save();
    ctx.setTransform(at.a, at.b, at.c, at.d, at.e + by, at.f);
    try {
      inside();
    } finally {
      ctx.restore();
    }
  };
  if (textLog.on) return placed();
  const c = ctx as unknown as Record<string, unknown>;
  const look = KEEP.map((k) => c[k]);
  const dash = ctx.getLineDash();
  const late = (by?: number) => {
    ctx.save();
    KEEP.forEach((k, i) => {
      if (look[i] !== undefined && c[k] !== look[i]) c[k] = look[i];
    });
    ctx.setLineDash(dash);
    placed(by);
    ctx.restore();
  };
  s.later.push({ key: mv.key, slide: drawing.slide, px: fontPx(ctx.font) * Math.hypot(at.c, at.d), draw: late });
}

/**
 * Soft layers, as shares of the letter size, and how strong each is: a wide one that calms the picture, a middle one that gives the
 * letters a ground of their own, and close ones that hold their edge. A light glow needs more than a dark shadow to be seen.
 */
const SOFT = {
  dark: [[0.7, 0.5], [0.3, 0.85], [0.12, 0.8]],
  light: [[0.8, 0.8], [0.4, 1], [0.2, 1], [0.12, 1]],
} as const;
/** Creator posts: their thin serif letters blur away to almost nothing, so the close layers are laid down more than once. */
const FIRM = {
  dark: [[0.7, 0.6], [0.35, 1], [0.2, 1], [0.2, 1], [0.1, 1], [0.1, 1]],
  light: [[0.8, 0.9], [0.4, 1], [0.4, 1], [0.22, 1], [0.22, 1], [0.22, 1], [0.12, 1], [0.12, 1], [0.12, 1]],
} as const;
const SHADOW = ['shadowColor', 'shadowBlur', 'shadowOffsetX', 'shadowOffsetY'] as const;
/** Draws only the shadow of a string: the letters themselves land beside the canvas. */
function shadow(ctx: CanvasRenderingContext2D, l: Late, shade: Shade, firm: boolean) {
  const by = -2 * ctx.canvas.width;
  for (const [blur, a] of (firm ? FIRM : SOFT)[shade]) {
    ctx.save();
    ctx.shadowColor = shade === 'dark' ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`;
    ctx.shadowBlur = blur * l.px;
    ctx.shadowOffsetX = -by;
    ctx.shadowOffsetY = 0;
    // a type effect with a shadow of its own must not replace this one
    for (const k of SHADOW) Object.defineProperty(ctx, k, { configurable: true, get: () => undefined, set: () => {} });
    try {
      l.draw(by);
    } finally {
      for (const k of SHADOW) delete (ctx as Partial<CanvasRenderingContext2D>)[k];
      ctx.restore();
    }
  }
}

/** A glow or a shadow never reaches over the join: there it would be cut from one saved slide and lie on the next. */
function onSlide(ctx: CanvasRenderingContext2D, base: DOMMatrix, l: Late, draw: () => void) {
  if (l.slide === undefined) return draw();
  ctx.save();
  ctx.setTransform(base);
  ctx.beginPath();
  ctx.rect(l.slide * SLIDE_W, -1000, SLIDE_W, 4000);
  ctx.clip();
  draw();
  ctx.restore();
}

/** Paints a template with some of its words moved, with a shadow behind the fields in `shades` (`firm`: a stronger one). `ctx` carries the frame's own transform (design units). */
export function withMoves(ctx: CanvasRenderingContext2D, pieces: HomePiece[], draw: () => void, shades?: Map<string, Shade> | null, firm = false) {
  const prev = on;
  const prevDepth = depth;
  const base = ctx.getTransform();
  const byText = new Map<string, HomePiece[]>();
  for (const p of pieces) byText.set(p.text, [...(byText.get(p.text) ?? []), p]);
  const s: State = { ctx, base, inv: base.inverse(), byText, moved: pieces.filter((p) => p.move), later: [] };
  on = s;
  depth = 0;
  ctx.fillText = function (this: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth?: number) {
    const fill = () => (maxWidth === undefined ? CanvasRenderingContext2D.prototype.fillText.call(this, text, x, y) : CanvasRenderingContext2D.prototype.fillText.call(this, text, x, y, maxWidth));
    if (!text || !moving(this)) return fill();
    const w = Math.min(this.measureText(text).width, maxWidth ?? Infinity);
    const a = this.textAlign;
    intercept(this, text, a === 'center' ? x - w / 2 : a === 'right' || a === 'end' ? x - w : x, y, w, fill);
  };
  try {
    draw();
    if (peek.take) return peek.take(ctx, s.later);
    // all shadows first, so none falls on letters
    if (shades?.size)
      for (const l of s.later) {
        // a word repeated on several slides is judged on each (`2/head@body`)
        const shade = l.key ? (shades.get(`${l.slide}/${l.key}`) ?? shades.get(l.key)) : undefined;
        if (shade) onSlide(ctx, base, l, () => shadow(ctx, l, shade, firm));
      }
    for (const l of s.later) onSlide(ctx, base, l, () => l.draw());
  } finally {
    delete (ctx as { fillText?: unknown }).fillText;
    on = prev;
    depth = prevDepth;
  }
}
