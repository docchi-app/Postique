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

const DATE_WORDS = /january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept|sep|oct|nov|dec|mon|tue|wed|thu|fri|sat|sun/gi;
/** A word without its dates: empty when it is only a date ("31 DEC '26", "December 2026", "13 JANUARY", "31.12.2026"). */
export const dateless = (v: string) => v.replace(/[\d\s.,'’/·|:-]+/g, '').replace(DATE_WORDS, '');

/**
 * What a card says and how it looks, leaving out the words that are only a date. Some designs' words follow the day ("HELLO 2027", the
 * festive card's occasion), so a ready-made picture is used only while this is what it was when the picture was made.
 */
export function cardWords(input: RenderInput): string {
  const said = JSON.stringify([input.grid?.layout, input.accent, input.template.samples, Object.values(input.text).filter(dateless).map((v) => v.replace(DATE_WORDS, ''))]);
  let h = 2166136261;
  for (let i = 0; i < said.length; i++) h = Math.imul(h ^ said.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}
