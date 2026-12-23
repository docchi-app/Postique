/*
 * Words with a line break the person typed (Enter).
 *
 * `cleanText` tidies the breaks for drawing only (the draft keeps them as typed). The shared painters (`paintText`,
 * `paintUnits`, `spaced`) hand a string with a break to `multi`, which draws it line by line. Where the extra line goes is
 * decided from measured boxes: a dry run (engine/render.ts) collects every piece of text, and `solve` finds each block
 * room below, else above, else makes its letters smaller. With no break in any field nothing here runs.
 */
import { fontPx, reachDown, reachUp, textLog } from './textlog';

/** Most lines a typed text is drawn on; more are joined onto the last one, so no word is ever dropped. */
export const MAX_LINES = 3;

export const hasBreak = (s: string) => s.includes('\n') || s.includes('\r');

/** Outer breaks trimmed, blank lines collapsed, at most MAX_LINES lines. A string without a break is returned untouched. */
export function cleanBreaks(s: string): string {
  if (!hasBreak(s)) return s;
  const lines = s.split(/\r\n?|\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length > MAX_LINES) lines.push(lines.splice(MAX_LINES - 1).join(' '));
  return lines.join('\n');
}

/** The number of lines the person typed (1 for no break). */
export const typedLines = (s: string) => (!s.includes('\n') ? 1 : isWrapped(s) ? s.split('\n').length : Math.min(MAX_LINES, cleanBreaks(s).split('\n').length));

/**
 * The words of fields with a wrap width (placed.ts `w`), for the frame being drawn: their lines are already decided, so no painter
 * breaks, caps or cuts them again. Kept as plain letters, line by line: templates change case and add quotes.
 */
let own: Set<string> | null = null;
const plainLines = (s: string) => s.split('\n').map((l) => l.replace(/[^\p{L}\p{M}\p{N}]+/gu, '').toLowerCase()).join('\n');
export const isWrapped = (s: string) => !!own && own.has(plainLines(s));
/** Runs `draw` with these words marked as wrapped. */
export function withWrapped(words: string[] | null, draw: () => void) {
  const prev = own;
  own = words?.length ? new Set(words.map(plainLines)) : null;
  try {
    draw();
  } finally {
    own = prev;
  }
}

/** `keep`: fields whose breaks are ours (a wrap width), not typed ones: no cap. */
export function cleanText(text: Record<string, string>, keep?: string[]): Record<string, string> {
  let out: Record<string, string> | null = null;
  for (const k in text) {
    const v = text[k];
    if (typeof v === 'string' && hasBreak(v) && !keep?.includes(k)) (out ??= { ...text })[k] = cleanBreaks(v);
  }
  return out ?? text;
}

/** For comparing typed words with other words: a break counts as a space. */
export const oneSpaced = (s: string) => s.replace(/\s+/g, ' ').trim();

type Rect = { x: number; y: number; w: number; h: number };
/** A block of typed lines as measured: its first line's box, and how much taller the whole block is. Design units. */
export type Block = { str: string; core: Rect; extra: number; size: number; /** The anchored line is the last one: the rest sit above it. */ up?: boolean };
/** Where a block goes: moved by `dy` design units and drawn at `k` of its size. */
export type Fix = { core: Rect; dy: number; k: number };
export type Plan = Map<string, Fix[]>;
export type Frame = { w: number; h: number; slideW: number | null; safe: boolean };

/** What the painters do with a broken string: collect it (dry run), or draw it where `plan` says. */
export const breaks = { collect: null as Block[] | null, /** Where the dry run's photos are: typed lines must not grow onto them (words already on a photo stay there). */ photos: [] as Rect[], plan: null as Plan | null, base: null as DOMMatrix | null, frame: { w: 360, h: 640, slideW: null, safe: true } as Frame, leadK: 1 };

/** A dry run tells us where a picture goes (the box it fills, in the current transform). */
export function notePhoto(m: DOMMatrix, x: number, y: number, w: number, h: number) {
  if (!breaks.collect || !breaks.base) return;
  const d = breaks.base.inverse().multiply(m);
  const pts = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(([px, py]) => d.transformPoint(new DOMPoint(px, py)));
  const px = Math.min(...pts.map((p) => p.x));
  const py = Math.min(...pts.map((p) => p.y));
  breaks.photos.push({ x: px, y: py, w: Math.max(...pts.map((p) => p.x)) - px, h: Math.max(...pts.map((p) => p.y)) - py });
}

/** The bands the apps cover on a story (engine/safezones.ts, `story`). */
const TOP = 0.13;
const BOTTOM = 0.87;

const xOverlap = (a: Rect, b: Rect) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
const yOverlap = (a: Rect, b: Rect) => Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);

function place(b: Block, others: Rect[], frame: Frame): Fix {
  const c = b.core;
  const slide = frame.slideW ? Math.floor((c.x + c.w / 2) / frame.slideW) * frame.slideW : 0;
  // where the template would put the block
  const block: Rect = { x: c.x, y: b.up ? c.y - b.extra : c.y, w: c.w, h: c.h + b.extra };
  let lo = 6;
  let hi = frame.h - 6;
  const mid = c.y + c.h / 2;
  for (const o of others) {
    if (xOverlap(block, o) <= 2 || (frame.slideW && (o.x + o.w <= slide || o.x >= slide + frame.slideW))) continue;
    // words already sharing this line's place (a neighbour on the same row) are no guide to up or down
    if (yOverlap(c, o) > 0.65 * Math.min(c.h, o.h)) continue;
    if (o.y + o.h / 2 > mid) hi = Math.min(hi, o.y);
    else lo = Math.max(lo, o.y + o.h);
  }
  // the first line's own place is hardly taken away (line boxes are generous): the extra lines are what need new room
  lo = Math.min(lo, c.y + c.h * 0.08);
  hi = Math.max(hi, c.y + c.h * 0.92);
  // words that were clear of the app buttons stay clear of them
  if (frame.safe) {
    if (mid >= frame.h * TOP) lo = Math.max(lo, Math.min(c.y, frame.h * TOP));
    if (mid <= frame.h * BOTTOM) hi = Math.min(hi, frame.h * BOTTOM);
  }
  const room = hi - lo;
  if (room >= block.h) return { core: c, dy: Math.max(lo, Math.min(block.y, hi - block.h)) - block.y, k: 1 };
  const k = Math.max(room / block.h, Math.min(1, Math.max(0.5, 9 / b.size)));
  return { core: c, dy: Math.max(6, Math.min(lo, hi - block.h * k)) - block.y, k };
}

/** Places every collected block, top to bottom, among the other words of the frame. */
export function solve(blocks: Block[], words: Rect[], frame: Frame, plan: Plan, photos: Rect[] = []) {
  const todo = blocks.slice().sort((a, b) => a.core.y - b.core.y);
  const taken: Rect[] = [...words];
  todo.forEach((b, i) => {
    let list = plan.get(b.str);
    if (!list) plan.set(b.str, (list = []));
    // the same words drawn twice at one spot (a shadow, a colour fringe) share one place
    if (list.some((f) => Math.abs(f.core.x - b.core.x) < 14 && Math.abs(f.core.y - b.core.y) < 14)) return;
    const fix = place(b, [...taken, ...todo.slice(i + 1).map((o) => o.core), ...photos], frame);
    list.push(fix);
    taken.push({ x: b.core.x, y: b.core.y - (b.up ? b.extra : 0) + fix.dy, w: b.core.w * fix.k, h: (b.core.h + b.extra) * fix.k });
  });
}

/**
 * Draws `str` (it has a break) line by line at (x, y), the first line's baseline, with the font and alignment set on ctx.
 * `widthOf` measures one line as the caller draws it; `draw` draws one line.
 */
export function multi(ctx: CanvasRenderingContext2D, str: string, x: number, y: number, align: CanvasTextAlign, widthOf: (line: string) => number, draw: (line: string, y: number, i: number) => void, o: { lead?: number; up?: boolean } = {}) {
  const lines = str.split('\n');
  const size = fontPx(ctx.font);
  const deva = /[ऀ-ॿ]/.test(str);
  const lead = o.lead ?? size * (deva ? 1.45 : 1.14) * breaks.leadK;
  const w = Math.max(...lines.map(widthOf));
  const left = align === 'center' ? x - w / 2 : align === 'right' || align === 'end' ? x - w : x;
  const top = y - reachUp(size, str);
  const span = (lines.length - 1) * lead;
  const anchor = o.up ? y + span : y;
  // design units = the inverse of the frame's own transform, applied to where we draw now
  const base = breaks.base ?? new DOMMatrix([textLog.base, 0, 0, textLog.base, 0, 0]);
  const m = base.inverse().multiply(ctx.getTransform());
  const at = anchor - reachUp(size, str);
  const pts = [[left, at], [left + w, at], [left, anchor + reachDown(size, str)], [left + w, anchor + reachDown(size, str)]].map(([px, py]) => m.transformPoint(new DOMPoint(px, py)));
  const bx = Math.min(...pts.map((p) => p.x));
  const by = Math.min(...pts.map((p) => p.y));
  const core = { x: bx, y: by, w: Math.max(...pts.map((p) => p.x)) - bx, h: Math.max(...pts.map((p) => p.y)) - by };
  const sy = Math.hypot(m.c, m.d) || 1;
  const extra = span * sy;
  if (breaks.collect) {
    breaks.collect.push({ str, core, extra, size: size * sy, up: o.up });
    return w;
  }
  const near = breaks.plan?.get(str);
  const dist = (f: Fix) => Math.hypot(f.core.x + f.core.w / 2 - core.x - core.w / 2, f.core.y - core.y);
  const fix = near?.length ? near.reduce((a, b) => (dist(b) < dist(a) ? b : a)) : place({ str, core, extra, size: size * sy, up: o.up }, [], breaks.frame);
  ctx.save();
  if (fix.dy || fix.k !== 1) {
    ctx.translate(x, top + fix.dy / sy);
    ctx.scale(fix.k, fix.k);
    ctx.translate(-x, -top);
  }
  lines.forEach((l, i) => draw(l, y + i * lead, i));
  ctx.restore();
  return w * fix.k;
}

/** `ctx.fillText` for words the person typed: with a break they are drawn line by line. `up`: y is the last line's baseline, the rest go above. */
export function fillLines(ctx: CanvasRenderingContext2D, str: string, x: number, y: number, o: { lead?: number; up?: boolean } = {}) {
  if (!str.includes('\n')) return void ctx.fillText(str, x, y);
  // `multi` takes the first line's baseline
  const lead = o.lead ?? fontPx(ctx.font) * (/[\u0900-\u097f]/.test(str) ? 1.45 : 1.14) * breaks.leadK;
  const first = o.up ? y - (str.split('\n').length - 1) * lead : y;
  multi(ctx, str, x, first, ctx.textAlign, (l) => ctx.measureText(l).width, (l, ly) => ctx.fillText(l, x, ly), { lead, up: o.up });
}
