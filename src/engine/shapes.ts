/*
 * The shapes a photo can be cut to, in one place: the drawing, taps, face placing, the validator and the judge all ask here.
 * `round`: the ellipse filling the box (a circle in a square box). `arch`: a flat foot and straight sides, with a curved top
 * `arch` high (a share of the box's height): half an ellipse, or with `point` two curves that meet in a point.
 */
export type PhotoShape = 'rect' | 'round' | { arch: number; point?: boolean };

/** How far past the far side the curves of a pointed top are centred, in half widths. */
const C = 0.6;

/** Is the point inside? `u`, `v`: shares of the box from its top left corner. */
export function inShape(shape: PhotoShape, u: number, v: number): boolean {
  if (u < 0 || u > 1 || v < 0 || v > 1) return false;
  if (shape === 'rect') return true;
  const a = Math.abs(u - 0.5) * 2;
  if (shape === 'round') return a * a + (v * 2 - 1) ** 2 <= 1;
  if (v >= shape.arch) return true;
  const t = (shape.arch - v) / shape.arch;
  return shape.point ? (a + C) ** 2 + t * t * (1 + 2 * C) <= (1 + C) ** 2 : a * a + t * t <= 1;
}

/** The outline of the shape in a box `w` × `h` centred on 0,0, clockwise on the screen. */
export function outline(shape: PhotoShape, w: number, h: number): [number, number][] {
  const [hw, hh] = [w / 2, h / 2];
  if (shape === 'rect') return [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]];
  if (shape === 'round') return Array.from({ length: 144 }, (_, i) => [hw * Math.cos((i * Math.PI) / 72), hh * Math.sin((i * Math.PI) / 72)]);
  const rise = shape.arch * h;
  const half = Array.from({ length: 49 }, (_, i): [number, number] => {
    const t = Math.sin((i * Math.PI) / 96);
    const a = shape.point ? Math.sqrt(Math.max(0, (1 + C) ** 2 - t * t * (1 + 2 * C))) - C : Math.sqrt(Math.max(0, 1 - t * t));
    return [-a * hw, -hh + rise * (1 - t)];
  });
  return [[-hw, hh], ...half, ...half.slice(0, -1).reverse().map(([x, y]): [number, number] => [-x, y]), [hw, hh]];
}
