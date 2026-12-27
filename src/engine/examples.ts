/**
 * The example words a post still shows, for the reminder before saving (save-and-first.md, C2 and C3). Pure: no React, no canvas.
 */
import { plainOf } from './design/compile';
import { layoutOf, type Layout } from './layout';
import { seqFields, seqText, slideOfKey } from './seq';
import type { SeqSlide, Template } from './types';
import { RETIRED_LOOK_WORDS } from '../templates/retired';
import { savedDraft } from '../ui/seqEdit';
import type { Draft } from '../ui/Editor';

/**
 * The text of one example-copy set: every field's English default, with the set's own words laid over it. A look that has
 * its own words (the festive card's occasions, `Layout.text` / `Layout.hinglish`) lays them over the template's. A
 * variable-slide carousel's words come from its slides (`seq`).
 */
export function copyText(tpl: Template, set: 'en' | 'hinglish', look?: Layout, seq?: SeqSlide[]): Record<string, string> {
  if (tpl.seq && seq) return seqText(tpl, seq, set);
  const en = { ...Object.fromEntries(tpl.fields.map((f) => [f.key, f.value])), ...look?.text };
  return set === 'en' ? en : { ...en, ...tpl.copy?.hinglish, ...look?.hinglish };
}

export type ExampleWord = {
  key: string;
  text: string;
  /** The slide of the post the word belongs to (variable-slide posts; 0 otherwise). */
  slide: number;
  /** A price or a way to reach someone: listed first. */
  strong: boolean;
};

const PRICE = /(₹|\bRs\.?)\s?\d|\d\s?(₹|rupees\b)/i;
const PHONE = /\d(?:[\s-]?\d){9,}/;
const HANDLE = /@\w{2,}/;
const CONTACT = /\bDM\b|\b(message|call|whatsapp)\b.*\border\b/i;
const isStrong = (t: string) => PRICE.test(t) || PHONE.test(t) || HANDLE.test(t) || CONTACT.test(t);

/** Words that only label what a photo is (before, after) or who is who (you, me): true of any post. */
const NEUTRAL = new Set(['before', 'after', 'now', 'you', 'me', 'then & now', 'then / now / next', 'केसरी', 'सफ़ेद', 'हरा']);
/** Fields that number things: a bare number there is a page or item number, not a fact about the person. */
const NUMBERING = /^(num|big|page)$/;

/** Small furniture: what any post could say, whatever its photos. */
function furniture(key: string, t: string): boolean {
  const name = key.slice(key.indexOf('.') + 1);
  return (
    !/[\p{L}\p{N}]/u.test(t) || // brackets, arrows
    /^\p{L}$/u.test(t) || // one letter set as art
    /\bswipe\b/i.test(t) ||
    /^=\s*\d+$/.test(t) || // a sum
    /^\d{1,2}\/\d{1,2}$/.test(t) || // "10/10"
    (NUMBERING.test(name) && /^\d{1,3}$/.test(t)) ||
    /^[ivx]+ · /i.test(t) || // "II · Summer"
    NEUTRAL.has(t.toLowerCase())
  );
}

const fieldsIn = (tpl: Template, seq?: SeqSlide[]) => (tpl.seq && seq ? seqFields(tpl, seq) : tpl.fields);

/**
 * The fields that will be saved and still hold our example, prices and contacts first, then reading order. A Creator post
 * is never asked.
 */
export function exampleWords(d: Draft): ExampleWord[] {
  if (d.creator) return [];
  // The same source as the files: a slide that is left out of them has no words here.
  const sv = savedDraft(d);
  const look = layoutOf(sv.tpl, sv.grid?.layout);
  const sets = (['en', 'hinglish'] as const).map((s) => copyText(sv.tpl, s, look, sv.seq));
  const retired = RETIRED_LOOK_WORDS[sv.tpl.id];
  // Words true of any photo: a design made for any photo (also every post "Start with your photos" words plainly), a
  // design's word that is the same as its plain word, and the captions and sign-offs of the w5 photo albums.
  const any = sv.tpl.design?.about === 'any';
  const plainTpl = plainOf(sv.tpl);
  // Its own copy of `seq`: the slide list is cached per array, and the plain template's cover and end words differ.
  const plain = plainTpl === sv.tpl ? null : copyText(plainTpl, 'en', look, sv.seq && [...sv.seq]);
  const album = sv.tpl.id.startsWith('w5-');
  const anyPhoto = (key: string) => any || (!!plain && plain[key] === sets[0][key]) || (album && key !== 'title' && key !== 'date');

  const out: ExampleWord[] = [];
  for (const { key } of fieldsIn(sv.tpl, sv.seq)) {
    const text = sv.text[key] ?? '';
    if (!text.trim() || sets.every((s) => s[key] !== text)) continue;
    if (retired && look?.id !== retired.look && retired.keys.includes(key)) continue;
    const strong = isStrong(text);
    if (!strong && (anyPhoto(key) || furniture(key, text.trim()))) continue;
    const slide = d.tpl.seq && d.seq ? Math.max(0, slideOfKey(d.tpl, d.seq, key)) : 0;
    out.push({ key, text, slide, strong });
  }
  return out.sort((a, b) => Number(b.strong) - Number(a.strong));
}

/** The most words the reminder writes out; the rest are counted. */
const SHOWN = 3;

/** One word left over is written out rather than counted: "and N more" is only for 2 or more. */
export function written(texts: string[]): { list: string[]; more: number } {
  const n = texts.length === SHOWN + 1 ? texts.length : SHOWN;
  return { list: texts.slice(0, n), more: Math.max(0, texts.length - n) };
}
