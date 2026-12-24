/* Draws the parts of a design. Photos, prints, paper and tape are the ones the paper carousels use (wave5/strip-b). */
import { easeOut, prog, soft } from '../draw';
import { graphemes, hprog, isDevanagari, paintText } from '../text';
import { currentStyle } from '../typestyle';
import type { Img, SlideArgs } from '../types';
import { DISPLAY, HAND, MONO, SANS, SERIF, f } from '../../templates/fonts';
import { fitLines, paintLines, rise, type Lines } from '../../templates/wave0/kit';
import { isDark, surfaceFill, type Surface } from './surfaces';
import { photoShape } from '../luma';
import { outline, type PhotoShape } from '../shapes';
import type { ShadowTrace } from '../../templates/wave0/kit';
import { fill, footShade, paperFill, paperTape, print, shadow, torn, trace, type Spot, type Torn } from '../../templates/wave5/strip-b';
import { HINDI_LIFT, areaOf, type Area } from './pull';
import { hindiFace } from './hindi';
import { WIPED, keepPane, layFog, throughFog, type Placed } from './fog';
import { inked as printed, isInked } from './ink';
import { awaits, isOwn, ownFont, ownLead } from './latin';
import type { Near } from './place';
import { ripPaper, stampPaper, stampRim } from './edge';
import { MIN_WORD, type Box, type FreePart, type Hole, type LinePart, type Part, type PhotoPart, type SheetPart, type TapePart, type WordPart } from './types';

export type Look = { ink: string; paper: string };
export const colour = (c: string, look: Look, a: Pick<SlideArgs, 'accent'>) => (c === 'ink' ? look.ink : c === 'paper' ? look.paper : c === 'accent' ? a.accent : c);

/* ── Shortcuts ─────────────────────────────────────────────────────────────────────────────────────────── */

/** Boxes given inside `b` (from its top left corner), turned with it. */
function inside(b: Box, cells: Box[]): Box[] {
  const r = b.rot ?? 0;
  const [cos, sin] = [Math.cos(r), Math.sin(r)];
  return cells.map((c) => {
    const dx = c.x + c.w / 2 - b.w / 2;
    const dy = c.y + c.h / 2 - b.h / 2;
    return { x: b.x + b.w / 2 + dx * cos - dy * sin - c.w / 2, y: b.y + b.h / 2 + dx * sin + dy * cos - c.h / 2, w: c.w, h: c.h, ...(r ? { rot: r } : {}) };
  });
}
/** Lengths that share `total` with `gap` between them, each with its start. */
function shares(list: number[], total: number, gap: number) {
  const sum = list.reduce((a, b) => a + b, 0);
  const room = total - gap * (list.length - 1);
  let at = 0;
  return list.map((s) => {
    const len = (s / sum) * room;
    const from = at;
    at += len + gap;
    return { from, len };
  });
}
const same = (n: number) => Array.from({ length: n }, () => 1);

/** Shortcuts become the free parts they stand for. */
export function expand(parts: Part[]): FreePart[] {
  return onCards(
    parts.flatMap((p, set): FreePart[] => {
      const made = 'group' in p && p.group ? open(p).map((q) => (q.kind === 'photo' ? { ...q, group: p.group } : q)) : open(p);
      return made.length > 1 ? made.map((q) => (q.kind === 'photo' || q.kind === 'sheet' ? { ...q, set } : q)) : made;
    }),
  );
}
/** A photo that lies wholly on a sheet smaller than the slide is a print stuck on a card. A sheet as big as the slide is its ground. */
function onCards(parts: FreePart[]): FreePart[] {
  const cards = parts.flatMap((p, i) => (p.kind === 'sheet' && (p.w < 360 || p.h < 450) ? [{ a: areaOf(p), i, over: p.over, z: p.z ?? 0 }] : []));
  if (!cards.length) return parts;
  return parts.map((p, i) => {
    if (p.kind !== 'photo' || p.frame === 'full' || p.onPaper) return p;
    const a = areaOf(p);
    const on = cards.some((c) => (!c.over || (p.z ?? 0) > c.z || ((p.z ?? 0) === c.z && i > c.i)) && a.x0 >= c.a.x0 && a.y0 >= c.a.y0 && a.x1 <= c.a.x1 && a.y1 <= c.a.y1);
    return on ? { ...p, onPaper: true } : p;
  });
}
function open(p: Part): FreePart[] {
  if (p.kind === 'contact' && p.sheet) {
    const m = Math.min(p.w, p.h) * 0.07;
    const { x, y, w, h, rot } = p;
    const [room] = inside(p, [{ x: m, y: m, w: w - m * 2, h: h - m * 2 }]);
    const cells = expand([{ ...p, ...room, sheet: false }]) as PhotoPart[];
    return [{ kind: 'sheet', x, y, w, h, rot, col: '#FBFAF6', over: true, shadow: true }, ...cells.map((c) => ({ ...c, onPaper: true }))];
  }
  if (p.kind === 'contact' || p.kind === 'grid') {
    const cols = shares(p.kind === 'grid' ? p.cols : same(p.cols), p.w, p.gap);
    const rows = shares(p.kind === 'grid' ? p.rows : same(p.rows), p.h, p.gap);
    const cells = rows.flatMap((r) => cols.map((c) => ({ x: c.from, y: r.from, w: c.len, h: r.len })));
    return inside(p, cells).map((b, i) => ({ kind: 'photo', frame: 'thin', ...b, ...(p.kind === 'contact' && p.bw && !p.colour?.includes(i) ? { bw: true } : {}) }));
  }
  if (p.kind === 'strip') {
    const across = p.dir === 'across';
    const m = (across ? p.h : p.w) * 0.065;
    const run = shares(same(p.n), (across ? p.w : p.h) - m * 2, m * 0.75);
    const cells = run.map((s) => (across ? { x: m + s.from, y: m, w: s.len, h: p.h - m * 2 } : { x: m, y: m + s.from, w: p.w - m * 2, h: s.len }));
    const { x, y, w, h, rot } = p;
    return [{ kind: 'sheet', x, y, w, h, rot, col: '#FBFAF6', over: true, shadow: true }, ...inside(p, cells).map((b): PhotoPart => ({ kind: 'photo', frame: 'thin', onPaper: true, ...b, ...(p.bw ? { bw: true } : {}) }))];
  }
  return [p];
}

/** The parts as they stand for a wide photo; the same list when none has other values for it. */
export const widened = <P extends Part>(parts: P[]): P[] => (parts.some((p) => 'wide' in p) ? parts.map((p) => ('wide' in p && p.wide ? { ...p, ...p.wide, wide: undefined } : p)) : parts);

/* ── Painting ──────────────────────────────────────────────────────────────────────────────────────────── */

/** 0: the ground, under every print of the post. 1: prints, tape, lines. 2: words. */
export const passOf = (p: FreePart) => (p.kind === 'word' ? (p.under ? 1 : 2) : (p.kind === 'photo' && p.frame === 'full') || (p.kind === 'sheet' && !p.over) ? 0 : 1);
export const PASSES = 3;

function centred(a: SlideArgs, b: Box, draw: () => void, lift = 0) {
  const { ctx } = a;
  ctx.save();
  ctx.translate(a.x + b.x + b.w / 2, b.y + b.h / 2 + lift);
  if (b.rot) ctx.rotate(b.rot);
  draw();
  ctx.restore();
}

/** `soft` keeps only the picture; the rest (the crop the person chose, faces, focus point) has to come along. */
const blurred = (img: Img | undefined) => (img && !img.ph ? { ...img, el: soft(img)!.el, of: img } : img);

/** Parts come in one after another. On a full slide they follow faster, so the last one is there well before a picture is saved (3.2 s): from 26 photos and tapes, or 16 words, on. */
export const waitOf = (p: FreePart, order: number, count: number) => order * (p.kind === 'word' ? Math.min(0.15, 2.1 / (count - 1)) : Math.min(0.1, 2.4 / (count - 1)));

/** The white paper round a photo's picture. A torn photo runs a little past its box instead. */
const rim = ({ frame, w, h, torn, edge, rip }: PhotoPart) => (frame === 'stamp' ? stampRim(w, h) : rip ? -6 : frame === 'print' || (edge && (frame === 'circle' || frame === 'arch')) ? Math.max(5, Math.min(w, h) * 0.04) : frame === 'instant' ? w * 0.055 : frame === 'booth' ? Math.min(w, h) * 0.065 : frame === 'thin' && torn ? -6 : 0);
/** The picture inside its paper, from the part's top left corner. */
export function pictureOf(p: PhotoPart): Box {
  const b = rim(p);
  return { x: b, y: b, w: p.w - b * 2, h: p.h - b - (p.frame === 'instant' ? p.w * 0.19 : b) };
}

/** What the picture of a photo is cut to, from the size of that picture (inside any paper edge). */
export function cutOf(p: PhotoPart, { w, h }: { w: number; h: number } = pictureOf(p)): PhotoShape {
  if (p.frame === 'circle') return 'round';
  if (p.frame !== 'arch') return 'rect';
  const point = p.top === 'point';
  return { arch: Math.min(1, (w * (point ? 0.62 : 0.5)) / h), point };
}

/** The shape's line, as a path and as what casts its shadow. */
const edgeOf = (shape: PhotoShape): ShadowTrace => (g, x, y, w, h) => trace(g, outline(shape, w, h).map(([u, v]) => [u + x + w / 2, v + y + h / 2]));
const traces = new Map<string, ShadowTrace>();
/** The same function for the same shape: shadows are kept by it. */
function traceOf(shape: PhotoShape) {
  const key = JSON.stringify(shape);
  let t = traces.get(key);
  if (!t) traces.set(key, (t = edgeOf(shape)));
  return t;
}

/** A circle or an arch: its paper edge and shadow when it has them, then the picture cut to the shape. */
function drawCut(ctx: CanvasRenderingContext2D, p: PhotoPart, img: Img | undefined, spot: Spot, shaded: boolean) {
  const { w, h } = p;
  const inner = pictureOf(p);
  const shape = cutOf(p, inner);
  if (p.edge) {
    const whole = traceOf(cutOf(p, p));
    shadow(ctx, whole, w, h, 10, 3.5, 'rgba(50,38,20,0.24)');
    shadow(ctx, whole, w, h, 2, 0.8, 'rgba(50,38,20,0.22)');
    ctx.beginPath();
    whole(ctx, -w / 2, -h / 2, w, h);
    ctx.fillStyle = '#FDFCF8';
    ctx.fill();
  }
  ctx.beginPath();
  trace(ctx, outline(shape, inner.w, inner.h));
  ctx.clip();
  photoShape(shape);
  fill(ctx, img, { ...spot, w: inner.w, h: inner.h });
  photoShape('rect');
  if (p.shade && shaded) {
    if (p.shade === 'top') ctx.rotate(Math.PI);
    footShade(ctx, inner.w, inner.h, Math.min(190, inner.h * 0.6));
  }
}

/** A photo with paper round it: shown again it turns grey, not blurred. */
export const isWhite = (p: PhotoPart) => p.frame === 'print' || p.frame === 'instant' || p.frame === 'booth' || !!p.onPaper || (!!p.edge && (p.frame === 'circle' || p.frame === 'arch'));

/** `wait`: seconds before it comes in. `again`: the post already shows this photo big. A blur in a white print looks like a bad print, so there it is sharp in black and white. */
export function drawPhoto(a: SlideArgs, p: PhotoPart, photo: Img | undefined, again: boolean, wait: number, near?: Near) {
  const { ctx } = a;
  const k = prog(a.t, 0.08 + wait, 0.7, easeOut);
  const lift = p.frame === 'full' ? 0 : (1 - k) * 14;
  if (k <= 0) return;
  const white = isWhite(p);
  // The same photo in ink again is a pasted row of posters: it stays sharp.
  const blur = !!p.blur || (again && !white && !p.ink && p.frame !== 'stamp' && !p.fog);
  const shown = blur ? blurred(photo) : photo;
  const img = isInked(p) ? printed(shown, p) : shown;
  const { w, h } = p;
  const spot = { s: 0, x: p.x, y: p.y, w, h, zoom: p.zoom, fy: p.fy, bw: (p.bw && !p.onto) || (again && white && !p.ink), dim: p.dim ?? (p.fog ? WIPED : undefined), near: near && !blur ? { ...near, lift, top: p.top0 } : undefined };
  centred(
    a,
    p,
    () => {
      ctx.globalAlpha *= Math.min(1, k * 1.4);
      if (p.stand) {
        // Where the foot touches: a dark line close under it, and a wide soft one.
        ctx.save();
        ctx.translate(0, h / 2 - 2);
        shadow(ctx, 'rect', w * 0.98, 5, 9, 4, 'rgba(24,16,8,0.34)');
        shadow(ctx, 'rect', w * 0.995, 3, 2, 1.6, 'rgba(24,16,8,0.5)');
        ctx.restore();
      }
      if (p.onto && !photo?.ph) ctx.globalCompositeOperation = 'multiply';
      if (p.frame === 'print') return print(ctx, img, { ...spot, b: rim(p) });
      if (p.frame === 'instant') return print(ctx, img, { ...spot, b: rim(p), bb: w * 0.19 });
      if (p.frame === 'circle' || p.frame === 'arch') return drawCut(ctx, p, img, spot, !photo?.ph);
      let [pw, ph] = [w, h];
      if (p.frame === 'stamp') {
        stampPaper(ctx, w, h);
        [pw, ph] = [w - rim(p) * 2, h - rim(p) * 2];
      }
      if (p.frame === 'booth') {
        shadow(ctx, 'rect', w, h, 8, 3, 'rgba(40,30,20,0.2)');
        ctx.fillStyle = '#FBFAF6';
        ctx.fillRect(-w / 2, -h / 2, w, h);
        const m = rim(p);
        [pw, ph] = [w - m * 2, h - m * 2];
      }
      ctx.beginPath();
      if (p.rip || p.ripCorner) {
        ripPaper(ctx, w, h, p);
        if (p.rip) [pw, ph] = [w + 12, h + 12];
      } else if (p.torn && p.frame === 'thin') {
        const e = tornBox(w, h, p.torn);
        shadow(ctx, e.trace, w, h, 7, 3, 'rgba(40,30,20,0.26)');
        ctx.beginPath();
        trace(ctx, e.paper);
        ctx.fillStyle = '#FBFAF6';
        ctx.fill();
        ctx.beginPath();
        trace(ctx, e.photo);
        [pw, ph] = [w + 12, h + 12];
      } else ctx.rect(-pw / 2, -ph / 2, pw, ph);
      ctx.clip();
      let at: Placed | undefined;
      fill(ctx, img, { ...spot, w: pw, h: ph, ...(p.fog && { placed: (el, x, y, pic, tall) => (at = { el, x: x + pw / 2, y: y + ph / 2, w: pic, h: tall }) }) });
      if (p.fog && at) keepPane(ctx, a.i, at, p);
      if (p.fog && at) layFog(ctx, p.fog, at, pw, ph, photo?.info && photo.info.state !== 'pending' ? photo.info.faces : undefined);
      if (p.shade && !photo?.ph) {
        if (p.shade === 'top') ctx.rotate(Math.PI);
        footShade(ctx, pw, ph, Math.min(190, ph * 0.6));
      }
    },
    lift,
  );
}

const edges = new Map<string, Torn>();
/** The same box always tears the same way. */
function tornBox(w: number, h: number, sides: string) {
  const key = `${w} ${h} ${sides}`;
  let e = edges.get(key);
  if (!e) {
    if (edges.size > 60) edges.clear();
    edges.set(key, (e = torn(w, h, sides, Math.round(w * 7 + h * 3), 6, 5)));
  }
  return e;
}
/** Paper in this colour: with fibres, or without where they would look like hairs. */
export const paperOn = (ctx: CanvasRenderingContext2D, col: string, surface?: Surface) => (surface ? surfaceFill(ctx, surface, col) : isDark(col) ? surfaceFill(ctx, 'dark', col) : paperFill(ctx, col, undefined, 0.5));

/** What a window is cut to. */
export const holeCut = (o: Hole): PhotoShape => (o.shape === 'round' ? 'round' : o.shape ? { arch: Math.min(1, (o.w * (o.shape === 'point' ? 0.62 : 0.5)) / o.h), point: o.shape === 'point' } : 'rect');

/** The windows of a sheet as one path, from the sheet's middle. */
function holePath(ctx: CanvasRenderingContext2D, p: SheetPart, holes = p.holes ?? []) {
  for (const o of holes) {
    const [cx, cy, r] = [o.x + o.w / 2 - p.w / 2, o.y + o.h / 2 - p.h / 2, o.rot ?? 0];
    const [cos, sin] = [Math.cos(r), Math.sin(r)];
    trace(ctx, outline(holeCut(o), o.w, o.h).map(([u, v]) => [cx + u * cos - v * sin, cy + u * sin + v * cos]));
  }
}

/** A sheet with windows: whatever is under it shows through them, in the shadow of the sheet's own edge. */
function drawCutSheet(ctx: CanvasRenderingContext2D, p: SheetPart, paint: () => string | CanvasPattern) {
  const e = p.torn ? tornBox(p.w, p.h, p.torn) : undefined;
  if (p.shadow) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(-p.w / 2 - 60, -p.h / 2 - 60, p.w + 120, p.h + 120);
    holePath(ctx, p);
    ctx.clip('evenodd');
    shadow(ctx, e?.trace ?? 'rect', p.w, p.h, 9, 3, 'rgba(50,38,20,0.24)');
    ctx.restore();
  }
  for (const o of p.holes!) {
    ctx.save();
    ctx.beginPath();
    holePath(ctx, p, [o]);
    ctx.clip();
    // Strokes along the edge, thinner and thinner: a soft shadow with no filter (iPhones have none), the same at every size.
    ctx.translate(0, 2);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(30,20,8,0.075)';
    for (let k = 7; k > 0; k--) {
      ctx.lineWidth = k * 2.2;
      ctx.beginPath();
      holePath(ctx, p, [o]);
      ctx.stroke();
    }
    ctx.restore();
  }
  if (e) {
    ctx.beginPath();
    trace(ctx, e.paper);
    holePath(ctx, p);
    ctx.fillStyle = '#FBFAF6';
    ctx.fill('evenodd');
  }
  ctx.beginPath();
  if (e) trace(ctx, e.photo);
  else ctx.rect(-p.w / 2, -p.h / 2, p.w, p.h);
  holePath(ctx, p);
  ctx.fillStyle = paint();
  ctx.fill('evenodd');
  // The cut edge catches the light.
  ctx.beginPath();
  holePath(ctx, p);
  ctx.strokeStyle = 'rgba(255,252,244,0.5)';
  ctx.lineWidth = 0.7;
  ctx.stroke();
}

export function drawSheet(a: SlideArgs, p: SheetPart, look: Look) {
  const { ctx } = a;
  const col = colour(p.col, look, a);
  centred(a, p, () => {
    if (p.holes?.length) return drawCutSheet(ctx, p, () => (p.paper || p.surface ? paperOn(ctx, col, p.surface) : col)!);
    const e = p.torn ? tornBox(p.w, p.h, p.torn) : undefined;
    if (p.shadow) shadow(ctx, e?.trace ?? 'rect', p.w, p.h, 9, 3, 'rgba(50,38,20,0.24)');
    if (e) {
      // The paper's white core shows along the tear.
      ctx.beginPath();
      trace(ctx, e.paper);
      ctx.fillStyle = '#FBFAF6';
      ctx.fill();
      ctx.beginPath();
      trace(ctx, e.photo);
    }
    ctx.fillStyle = p.paper || p.surface ? paperOn(ctx, col, p.surface) : col;
    if (e) return ctx.fill();
    ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
  });
}

export function drawTape(a: SlideArgs, p: TapePart, look: Look, seed: number) {
  centred(a, p, () => paperTape(a.ctx, p.w, p.h, colour(p.col ?? 'rgba(232,220,188,0.78)', look, a), seed));
}

export function drawLine(a: SlideArgs, p: LinePart, look: Look) {
  const { ctx } = a;
  ctx.save();
  ctx.strokeStyle = colour(p.col, look, a);
  ctx.lineWidth = p.width;
  ctx.beginPath();
  ctx.moveTo(a.x + p.x1, p.y1);
  ctx.lineTo(a.x + p.x2, p.y2);
  ctx.stroke();
  ctx.restore();
}

const FACE = { hand: HAND, serif: SERIF, sans: SANS, mono: MONO, display: DISPLAY };
const leadOf = (w: WordPart) => w.lead ?? (isOwn(w.face) ? ownLead(w.face) : w.face === 'serif' ? 0.98 : w.face === 'hand' ? 0.92 : w.face === 'display' ? 1.15 : 1.4);

type Laid = { make: (n: number) => string; size: number; min: number; l: Lines; cut: boolean; dy?: number; box?: Area; /** `thicken`: the shift that keeps the line inside the room, and its width. */ dx?: number; thick?: number };
type Inked = { l: Lines; /** The baseline's shift. */ dy: number; /** The letters, from the word's (x, y), before any turn. */ box: Area };
const inked = new Map<string, Inked>();
/** A word with `ink`: the largest letters, on one line or more, whose real height and width fit its room. The baseline gives way before the size does. */
function layInk(ctx: CanvasRenderingContext2D, w: WordPart, [up, down]: [number, number], make: (n: number) => string, s: string, cap: number, lead: number): Inked {
  ctx.font = make(100);
  // The width is in the key: a font that comes in later is measured again.
  const key = [ctx.font, ctx.measureText(s).width, s, up, down, cap, lead, w.w, w.lines, w.align, w.hang].join('|');
  const had = inked.get(key);
  if (had) return had;
  const lay = (n: number, rows: number) => {
    const l = fitLines(ctx, make, s, w.w, rows, n, n, lead, 'design ' + w.key);
    ctx.font = make(l.size);
    const ms = l.lines.map((line) => ctx.measureText(line));
    const top = Math.max(...ms.map((m, i) => m.actualBoundingBoxAscent - i * l.lead));
    const foot = Math.max(...ms.map((m, i) => m.actualBoundingBoxDescent + i * l.lead));
    const wide = Math.max(...ms.map((m) => m.width));
    return { l, top, foot, wide, ok: top + foot <= up + down && wide <= w.w + 0.5 && l.size >= n - 0.01 && (s.includes('…') || !l.lines.some((x) => x.includes('…'))) };
  };
  const floor = s.includes('\n') ? 8 : MIN_WORD;
  let best = lay(floor, 1);
  for (let rows = 1; rows <= (w.lines ?? 1); rows++) {
    let [lo, hi, at] = [floor, cap, lay(cap, rows)];
    if (!at.ok) {
      at = lay(floor, rows);
      for (let i = 0; at.ok && i < 9; i++) {
        const mid = (lo + hi) / 2;
        const k = lay(mid, rows);
        if (k.ok) [lo, at] = [mid, k];
        else hi = mid;
      }
    }
    // One more line must be worth it.
    if (at.ok && (!best.ok || at.l.size > best.l.size * 1.15 || rows === 1)) best = at;
    else if (!best.ok && at.top + at.foot <= up + down) best = at;
  }
  const { l, top, foot, wide } = best;
  const from = w.hang ? up * (l.size / cap - 1) : 0;
  const dy = Math.max(top - up, Math.min(down - foot, from));
  const x0 = w.align === 'center' ? -wide / 2 : w.align === 'right' ? -wide : 0;
  const out = { l, dy, box: { x0, x1: x0 + wide, y0: dy - top, y1: dy + foot } };
  if (inked.size > 400) inked.clear();
  inked.set(key, out);
  return out;
}

/** Two words that name each other in `apart`: the part of their size that keeps their letters from meeting. On one line each when that leaves both large enough: a short word stays big beside a long one. */
function apartBy(ctx: CanvasRenderingContext2D, w: WordPart, s: string, o: WordPart, t: string): Pick<WordPart, 'size' | 'lines'> {
  for (const one of [true, false])
    for (let k = 1; k > 0.3; k -= 0.04) {
      const [a, b] = [[w, s] as const, [o, t] as const].map(([p, x]) => {
        const { l, box: q } = layWord(ctx, { ...p, size: p.size * k, ...(one && { lines: 1 }) }, x);
        return q && { x0: q.x0 + p.x, x1: q.x1 + p.x, y0: q.y0 + p.y, y1: q.y1 + p.y, size: l.size };
      });
      if (one && a && b && Math.min(a.size, b.size) < 36) break;
      if (!a || !b || a.x0 > b.x1 + 8 || b.x0 > a.x1 + 8 || a.y0 > b.y1 + 6 || b.y0 > a.y1 + 6) return { size: w.size * k, lines: one ? 1 : w.lines };
    }
  return { size: w.size * 0.3, lines: w.lines };
}

/** A thickened word is measured as a thin one in a smaller room: `e` less on every side. */
const thinned = (w: WordPart, e: number): WordPart => ({ ...w, thicken: undefined, w: w.w - e * 2, ...(w.ink ? { ink: [w.ink[0] - e, w.ink[1] - e] as [number, number] } : {}) });
/** How far the letters' line reaches out at this size: smaller letters get a thinner one, or they would fill up. */
const reachAt = (w: WordPart, size: number) => ((w.thicken ?? 0) / 2) * Math.min(1, size / w.size);

/** The word as it will be painted: its font, sizes and lines. `box` holds the thickened letters. */
export function layWord(ctx: CanvasRenderingContext2D, w: WordPart, s: string): Laid {
  if (w.thicken) {
    const k = layWord(ctx, thinned(w, w.thicken / 2), s);
    const e = reachAt(w, k.l.size);
    const dx = w.align === 'center' ? 0 : w.align === 'right' ? -e : e;
    return { ...k, dx, thick: e * 2, ...(k.box ? { box: { x0: k.box.x0 + dx - e, x1: k.box.x1 + dx + e, y0: k.box.y0 - e, y1: k.box.y1 + e } } : {}) };
  }
  const weight = w.weight ?? (w.face === 'serif' || w.face === 'mono' ? 400 : w.face === 'display' ? 900 : 500);
  const hindi = isDevanagari(s);
  // A type style the person picked brings its own Hindi face.
  const mate = hindi && currentStyle().pack === 'original' ? hindiFace(w) : undefined;
  // Devanagari has no italic here: a slant made by the browser would bend its top line.
  const face = w.face;
  const make = (n: number) => (isOwn(face) ? ownFont(face, n, hindi) : mate ? `${weight} ${n}px ${mate.stack}` : f(weight, n, FACE[face], w.italic));
  // Hindi letters are taller for the same size, more so in the stand-in: it starts smaller, for the same weight on the page.
  const deva = hindi && (w.face === 'hand' || w.face === 'serif' || isOwn(w.face)) ? (mate?.k ?? 0.78) * (w.hindi ?? 1) : hindi ? (w.hindi ?? 1) : 1;
  const lead = mate ? Math.max(mate.lead, w.lead ?? 0) : hindi && isOwn(w.face) ? Math.max(1.3, w.lead ?? 0) : leadOf(w);
  const size = Math.max(MIN_WORD, w.size * deva);
  const min = Math.min(size, Math.max(MIN_WORD, (w.min ?? w.size * 0.62) * deva));
  const fit = (from: number) => fitLines(ctx, make, s, w.w, w.lines ?? 1, from, min, lead, 'design ' + w.key);
  let l = fit(size);
  // fitLines steps by 2, so it can cut the words before it has tried the smallest size, and typed lines can take it under the floor.
  const cut = () => !s.includes('…') && l.lines.some((x) => x.includes('…'));
  if (l.size !== min && (cut() || l.size < MIN_WORD)) l = fit(min);
  if (w.ink) {
    const k = layInk(ctx, w, w.ink, make, s, Math.max(MIN_WORD, w.size * (mate?.k ?? 1) * (hindi ? (w.hindi ?? 1) : 1)), lead);
    l = k.l;
    // As fitLines leaves it: the painter does not set the font again.
    ctx.font = make(l.size);
    return { make, size, min, l, dy: k.dy, box: k.box, cut: cut() };
  }
  return { make, size, min, l, cut: cut() };
}

/** The text's left edge from its anchor. */
const leftOf = (w: WordPart, wide: number) => (w.align === 'center' ? -wide / 2 : w.align === 'right' ? -wide : 0);

type Loose = { font: string; at: { c: string; x: number; y: number }[]; wide: number; size: number; thick?: number };
/** Letters placed one by one, with their line counted in. */
function thicker(w: WordPart, k: Loose | undefined): Loose | undefined {
  if (!k) return undefined;
  const e = reachAt(w, k.size);
  return w.vertical ? { ...k, thick: e * 2 } : { ...k, thick: e * 2, wide: k.wide + e * 2, at: k.at.map((g) => ({ ...g, x: g.x + e })) };
}

/** Loose letters: where each one goes, or undefined when they do not fit on one line. */
export function layLoose(ctx: CanvasRenderingContext2D, w: WordPart, s: string): Loose | undefined {
  if (w.thicken) return thicker(w, layLoose(ctx, thinned(w, w.thicken / 2), s));
  const steps = w.loose!;
  const { make, size, min } = layWord(ctx, w, s);
  const letters = graphemes(s);
  for (let n = size; ; n = Math.max(min, n - 0.5)) {
    ctx.font = make(n);
    const k = n / w.size;
    let x = 0;
    const at = letters.map((c, i) => {
      const [dx, dy] = steps[i % steps.length];
      const here = { c, x, y: dy * k };
      // Spaces grow too, or the words run together.
      x += ctx.measureText(c).width + n * (c.trim() ? 0.24 : 0.5) + dx * k;
      return here;
    });
    const last = letters.length - 1;
    const wide = last < 0 ? 0 : at[last].x + ctx.measureText(letters[last]).width;
    if (wide <= w.w) return { font: make(n), at, wide, size: n };
    if (n <= min) return undefined;
  }
}

/** Spaced or stacked letters, shrunk until they fit in `w`. */
function layLetters(ctx: CanvasRenderingContext2D, w: WordPart, s: string): Loose {
  if (w.thicken) return thicker(w, layLetters(ctx, thinned(w, w.thicken / 2), s))!;
  const { make, size, min } = layWord(ctx, { ...w, lines: 1 }, s);
  const hindi = isDevanagari(s);
  const bits = w.vertical ? graphemes(s) : hindi ? s.split(/\s+/) : graphemes(s);
  const step = hindi ? 1.3 : 1;
  for (let n = size; ; n = Math.max(MIN_WORD, n - 0.5)) {
    ctx.font = make(n);
    const gap = (w.track ?? 0) * n;
    let at = 0;
    const put = bits.map((c) => {
      const here = { c, x: w.vertical ? -ctx.measureText(c).width / 2 : at, y: w.vertical ? at : 0 };
      at += w.vertical ? (c.trim() ? n * step + gap : n * 0.5) : ctx.measureText(c).width + gap * (hindi ? 2 : 1) + (hindi ? n * 0.25 : 0);
      return here;
    });
    const wide = at - gap * (hindi && !w.vertical ? 2 : 1) - (hindi && !w.vertical ? n * 0.25 : 0);
    if (wide <= w.w || n <= Math.min(min, MIN_WORD)) return { font: make(n), at: put, wide: w.vertical ? 0 : wide, size: n };
  }
}

export function drawWord(a: SlideArgs, w: WordPart, look: Look, wait: number, parts: FreePart[] = [], on?: { col: string; glow?: string }) {
  const s = (a.text[w.key] ?? '').trim();
  if (!s || awaits(w.face)) return;
  const other = w.apart && parts.find((p): p is WordPart => p.kind === 'word' && p.key === w.apart);
  const said = other && (a.text[other.key] ?? '').trim();
  if (other && said) w = { ...w, ...apartBy(a.ctx, w, s, other, said) };
  if (w.under && isDevanagari(s)) w = { ...w, y: w.y - w.size * (w.hindi ?? 1) * HINDI_LIFT };
  const { ctx, t } = a;
  const start = 0.35 + wait;
  ctx.save();
  ctx.fillStyle = on?.col ?? colour(w.col ?? 'ink', look, a);
  if (w.wiped) ctx.fillStyle = throughFog(ctx, a.i, w) ?? ctx.fillStyle;
  if (on?.glow) {
    // A shadow is measured in the canvas's own pixels: the same share of the letters in a preview and in a saved slide.
    const m = ctx.getTransform();
    ctx.shadowColor = on.glow;
    ctx.shadowBlur = Math.min(w.size * 0.5, 18) * Math.hypot(m.a, m.b);
  }
  const loose = (w.vertical || w.track) && !s.includes('\n') ? layLetters(ctx, w, s) : w.loose?.length && !s.includes('\n') ? layLoose(ctx, w, s) : undefined;
  if (loose) {
    ctx.translate(a.x + w.x, w.y);
    if (w.rot) ctx.rotate(w.rot);
    ctx.font = loose.font;
    ctx.textAlign = 'left';
    const left = w.vertical ? 0 : leftOf(w, loose.wide);
    rise(ctx, hprog(prog(t, start, 0.6)), 8, () => loose.at.forEach((g) => g.c.trim() && (loose.thick ? paintText(ctx, g.c, left + g.x, g.y, { thick: loose.thick }) : ctx.fillText(g.c, left + g.x, g.y))));
  } else {
    const { l, dy = 0, dx = 0, thick } = layWord(ctx, w, s);
    ctx.textAlign = w.align ?? 'left';
    ctx.translate(a.x + w.x, w.up ? w.y - (l.lines.length - 1) * l.lead : w.y);
    if (w.rot) ctx.rotate(w.rot);
    rise(ctx, hprog(prog(t, start, 0.6)), 8, () => paintLines(ctx, l, dx, dy, thick ? { t, start, thick, wet: w.wiped } : { t, start }, w.up));
  }
  ctx.restore();
}
