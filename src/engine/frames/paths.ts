/*
 * The Creator frame outlines: a VERBATIM port of the path generators in design/business-templates `_renderer/frames.js` (4f8ec81).
 * Each returns SVG path data in px of a w × h box; `new Path2D(d)` draws it. Same numbers, same seeds: the edge looks the same as the mockup.
 */
const f1 = (v: number) => (+v).toFixed(1);

/** The mockups' seeded random (templates.js `mulberry`). */
function mulberry(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Scalloped rectangle: every bump is a half circle; the count fits each side exactly. */
export function scallopRectPath(w: number, h: number, r0 = 22) {
  const nx = Math.max(4, Math.round((w - 2 * r0) / (2 * r0)));
  const ny = Math.max(4, Math.round((h - 2 * r0) / (2 * r0)));
  const rx = (w - 2 * r0) / (2 * nx);
  const ry = (h - 2 * r0) / (2 * ny);
  const x0 = r0;
  const y0 = r0;
  const x1 = w - r0;
  const y1 = h - r0;
  let d = `M${f1(x0)} ${f1(y0)}`;
  for (let i = 0; i < nx; i++) d += ` A${f1(rx)} ${f1(rx)} 0 0 1 ${f1(x0 + (i + 1) * 2 * rx)} ${f1(y0)}`;
  for (let i = 0; i < ny; i++) d += ` A${f1(ry)} ${f1(ry)} 0 0 1 ${f1(x1)} ${f1(y0 + (i + 1) * 2 * ry)}`;
  for (let i = 0; i < nx; i++) d += ` A${f1(rx)} ${f1(rx)} 0 0 1 ${f1(x1 - (i + 1) * 2 * rx)} ${f1(y1)}`;
  for (let i = 0; i < ny; i++) d += ` A${f1(ry)} ${f1(ry)} 0 0 1 ${f1(x0)} ${f1(y1 - (i + 1) * 2 * ry)}`;
  return d + ' Z';
}

/** Scalloped circle (a bakery sticker / cake-board edge). */
export function scallopCirclePath(d: number, n = 28) {
  const c = d / 2;
  const R = d / 2 - d * 0.035;
  const pt = (i: number): [number, number] => [c + R * Math.cos((2 * Math.PI * i) / n - Math.PI / 2), c + R * Math.sin((2 * Math.PI * i) / n - Math.PI / 2)];
  const chord = 2 * R * Math.sin(Math.PI / n);
  const rr = chord / 2;
  let [x, y] = pt(0);
  let p = `M${f1(x)} ${f1(y)}`;
  for (let i = 1; i <= n; i++) {
    [x, y] = pt(i);
    p += ` A${f1(rr)} ${f1(rr)} 0 0 1 ${f1(x)} ${f1(y)}`;
  }
  return p + ' Z';
}

/** Deckle (torn paper) edge: small seeded jitter on a low wobble. */
export function decklePath(w: number, h: number, amp = 7, seed = 11) {
  const rnd = mulberry(seed);
  const pts: [number, number][] = [];
  const edge = (x0: number, y0: number, x1: number, y1: number, nx: number, ny: number) => {
    const L = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.ceil(L / 7);
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const wob = Math.sin(t * Math.PI * 3 + seed) * amp * 0.35;
      const j = (rnd() - 0.5) * amp + wob;
      pts.push([x0 + (x1 - x0) * t + nx * j, y0 + (y1 - y0) * t + ny * j]);
    }
  };
  const m = amp;
  edge(m, m, w - m, m, 0, 1);
  edge(w - m, m, w - m, h - m, -1, 0);
  edge(w - m, h - m, m, h - m, 0, -1);
  edge(m, h - m, m, m, 1, 0);
  return 'M' + pts.map(([x, y]) => `${f1(x)} ${f1(y)}`).join(' L') + ' Z';
}

/** Stamp: straight edges bitten by half-circle perforations. */
export function stampPath(w: number, h: number, r = 9, gap = 30) {
  const nx = Math.round(w / gap);
  const ny = Math.round(h / gap);
  const gx = w / nx;
  const gy = h / ny;
  let d = 'M0 0';
  for (let i = 0; i < nx; i++) {
    const c = i * gx + gx / 2;
    d += ` L${f1(c - r)} 0 A${r} ${r} 0 0 0 ${f1(c + r)} 0`;
  }
  d += ` L${w} 0`;
  for (let i = 0; i < ny; i++) {
    const c = i * gy + gy / 2;
    d += ` L${w} ${f1(c - r)} A${r} ${r} 0 0 0 ${w} ${f1(c + r)}`;
  }
  d += ` L${w} ${h}`;
  for (let i = 0; i < nx; i++) {
    const c = w - (i * gx + gx / 2);
    d += ` L${f1(c + r)} ${h} A${r} ${r} 0 0 0 ${f1(c - r)} ${h}`;
  }
  d += ` L0 ${h}`;
  for (let i = 0; i < ny; i++) {
    const c = h - (i * gy + gy / 2);
    d += ` L0 ${f1(c + r)} A${r} ${r} 0 0 0 0 ${f1(c - r)}`;
  }
  return d + ' Z';
}

/** Ticket: rounded rectangle with two side bites at the perforation line (fy = 0..1). */
export function ticketPath(w: number, h: number, fy = 0.74, br = 30, cr = 22) {
  const y = h * fy;
  return `M${cr} 0 L${w - cr} 0 Q${w} 0 ${w} ${cr} L${w} ${f1(y - br)} A${br} ${br} 0 0 0 ${w} ${f1(y + br)} L${w} ${h - cr} Q${w} ${h} ${w - cr} ${h} L${cr} ${h} Q0 ${h} 0 ${h - cr} L0 ${f1(y + br)} A${br} ${br} 0 0 0 0 ${f1(y - br)} L0 ${cr} Q0 0 ${cr} 0 Z`;
}

/** A plain ellipse / rounded-rect as path data (the mockup draws these with CSS border-radius). */
export const ellipsePath = (w: number, h: number) => {
  const rx = w / 2;
  const ry = h / 2;
  return `M0 ${ry} A${rx} ${ry} 0 1 1 ${w} ${ry} A${rx} ${ry} 0 1 1 0 ${ry} Z`;
};
export const rrectPath = (w: number, h: number, r: number) => `M${r} 0 L${w - r} 0 A${r} ${r} 0 0 1 ${w} ${r} L${w} ${h - r} A${r} ${r} 0 0 1 ${w - r} ${h} L${r} ${h} A${r} ${r} 0 0 1 0 ${h - r} L0 ${r} A${r} ${r} 0 0 1 ${r} 0 Z`;

/** Gift tag: chamfered top corners (frames.js tagPath). */
export const tagPath = (w: number, h: number, c: number) => `M${c} 0 L${w - c} 0 L${w} ${c} L${w} ${h - 18} Q${w} ${h} ${w - 18} ${h} L18 ${h} Q0 ${h} 0 ${h - 18} L0 ${c} Z`;
