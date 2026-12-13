/*
 * Where does text go? While `textLog.on` (a dry run for the safe-zone check), `paintText` writes down the box of
 * everything it draws. Kept apart from the rest of the engine so text.ts can use it without an import cycle.
 */

/** Used by the dry run: `paintText` adds the box of everything it draws while `on`. */
export const textLog = { on: false, base: 1, boxes: [] as { x: number; y: number; w: number; h: number; text: string }[] };

/** Called by `paintText` and `paintUnits`. `w` is the text width, `left` its left edge, `y` its baseline, all in the current units. */
export function logText(ctx: CanvasRenderingContext2D, text: string, left: number, y: number, w: number, size: number, deva: boolean) {
  const above = size * (deva ? 1.05 : 0.82);
  const below = size * (deva ? 0.45 : 0.25);
  const m = ctx.getTransform();
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const [px, py] of [[left, y - above], [left + w, y - above], [left, y + below], [left + w, y + below]]) {
    const dx = (m.a * px + m.c * py + m.e) / textLog.base;
    const dy = (m.b * px + m.d * py + m.f) / textLog.base;
    if (dx < x0) x0 = dx;
    if (dx > x1) x1 = dx;
    if (dy < y0) y0 = dy;
    if (dy > y1) y1 = dy;
  }
  textLog.boxes.push({ x: x0, y: y0, w: x1 - x0, h: y1 - y0, text });
}
