/* What a saved draft relies on in a live design: its slides, which photo spot is which, and the word keys. Used by qa/design-engine/check.mjs. */
import { expand } from './parts';
import type { Design } from './types';

/** Per slide: the box of each spot with its own photo [x, y, w, h], in order, and the word keys. On the first slide, whether the post has a photo spot behind it. */
export type Shape = { spots: number[][]; words: string[]; ground?: true }[];

export const shapeOf = (d: Design): Shape =>
  d.slides.map((s, i) => {
    const parts = expand(s.parts);
    return {
      spots: parts.flatMap((p) => (p.kind === 'photo' && p.same === undefined ? [[p.x, p.y, p.w, p.h].map(Math.round)] : [])),
      words: parts.flatMap((p) => (p.kind === 'word' ? [p.key] : [])).sort(),
      ...(i === 0 && d.ground?.kind === 'photo' ? { ground: true as const } : {}),
    };
  });

const far = (a: number[], b: number[]) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0);

/** What changed that a draft would notice. A spot may be moved or resized a little; two spots may not trade places. */
export function shapeChanges(was: Shape, now: Shape): string[] {
  if (was.length !== now.length) return [`It had ${was.length} slides and now has ${now.length}.`];
  const back = !!was[0]?.ground === !!now[0]?.ground ? [] : [`It ${now[0]?.ground ? 'gained' : 'lost'} its ground photo.`];
  return [...back, ...was.flatMap((a, i) => {
    const b = now[i];
    const out: string[] = [];
    if (a.spots.length !== b.spots.length) out.push(`Slide ${i + 1} had ${a.spots.length} photo spots and now has ${b.spots.length}.`);
    else if (b.spots.some((s, k) => a.spots.some((o) => far(s, o) < far(s, a.spots[k])))) out.push(`Slide ${i + 1}: its photo spots are in another order.`);
    if (a.words.join() !== b.words.join()) out.push(`Slide ${i + 1} had the word keys ${a.words.join(', ') || '(none)'} and now has ${b.words.join(', ') || '(none)'}.`);
    return out;
  })];
}
