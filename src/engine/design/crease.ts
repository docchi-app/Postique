/* A thin sheet that has been folded and handled: soft creases, uneven light and a worn line at each fold. Lies over the photos as well, so they read as printed into the paper. One small picture per slide place, made once. */
const [W, H, S] = [360, 450, 1.5];
/** Different sheets before they repeat. */
const KINDS = 6;
const kept = new Map<string, HTMLCanvasElement>();

const random = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};

type Crease = { nx: number; ny: number; d: number; mid: number; half: number; k: number; wide: number };

/** Smooth noise, -1…1, about `n` bumps across. */
function cloud(n: number, r: () => number) {
  const m = n + 2;
  const v = Float32Array.from({ length: m * (m + 2) }, () => r() * 2 - 1);
  const s = (u: number) => u * u * (3 - 2 * u);
  return (x: number, y: number) => {
    const [fx, fy] = [(x / W) * n, (y / W) * n];
    const [i, j] = [Math.floor(fx), Math.floor(fy)];
    const [u, w] = [s(fx - i), s(fy - j)];
    const at = (a: number, b: number) => v[Math.min(b, m + 1) * m + Math.min(a, m - 1)];
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - w) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * w;
  };
}

function sheet(kind: number, dark: readonly number[], light: readonly number[]) {
  const key = [kind, ...dark, ...light].join();
  const old = kept.get(key);
  if (old) return old;
  const r = random(kind * 7919 + 77);
  for (let i = 0; i < 8; i++) r();
  const creases = Array.from({ length: 16 }, (_, i): Crease => {
    // Two long ones, the rest short; mostly slanting, as paper gives way under a thumb.
    const long = i < 2;
    const angle = r() * Math.PI;
    const [nx, ny] = [Math.cos(angle), Math.sin(angle)];
    const [x, y] = [r() * W, r() * H];
    return { nx, ny, d: x * nx + y * ny, mid: -x * ny + y * nx, half: long ? 130 + r() * 110 : 18 + r() * 60, k: (r() < 0.5 ? -1 : 1) * (long ? 0.55 : 0.3 + r() * 0.6), wide: long ? 9 : 2.5 + r() * 6 };
  });
  const [big, small] = [cloud(3, r), cloud(9, r)];
  const c = document.createElement('canvas');
  [c.width, c.height] = [W * S, H * S];
  const g = c.getContext('2d')!;
  const img = g.createImageData(c.width, c.height);
  for (let py = 0, q = 0; py < c.height; py++)
    for (let px = 0; px < c.width; px++, q += 4) {
      const [x, y] = [(px + 0.5) / S, (py + 0.5) / S];
      let v = big(x, y) * 0.42 + small(x, y) * 0.16;
      for (const e of creases) {
        const along = 1 - Math.abs(-x * e.ny + y * e.nx - e.mid) / e.half;
        if (along <= 0) continue;
        // One side of a crease turns to the light, the other away; a hair of worn fibre on the line itself.
        const off = x * e.nx + y * e.ny - e.d + big(y * 0.8, x * 0.8) * 9 + small(y * 0.8, x * 0.8) * 2.4;
        const far = Math.abs(off);
        if (far > e.wide * 4) continue;
        const fade = Math.min(1, along * 1.3);
        v += (Math.max(-1, Math.min(1, off / 0.9)) * e.k * Math.exp(-far / e.wide) + (far < 0.7 ? 0.35 : 0)) * fade;
      }
      // Paper gives way at its edges first; the middle, where faces are, stays nearly smooth.
      const out = Math.max(Math.abs(x / W - 0.5), Math.abs(y / H - 0.5)) * 2;
      v *= 0.3 + 0.7 * out * out;
      const [col, k] = v > 0 ? [light, v * 0.23] : [dark, -v * 0.135];
      [img.data[q], img.data[q + 1], img.data[q + 2]] = [col[0], col[1], col[2]];
      img.data[q + 3] = Math.min(0.34, k) * 255;
    }
  g.putImageData(img, 0, 0);
  if (kept.size > 11) kept.clear();
  kept.set(key, c);
  return c;
}

/** The worn line of a fold at `x`, on its `side`: fibres rubbed pale, a little more here, less there. The same at every fold, so both halves meet. */
export function worn(ctx: CanvasRenderingContext2D, x: number, side: -1 | 1, light: readonly number[], k: number) {
  const r = random(4242);
  for (let y = 0; y < H; ) {
    const long = 1.5 + r() * 5;
    const rub = 0.55 + 0.45 * Math.sin(y * 0.031 + 1.3) * Math.cos(y * 0.013);
    const wide = 0.35 + r() * 0.5 + (r() < 0.06 ? r() * 1.6 : 0);
    ctx.fillStyle = `rgba(${light.join(',')},${((0.2 + r() * 0.3) * rub * k).toFixed(3)})`;
    ctx.fillRect(side < 0 ? x - wide : x, y, wide, long);
    y += long;
  }
}

/** A face to leave smooth: its middle on the slide, and half its size. */
export type Smooth = { x: number; y: number; r: number };
let spare: HTMLCanvasElement | undefined;
/** The sheet without its creases round `faces`: clear past the hair, then coming back softly. */
function smoothed(from: HTMLCanvasElement, faces: Smooth[]) {
  spare ??= document.createElement('canvas');
  [spare.width, spare.height] = [from.width, from.height];
  const g = spare.getContext('2d')!;
  g.drawImage(from, 0, 0);
  g.globalCompositeOperation = 'destination-out';
  g.scale(S, S);
  for (const { x, y, r } of faces) {
    const far = r * 2.4 + 10;
    const f = g.createRadialGradient(x, y, r * 1.5, x, y, far);
    f.addColorStop(0, 'rgba(0,0,0,1)');
    f.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = f;
    g.fillRect(x - far, y - far, far * 2, far * 2);
  }
  return spare;
}

/** Slide `i`, its left edge at `x`. `k`: how handled, 0…1. No crease runs over `faces`. */
export function drawCreases(ctx: CanvasRenderingContext2D, x: number, i: number, k: number, dark: readonly number[], light: readonly number[], faces: Smooth[] = []) {
  ctx.save();
  // Each panel between two folds stands at its own angle to the light.
  const away = i % 2 === 1;
  const g = ctx.createLinearGradient(x, 0, x + W, 0);
  const [a, b] = away ? [0.13, 0.03] : [0.02, 0.09];
  for (const [at, v] of [[0, a], [1, b]] as const) g.addColorStop(at, `rgba(${(away ? dark : light).join(',')},${(v * k).toFixed(3)})`);
  ctx.fillStyle = g;
  ctx.fillRect(x, 0, W, H);
  ctx.globalAlpha = k;
  const paper = sheet(i % KINDS, dark, light);
  ctx.drawImage(faces.length ? smoothed(paper, faces) : paper, x, 0, W, H);
  ctx.globalAlpha = 1;
  ctx.restore();
}
