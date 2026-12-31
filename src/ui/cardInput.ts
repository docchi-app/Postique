/*
 * What a template's card draws, and the moment its ready-made picture shows. The card (TemplateCard.tsx) and the script that
 * makes the pictures (scripts/posters.mjs) both use these, so the two cannot drift apart.
 */
import { defaultGrid } from '../engine/layout';
import { inputSeconds, STILL_TIME, type RenderInput, type View } from '../engine/render';
import { sampleImgs } from '../engine/samples';
import { isCarousel, isPuzzle, SLIDE_W, type Template } from '../engine/types';

export const cardInput = (t: Template): RenderInput => ({
  template: t,
  photos: sampleImgs(t.samples, 'thumb'),
  text: Object.fromEntries(t.fields.map((f) => [f.key, f.value])),
  accent: t.accents[0],
  watermark: false,
  grid: defaultGrid(t),
});

/** The picture's moment: a carousel's finished first slide, a puzzle's finished frame, a story's still moment. */
export function posterMoment(input: RenderInput): { t: number; view?: View } {
  const dur = inputSeconds(input);
  if (isCarousel(input.template)) return { t: dur, view: { x: 0, w: SLIDE_W } };
  if (isPuzzle(input.template)) return { t: dur };
  return { t: Math.min(STILL_TIME, dur) };
}
