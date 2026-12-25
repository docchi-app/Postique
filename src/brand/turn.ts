/*
 * The light keeps one speed round a cover of any shape. loaders.css holds the mockup's own 40 steps for a 4:5 slide; the mockup says
 * another shape needs its own, so they are worked out here the same way: a rounded box (corners 6.4% of the width), 40 equal
 * lengths along its edge from the middle of the top, and the angle of each point seen from the middle.
 */
export function turnSteps(ratio: number): number[] {
  const hw = 0.5, hh = ratio / 2, r = 0.064;
  const sx = hw - r, sy = hh - r, arc = (Math.PI / 2) * r;
  const quarter = sx + arc + sy;
  /** The point `d` along the first quarter, from the top middle to the right middle. */
  const point = (d: number): [number, number] => {
    if (d <= sx) return [d, hh];
    if (d <= sx + arc) {
      const a = (d - sx) / r;
      return [sx + r * Math.sin(a), sy + r * Math.cos(a)];
    }
    return [hw, sy - (d - sx - arc)];
  };
  return Array.from({ length: 41 }, (_, i) => {
    const d = i / 10; // in quarters
    const q = Math.min(3, Math.floor(d));
    const f = d - q;
    // Quarters 1 and 3 run the first quarter's path backwards.
    const [x, y] = point((q % 2 ? 1 - f : f) * quarter);
    const a = (Math.atan2(x, y) * 180) / Math.PI;
    return Math.round((q === 0 ? a : q === 1 ? 180 - a : q === 2 ? 180 + a : 360 - a) * 10) / 10;
  });
}

const made = new Set<string>();
/** CSS variables for the turning layer of a cover whose height is `ratio` widths; adds its keyframes once. */
export function turnFor(ratio: number) {
  const name = `bl-turn-${Math.round(ratio * 1000)}`;
  if (!made.has(name)) {
    made.add(name);
    const style = document.createElement('style');
    style.textContent = `@keyframes ${name}{${turnSteps(ratio).map((a, i) => `${i * 2.5}%{transform:rotate(${a}deg)}`).join('')}}`;
    document.head.append(style);
  }
  return { '--turn-name': name, '--turn': (Math.hypot(1, ratio) * 1.05).toFixed(2) };
}
