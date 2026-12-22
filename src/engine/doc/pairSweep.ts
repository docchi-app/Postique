/*
 * Before/after sweep (Fix BA, §9.7, D-079): the BEFORE photo fills the box; the AFTER photo is revealed from the right edge up to the knob (BEFORE left, AFTER right), a 4 px Paper line
 * with a 56 px knob. Still (no clock) = the split at the middle; in a clip the knob starts at the right edge on the part's beat and sweeps to the middle
 * (the `sweep` motion part, ~1.2 s), then holds, so the settle pose IS the still. Both halves share one box, one crop and one house grade.
 * A Reel has no motion clock: the same sweep runs on the beat clock, once in each pair's segment, and is at rest before the cut.
 */
import { moveOf } from './moves';
import { motionLevel, poseOf, type PartSpec } from './motion';
import type { Rt } from './draw';
import type { Layer, PBox } from './types';

const SPEC: PartSpec = { move: 'sweep', t: 2, dur: 1.2 };

/** The knob's x for the box `b` (settle = middle). */
export function knobX(rt: Rt, b: PBox): number {
  const mid = b.x + b.w / 2;
  if (!rt.mo) {
    const bt = rt.beat;
    if (!bt || bt.still || bt.outro || motionLevel(rt.look) === 'none') return mid;
    const wait = Math.min(0.2, bt.segLen * 0.1);
    const u = Math.min(1, Math.max(0, (bt.segT - wait) / Math.min(1.2, bt.segLen * 0.6)));
    return b.x + b.w - (b.w / 2) * u * u * (3 - 2 * u);
  }
  if (rt.mo.level === 'none') return mid;
  const spec = rt.doc.motion?.parts?.sweep ?? SPEC;
  const p = poseOf(rt.mo, spec);
  if (p.a <= 0) return mid;
  return b.x + b.w - (b.w / 2) * Math.min(1, Math.max(0, moveOf(spec.move).wipe ? p.vis : 1));
}

/** Draws a sweep pair: `layers` are the pair layers; `draw` paints one layer. */
export function drawSweep(rt: Rt, layers: Layer[], draw: (l: Layer) => void) {
  const photos = layers.filter((l): l is Extract<Layer, { k: 'photo' }> => l.k === 'photo');
  const b = photos[0]?.box;
  if (!b || b === 'full') return layers.forEach(draw);
  const g = rt.cx.ctx;
  const kx = knobX(rt, b);
  photos.filter((l) => l.half !== 1).forEach(draw);
  g.save();
  g.beginPath();
  g.rect(kx, b.y - 4, b.x + b.w - kx + 4, b.h + 8);
  g.clip();
  photos.filter((l) => l.half === 1).forEach(draw);
  g.restore();
  if (b.h > 1800) {
    // reel: a top scrim behind the head and the wordmark (the bottom shade is the photo's own); the texts over it are logged `pill`
    const sc = g.createLinearGradient(0, 0, 0, 820);
    sc.addColorStop(0, 'rgba(27,23,20,.7)');
    sc.addColorStop(0.7, 'rgba(27,23,20,.6)');
    sc.addColorStop(1, 'rgba(27,23,20,0)');
    g.save();
    g.fillStyle = sc;
    g.fillRect(0, 0, b.w, 820);
    g.restore();
  }
  layers.filter((l) => l.k !== 'photo').forEach(draw);
  // the divider and the knob (Paper on the photo, Ink arrows)
  g.save();
  g.fillStyle = rt.th.paper;
  g.fillRect(kx - 2, b.y, 4, b.h);
  g.beginPath();
  g.arc(kx, b.y + b.h / 2, 28, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = rt.th.ink;
  g.beginPath();
  g.moveTo(kx - 8, b.y + b.h / 2 - 9); g.lineTo(kx - 16, b.y + b.h / 2); g.lineTo(kx - 8, b.y + b.h / 2 + 9);
  g.moveTo(kx + 8, b.y + b.h / 2 - 9); g.lineTo(kx + 16, b.y + b.h / 2); g.lineTo(kx + 8, b.y + b.h / 2 + 9);
  g.fill();
  g.restore();
}
