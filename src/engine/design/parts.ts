/* Draws the parts of a design. Photos, prints, paper and tape are the ones the paper carousels use (wave5/strip-b). */
import { easeOut, prog, soft } from '../draw';
import { graphemes, hprog, isDevanagari } from '../text';
import type { Img, SlideArgs } from '../types';
import { HAND, MONO, SANS, SERIF, f } from '../../templates/fonts';
import { fitLines, paintLines, rise } from '../../templates/wave0/kit';
import { fill, footShade, paperTape, print, shadow, sheet } from '../../templates/wave5/strip-b';
import type { Near } from './place';
import { MIN_WORD, type Box, type FreePart, type LinePart, type Part, type PhotoPart, type SheetPart, type TapePart, type WordPart } from './types';

export type Look = { ink: string; paper: string };
const colour = (c: string, look: Look, a: SlideArgs) => (c === 'ink' ? look.ink : c === 'paper' ? look.paper : c === 'accent' ? a.accent : c);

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
  return parts.flatMap((p): FreePart[] => {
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
  });
}

/* ── Painting ──────────────────────────────────────────────────────────────────────────────────────────── */

/** 0: the ground, under every print of the post. 1: prints, tape, lines. 2: words. */
export const passOf = (p: FreePart) => (p.kind === 'word' ? 2 : (p.kind === 'photo' && p.frame === 'full') || (p.kind === 'sheet' && !p.over) ? 0 : 1);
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

/** The white paper round a photo's picture. */
const rim = ({ frame, w, h }: PhotoPart) => (frame === 'print' ? Math.max(5, Math.min(w, h) * 0.04) : frame === 'instant' ? w * 0.055 : frame === 'booth' ? Math.min(w, h) * 0.065 : 0);
/** The picture inside its paper, from the part's top left corner. */
export function pictureOf(p: PhotoPart): Box {
  const b = rim(p);
  return { x: b, y: b, w: p.w - b * 2, h: p.h - b - (p.frame === 'instant' ? p.w * 0.19 : b) };
}

/** `again`: the post already shows this photo big. A blur in a white print looks like a bad print, so there it is sharp in black and white. */
export function drawPhoto(a: SlideArgs, p: PhotoPart, photo: Img | undefined, again: boolean, order: number, near?: Near) {
  const { ctx } = a;
  const k = prog(a.t, 0.08 + order * 0.1, 0.7, easeOut);
  const lift = p.frame === 'full' ? 0 : (1 - k) * 14;
  if (k <= 0) return;
  const white = p.frame === 'print' || p.frame === 'instant' || p.frame === 'booth' || !!p.onPaper;
  const blur = !!p.blur || (again && !white);
  const img = blur ? blurred(photo) : photo;
  const { w, h } = p;
  const spot = { s: 0, x: p.x, y: p.y, w, h, zoom: p.zoom, fy: p.fy, bw: p.bw || (again && white), dim: p.dim, near: near && !blur ? { ...near, lift } : undefined };
  centred(
    a,
    p,
    () => {
      ctx.globalAlpha *= Math.min(1, k * 1.4);
      if (p.frame === 'print') return print(ctx, img, { ...spot, b: rim(p) });
      if (p.frame === 'instant') return print(ctx, img, { ...spot, b: rim(p), bb: w * 0.19 });
      let [pw, ph] = [w, h];
      if (p.frame === 'booth') {
        shadow(ctx, 'rect', w, h, 8, 3, 'rgba(40,30,20,0.2)');
        ctx.fillStyle = '#FBFAF6';
        ctx.fillRect(-w / 2, -h / 2, w, h);
        const m = rim(p);
        [pw, ph] = [w - m * 2, h - m * 2];
      }
      ctx.beginPath();
      ctx.rect(-pw / 2, -ph / 2, pw, ph);
      ctx.clip();
      fill(ctx, img, { ...spot, w: pw, h: ph });
      if (p.shade && !photo?.ph) {
        if (p.shade === 'top') ctx.rotate(Math.PI);
        footShade(ctx, pw, ph, Math.min(190, ph * 0.6));
      }
    },
    lift,
  );
}

export function drawSheet(a: SlideArgs, p: SheetPart, look: Look) {
  const { ctx } = a;
  const col = colour(p.col, look, a);
  centred(a, p, () => {
    if (p.shadow) shadow(ctx, 'rect', p.w, p.h, 9, 3, 'rgba(50,38,20,0.24)');
    if (p.paper) return sheet(ctx, -p.w / 2, -p.h / 2, p.w, p.h, col, undefined, 0.5);
    ctx.fillStyle = col;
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

const FACE = { hand: HAND, serif: SERIF, sans: SANS, mono: MONO };
const leadOf = (w: WordPart) => w.lead ?? (w.face === 'serif' ? 0.98 : w.face === 'hand' ? 0.92 : 1.4);

/** The word as it will be painted: its font, sizes and lines. */
export function layWord(ctx: CanvasRenderingContext2D, w: WordPart, s: string) {
  const make = (n: number) => f(w.weight ?? (w.face === 'serif' || w.face === 'mono' ? 400 : 500), n, FACE[w.face], w.italic);
  // Hindi falls back to a taller, heavier face in these two: it starts smaller, for the same weight on the page.
  const deva = (w.face === 'hand' || w.face === 'serif') && isDevanagari(s) ? 0.78 : 1;
  const size = Math.max(MIN_WORD, w.size * deva);
  const min = Math.min(size, Math.max(MIN_WORD, (w.min ?? w.size * 0.62) * deva));
  const fit = (from: number) => fitLines(ctx, make, s, w.w, w.lines ?? 1, from, min, leadOf(w), 'design ' + w.key);
  let l = fit(size);
  // fitLines steps by 2, so it can cut the words before it has tried the smallest size, and typed lines can take it under the floor.
  const cut = () => !s.includes('…') && l.lines.some((x) => x.includes('…'));
  if (l.size !== min && (cut() || l.size < MIN_WORD)) l = fit(min);
  return { make, size, min, l, cut: cut() };
}

/** The text's left edge from its anchor. */
const leftOf = (w: WordPart, wide: number) => (w.align === 'center' ? -wide / 2 : w.align === 'right' ? -wide : 0);

/** Loose letters: where each one goes, or undefined when they do not fit on one line. */
export function layLoose(ctx: CanvasRenderingContext2D, w: WordPart, s: string) {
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

export function drawWord(a: SlideArgs, w: WordPart, look: Look, order: number) {
  const s = (a.text[w.key] ?? '').trim();
  if (!s) return;
  const { ctx, t } = a;
  const start = 0.35 + order * 0.15;
  ctx.save();
  ctx.fillStyle = colour(w.col ?? 'ink', look, a);
  const loose = w.loose?.length && !s.includes('\n') ? layLoose(ctx, w, s) : undefined;
  if (loose) {
    ctx.translate(a.x + w.x, w.y);
    if (w.rot) ctx.rotate(w.rot);
    ctx.font = loose.font;
    ctx.textAlign = 'left';
    const left = leftOf(w, loose.wide);
    rise(ctx, hprog(prog(t, start, 0.6)), 8, () => loose.at.forEach((g) => g.c.trim() && ctx.fillText(g.c, left + g.x, g.y)));
  } else {
    const { l } = layWord(ctx, w, s);
    ctx.textAlign = w.align ?? 'left';
    ctx.translate(a.x + w.x, w.up ? w.y - (l.lines.length - 1) * l.lead : w.y);
    if (w.rot) ctx.rotate(w.rot);
    rise(ctx, hprog(prog(t, start, 0.6)), 8, () => paintLines(ctx, l, 0, 0, { t, start }, w.up));
  }
  ctx.restore();
}
