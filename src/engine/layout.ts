import { clamp, cover, grain, photoIn, print, rrect, soft } from './draw';
import { designSize, isPuzzle, type Img, type Template } from './types';

/*
 * Grid layouts. A layout is a list of cells in 0..1 of the area a template fills,
 * so the same layout works on a story and on a carousel slide. The editor turns the
 * cells plus the style toggles into rectangles in design units, and templates draw
 * their photos into those rectangles.
 */

export type Cell = {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Degrees. Scatter layouts tilt their prints. */
  rot?: number;
  /** A tile that holds text, not a photo. Always listed after the photo cells. */
  text?: boolean;
};

export type Layout = {
  id: string;
  name: string;
  nameHi: string;
  cells: Cell[];
  /** scatter: tilted prints. Spacing sets the print border and corners do not apply. */
  kind?: 'grid' | 'scatter';
  /** Puzzle layouts: how many tile rows the puzzle has. */
  rows?: number;
  /** Carousel layouts: how many slides this layout makes. Missing means the template's own count. */
  pages?: number;
  /**
   * Looks that bring their own defaults (the festive card's occasions): the colour swatch, the English words (laid over the
   * template's field values) and their Hinglish version. The editor swaps to them when this look is chosen, but only while the
   * colour or the words are still the previous look's defaults, so nothing the person typed or picked is lost.
   */
  accent?: string;
  text?: Record<string, string>;
  hinglish?: Record<string, string>;
};

export type GridSpacing = 'none' | 'thin' | 'thick';
export type GridCorners = 'sharp' | 'round';
export type GridBg = 'paper' | 'accent' | 'blur';

export type GridStyle = {
  layout: string;
  spacing: GridSpacing;
  corners: GridCorners;
  bg: GridBg;
};

export type Box = { x: number; y: number; w: number; h: number };

/** A cell in design units, ready to draw. */
export type Rect = Box & {
  /** Radians. */
  rot: number;
  /** Corner radius. */
  r: number;
  /** Scatter prints: border thickness. */
  pad: number;
  /** 0..1. Cells that are fading in or out while the layout changes. */
  a: number;
};

/** What a template draws into. `bgFrom`/`bgK` crossfade the background while it changes. */
export type ResolvedGrid = { style: GridStyle; layout: Layout; cells: Rect[]; bgFrom?: GridBg; bgK?: number };

const GAP: Record<GridSpacing, number> = { none: 0, thin: 4, thick: 10 };
const PRINT_BORDER: Record<GridSpacing, number> = { none: 4, thin: 7, thick: 11 };
const RADIUS = 10;

/** Shorthand for writing cells: [x, y, w, h, rot?]. */
export const cellsOf = (a: number[][]): Cell[] => a.map(([x, y, w, h, rot]) => (rot ? { x, y, w, h, rot } : { x, y, w, h }));

export const photoCells = (l: Layout) => l.cells.filter((c) => !c.text);
/** How many photos a layout uses. */
export const layoutSlots = (l: Layout) => photoCells(l).length;
/** The most photos any layout of a template uses. */
export const maxSlots = (ls: Layout[]) => Math.max(...ls.map(layoutSlots));

export function layoutOf(t: Template, id?: string): Layout | undefined {
  return t.layouts?.find((l) => l.id === id) ?? t.layouts?.[0];
}

/** Where a template's cells go: the whole puzzle, the template's own area, or the whole frame. */
export function gridAreaOf(t: Template, l?: Layout): Box {
  const d = designSize(t, l);
  if (isPuzzle(t)) return { x: 0, y: 0, w: d.w, h: d.h };
  return t.gridArea ?? { x: 0, y: 0, w: d.w, h: d.h };
}

/** Cells in design units with the gap (outer margin included) and corner radius applied. */
export function resolveCells(layout: Layout, area: Box, style: Pick<GridStyle, 'spacing' | 'corners'>): Rect[] {
  if (layout.kind === 'scatter') {
    return layout.cells.map((c) => ({
      x: area.x + c.x * area.w,
      y: area.y + c.y * area.h,
      w: c.w * area.w,
      h: c.h * area.h,
      rot: ((c.rot ?? 0) * Math.PI) / 180,
      r: 0,
      pad: PRINT_BORDER[style.spacing],
      a: 1,
    }));
  }
  const g = GAP[style.spacing];
  const ia = { x: area.x + g / 2, y: area.y + g / 2, w: area.w - g, h: area.h - g };
  return layout.cells.map((c) => {
    const w = c.w * ia.w - g;
    const h = c.h * ia.h - g;
    return {
      x: ia.x + c.x * ia.w + g / 2,
      y: ia.y + c.y * ia.h + g / 2,
      w,
      h,
      rot: 0,
      r: style.corners === 'round' ? Math.min(RADIUS, w / 2, h / 2) : 0,
      pad: 0,
      a: 1,
    };
  });
}

export function resolveGrid(t: Template, style: GridStyle): ResolvedGrid | undefined {
  const layout = layoutOf(t, style.layout);
  if (!layout) return undefined;
  return { style, layout, cells: resolveCells(layout, gridAreaOf(t, layout), style) };
}

/** The style a new draft starts with. */
export function defaultGrid(t: Template): (GridStyle & { auto: boolean }) | undefined {
  if (!t.layouts?.length) return undefined;
  return { layout: t.layouts[0].id, spacing: 'thin', corners: 'round', bg: 'paper', ...t.gridDefault, auto: !t.noAuto };
}

/**
 * The layout that suits the photos best: first by how many cells there are compared with
 * how many photos, then by how well the cell shapes match the photo shapes.
 * Ties keep the earlier layout, so the template's default wins them.
 */
export function suggestLayout(t: Template, photos: Img[]): string {
  const ls = t.layouts;
  if (!ls?.length) return '';
  const n = photos.length;
  if (!n) return ls[0].id;
  let best = ls[0];
  let bestCount = Infinity;
  let bestShape = Infinity;
  for (const l of ls) {
    const cells = photoCells(l);
    const area = gridAreaOf(t, l);
    // Fewer cells than photos hides a photo; more cells fills the rest with samples.
    const count = cells.length === n ? 0 : cells.length > n ? (cells.length - n) * 0.6 : (n - cells.length) * 1.5;
    const m = Math.min(n, cells.length);
    let shape = 0;
    for (let i = 0; i < m; i++) {
      const ca = (cells[i].w * area.w) / (cells[i].h * area.h);
      const pa = photos[i].w / photos[i].h;
      shape += Math.abs(Math.log(ca / pa));
    }
    shape /= m;
    if (count < bestCount - 1e-6 || (Math.abs(count - bestCount) < 1e-6 && shape < bestShape - 1e-6)) {
      best = l;
      bestCount = count;
      bestShape = shape;
    }
  }
  return best.id;
}

/* ---------- Gliding between layouts ---------- */

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** A cell that is not there yet (or is leaving): the same spot, smaller and see-through. */
function collapsed(r: Rect): Rect {
  const w = r.w * 0.5;
  const h = r.h * 0.5;
  return { ...r, x: r.x + (r.w - w) / 2, y: r.y + (r.h - h) / 2, w, h, a: 0 };
}

function lerpRect(a: Rect, b: Rect, k: number): Rect {
  return {
    x: lerp(a.x, b.x, k),
    y: lerp(a.y, b.y, k),
    w: Math.max(0, lerp(a.w, b.w, k)),
    h: Math.max(0, lerp(a.h, b.h, k)),
    rot: lerp(a.rot, b.rot, k),
    r: Math.max(0, lerp(a.r, b.r, k)),
    pad: Math.max(0, lerp(a.pad, b.pad, k)),
    a: clamp(lerp(a.a, b.a, k)),
  };
}

/** Cells part-way from one layout to another. Photo i always goes to cell i. */
export function lerpCells(from: Rect[], to: Rect[], k: number): Rect[] {
  const n = Math.max(from.length, to.length);
  return Array.from({ length: n }, (_, i) => {
    const a = from[i] ?? collapsed(to[i]);
    const b = to[i] ?? collapsed(from[i]);
    return lerpRect(a, b, k);
  });
}

/** Springy ease-out: a little overshoot, then settles. */
const spring = (x: number) => {
  const v = clamp(x);
  const c1 = 0.9;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(v - 1, 3) + c1 * Math.pow(v - 1, 2);
};

export const GLIDE_MS = 450;

/**
 * Keeps the cells that are on screen. When the target changes it glides there instead of
 * jumping: positions, sizes, tilt and corner radius ease together; the background crossfades.
 */
export class GridTween {
  private cur?: ResolvedGrid;
  private from?: ResolvedGrid;
  private sig = '';
  private start = 0;

  step(target: ResolvedGrid, now: number, instant = false): ResolvedGrid {
    const s = target.style;
    const sig = `${s.layout}|${s.spacing}|${s.corners}|${s.bg}`;
    if (!this.cur || instant) {
      this.sig = sig;
      this.from = undefined;
      return (this.cur = target);
    }
    if (sig !== this.sig) {
      this.from = this.cur;
      this.sig = sig;
      this.start = now;
    }
    const x = (now - this.start) / GLIDE_MS;
    if (!this.from || x >= 1) {
      this.from = undefined;
      return (this.cur = target);
    }
    const k = spring(x);
    const out: ResolvedGrid = {
      ...target,
      cells: lerpCells(this.from.cells, target.cells, k),
      bgFrom: this.from.style.bg !== s.bg ? this.from.style.bg : undefined,
      bgK: clamp(x * 1.2),
    };
    // Keep the exact position, so a new change starts from what is on screen.
    this.cur = { ...out, bgFrom: undefined };
    this.cur.style = s;
    return out;
  }
}

/* ---------- Drawing ---------- */

function paintBg(ctx: CanvasRenderingContext2D, bg: GridBg, accent: string, photos: Img[], w: number, h: number) {
  if (bg === 'accent') {
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, w, h);
  } else if (bg === 'blur') {
    ctx.fillStyle = '#18181B';
    ctx.fillRect(0, 0, w, h);
    const s = soft(photos[0]);
    if (s) {
      // Zoomed a little, so the soft edge of the blurred copy stays off screen.
      cover(ctx, s, 0, 0, w, h, 1.25, 0.5);
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(0, 0, w, h);
    }
  } else {
    ctx.fillStyle = '#F2EEE6';
    ctx.fillRect(0, 0, w, h);
    // A faint light fall-off and grain: paper, not a flat colour.
    const g = ctx.createRadialGradient(w / 2, h * 0.4, Math.min(w, h) * 0.2, w / 2, h / 2, Math.max(w, h) * 0.75);
    g.addColorStop(0, 'rgba(255,252,245,0.35)');
    g.addColorStop(1, 'rgba(150,125,90,0.10)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    grain(ctx, 0.22, w, h);
  }
}

/**
 * The frame behind the cells. paper: warm off-white with a very subtle texture. accent: the
 * template colour. blur: the first photo, blurred and a little darker.
 */
export function drawGridBackground(
  ctx: CanvasRenderingContext2D,
  style: Pick<GridStyle, 'bg'>,
  accent: string,
  photos: Img[],
  w: number,
  h: number,
  mix?: { bgFrom?: GridBg; bgK?: number },
) {
  ctx.save();
  if (mix?.bgFrom && mix.bgFrom !== style.bg && (mix.bgK ?? 1) < 1) {
    paintBg(ctx, mix.bgFrom, accent, photos, w, h);
    ctx.globalAlpha = clamp(mix.bgK ?? 1);
    paintBg(ctx, style.bg, accent, photos, w, h);
  } else {
    paintBg(ctx, style.bg, accent, photos, w, h);
  }
  ctx.restore();
}

/** Perceived brightness of a #RRGGBB colour, 0..1. */
export function luma(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return (((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114) / 255;
}

/** Text colours that read on the background the user picked. */
export function gridInk(style: Pick<GridStyle, 'bg'>, accent: string) {
  const dark = style.bg === 'blur' || (style.bg === 'accent' && luma(accent) < 0.55);
  return { dark, ink: dark ? '#F7F5F0' : '#17171A', sub: dark ? 'rgba(247,245,240,0.7)' : 'rgba(23,23,26,0.55)' };
}

/** A deeper version of a colour, so a pale accent still shows as a small mark on paper. */
export function deep(hex: string, k = 0.62) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.round(v * (luma(hex) > 0.6 ? k : 1)).toString(16).padStart(2, '0');
  return '#' + c((n >> 16) & 255) + c((n >> 8) & 255) + c(n & 255);
}

/** Is the watermark drawn dark? True when the background is light. */
export function gridLight(style: GridStyle | undefined, accent: string) {
  return !gridInk(style ?? { bg: 'paper' }, accent).dark;
}

export type TileOpts = {
  /** Eased progress of the entrance, 0..1 (may overshoot). Missing means fully in. */
  p?: number;
  enter?: 'pop' | 'left' | 'right' | 'up' | 'down' | 'wipe' | 'fade';
  zoom?: number;
  /** Soft drop shadow, as a blur size in design units. */
  shadow?: number;
};

/** One photo in one cell: tilt, corner radius, fade, entrance and shadow all handled here. */
export function tile(ctx: CanvasRenderingContext2D, img: Img | undefined, r: Rect, o: TileOpts = {}) {
  const p = o.p ?? 1;
  const a = r.a * clamp(p * 1.7);
  if (a <= 0.004 || r.w < 1 || r.h < 1) return;
  const enter = o.enter ?? 'pop';
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
  if (r.rot) ctx.rotate(r.rot);
  const q = 1 - p;
  if (enter === 'pop') {
    const s = 1 - 0.14 * q;
    ctx.scale(s, s);
  } else if (enter === 'left') ctx.translate(-q * 90, 0);
  else if (enter === 'right') ctx.translate(q * 90, 0);
  else if (enter === 'up') ctx.translate(0, -q * 90);
  else if (enter === 'down') ctx.translate(0, q * 90);
  const x = -r.w / 2;
  const y = -r.h / 2;
  const radius = r.r;
  if (enter === 'wipe') {
    const cw = r.w * clamp(p);
    ctx.beginPath();
    ctx.rect(-cw / 2, y - 1, cw, r.h + 2);
    ctx.clip();
  }
  if (o.shadow) {
    ctx.save();
    ctx.shadowColor = 'rgba(30,20,10,0.22)';
    ctx.shadowBlur = o.shadow;
    ctx.shadowOffsetY = o.shadow * 0.35;
    // A hair smaller than the photo, so no light edge shows around it.
    ctx.fillStyle = '#000';
    rrect(ctx, x + 0.7, y + 0.7, r.w - 1.4, r.h - 1.4, Math.max(0, radius - 0.7));
    ctx.fill();
    ctx.restore();
  }
  photoIn(ctx, img, () => rrect(ctx, x, y, r.w, r.h, radius), x, y, r.w, r.h, o.zoom ?? 1);
  ctx.restore();
}

export type PrintTileOpts = {
  p?: number;
  /** Depth of the bottom border; defaults to a deeper, instant-photo style edge. */
  bottom?: number;
  caption?: string;
  tape?: string | null;
  zoom?: number;
};

/** One tilted print in one scatter cell. Drops in from above with a little spin. */
export function printTile(ctx: CanvasRenderingContext2D, img: Img | undefined, r: Rect, o: PrintTileOpts = {}) {
  const p = o.p ?? 1;
  const a = r.a * clamp(p * 1.7);
  if (a <= 0.004 || r.w < 1 || r.h < 1) return;
  ctx.save();
  ctx.globalAlpha *= a;
  const q = 1 - p;
  ctx.translate(r.x + r.w / 2, r.y + r.h / 2 - q * 110);
  const s = 1 - 0.12 * q;
  ctx.scale(s, s);
  print(ctx, img, 0, 0, r.w, r.h, r.rot + q * 0.3, {
    border: r.pad,
    bottom: o.bottom ?? r.pad * 3.4,
    caption: o.caption,
    tapeColor: o.tape,
    zoom: o.zoom,
  });
  ctx.restore();
}
