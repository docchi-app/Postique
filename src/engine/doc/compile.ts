/*
 * compileDoc (S1.1): TemplateDoc → an ordinary `Template` (study A §2.1). Items are seq bodies (S0.2); the page grouping (`perFrame`) is applied by the draw
 * and, for the slide COUNT, by `withPerFrame(tpl, n)`. Everything that reads templates today (Home, codec, seq.ts, render, export) keeps working.
 */
import { liveKit } from '../../creator/live';
import { creatorOf } from '../../templates/creator/stubs';
import { themeOf } from '../../creator/oklch';
import { SLIDE_W, STORY_H, type Field, type Slide, type Template } from '../types';
import { chunkBodies, defaultSeq, defineSeq, slideList } from '../seq';
import type { SeqSlide } from '../types';
import { drawPage, type PageData, type PageItem } from './draw';
import { validateDoc } from './validate';
import '../../templates/plugins/all';
import { menuFits } from '../../templates/plugins/menuRowsGeo';
import type { TemplateDoc } from './types';
import { jobName } from './jobdoc';
import { hasProductSwitch, productWord } from './productwords';

const noop = () => {};

/** Pages of a post: the head/tail pages and the bodies grouped `per` at a time (the last group may be shorter). Mirrors seq.ts `slidesOf` for any `per`. */
export function pagesFor(tpl: Template, seq: SeqSlide[], per: number, text?: Record<string, string>) {
  const out: { kind: 'head' | 'body' | 'tail'; slots: number[]; ids: string[] }[] = [];
  const list = slideList(tpl, seq);
  const spec = tpl.seq!;
  const slotsOf = new Map(list.filter((p) => p.kind === 'body').map((p) => [p.id!, p.slots]));
  const groups = chunkBodies(seq, per, text && spec.heading ? (b) => spec.heading!(text, b.id) : undefined, text && spec.fits ? (g) => spec.fits!(text, g.map((b) => b.id)) : undefined);
  for (const p of list) if (p.kind === 'head') out.push({ kind: 'head', slots: p.slots, ids: [] });
  for (const g of groups) out.push({ kind: 'body', slots: g.flatMap((b) => slotsOf.get(b.id)!), ids: g.map((b) => b.id) });
  for (const p of list) if (p.kind === 'tail') out.push({ kind: 'tail', slots: p.slots, ids: [] });
  return out;
}

const labelOf = (f: { key: string; label: [string, string]; multiline?: boolean; placeholder?: [string, string] }): Field => ({ key: f.key, label: f.label[0], labelHi: f.label[1], value: '', multiline: f.multiline, placeholder: f.placeholder?.[0] });

/**
 * A Reel (reel916): a story template timed by its beat plan, no seq pages. Its photos are `items.fixed` first, then one per item (items.max); the words of
 * item n are `b${n}.${key}` like a seq body's, so the Words panel and the codec see the same keys either way. One page shows every item that has a photo or words.
 */
function compileReel(doc: TemplateDoc): Template {
  const [en, hi] = jobName(doc.job);
  const fixed = doc.items.fixed ?? 0;
  const n = doc.items.max;
  const st = doc.items.photo === 2 ? 2 : 1; // photo slots per item
  const cycle = !!doc.beat && !doc.beat.noCuts;
  // a cut reel with the One/Several switch counts an item by its photo (the shared word is on every item, so words say nothing)
  const wordy = !(cycle && hasProductSwitch(doc));
  const fields: Field[] = [...(doc.fields ?? []).map(labelOf), ...Array.from({ length: n }, (_, i) => doc.items.fields.map((f) => ({ ...labelOf(f), key: `b${i + 1}.${f.key}` }))).flat()];
  return {
    id: doc.id,
    format: 'story',
    light: true,
    name: en + ' (Reel)',
    nameHi: hi,
    categories: ['shops'],
    slots: fixed + doc.items.photo * n,
    duration: doc.duration ?? 8,
    ...(doc.beat ? { beat: doc.beat } : {}),
    fields,
    accents: ['#B5506B'],
    samples: Array.from({ length: fixed + doc.items.photo * n }, () => 'mithai' as const),
    draw(a) {
      const c = creatorOf(a, doc.job, doc.format);
      const th = themeOf(c.kit, c.look);
      const items: PageItem[] = Array.from({ length: n }, (_, i) => ({
        id: `b${i + 1}`,
        name: productWord(doc, a.text, c.show, `b${i + 1}`, 'name'),
        price: productWord(doc, a.text, c.show, `b${i + 1}`, 'price'),
        note: a.text[`b${i + 1}.note`] ?? '',
        line: a.text[`b${i + 1}.line`] ?? '',
        who: a.text[`b${i + 1}.who`] ?? '',
        photo: a.photos[fixed + i * st],
        sharp: !!c.sharp[fixed + i * st],
        ...(st === 2 ? { photo2: a.photos[fixed + i * 2 + 1], sharp2: !!c.sharp[fixed + i * 2 + 1] } : {}),
      })).filter((it, i) => (wordy && (it.name || it.price || it.note)) || (doc.items.photo && a.photos[fixed + i * st] && !a.photos[fixed + i * st].ph));
      // a reel the plan cuts (no `noCuts`) shows ONE item at a time: the segment's photo, the first on the end card and with no clock (the still)
      const shown = cycle && a.beat && items.length ? [items[a.beat.outro ? 0 : a.beat.photo % items.length]] : cycle ? items.slice(0, 1) : items;
      const page: PageData = { kind: 'body', index: 0, count: 1, items: shown, shared: a.text, fixed: Array.from({ length: fixed }, (_, i) => ({ photo: a.photos[i], sharp: !!c.sharp[i] })) };
      a.ctx.save();
      drawPage(a.ctx, doc, doc.body, page, c, th, 0, { t: a.t, beat: a.beat });
      a.ctx.restore();
    },
  };
}

export function compileDoc(doc: TemplateDoc): Template {
  const errs = validateDoc(doc);
  if (errs.length) throw new Error('template doc ' + doc.id + ':\n  ' + errs.join('\n  '));
  if (doc.format === 'reel916') return compileReel(doc);
  const [en, hi] = jobName(doc.job);
  const itemFields: Field[] = doc.items.fields.map(labelOf);
  const shared: Field[] = (doc.fields ?? []).map(labelOf);
  const edge = (layers: unknown[]): Slide[] => (layers.length ? [{ fields: [], draw: noop }] : []);
  const menu = doc.body.some((l) => l.k === 'items' && l.plugin === 'menuRows');
  const body: Slide = { slots: doc.items.photo, fields: itemFields, draw: noop };
  const bank = Array.from({ length: doc.items.max }, () => ({}) as Record<string, string>);
  const tpl: Template = defineSeq({
    id: doc.id,
    light: true,
    name: en + (doc.format === 'feed45' ? ' (post)' : ''),
    nameHi: hi,
    categories: ['shops'],
    duration: 6,
    accents: ['#B5506B'],
    seq: {
      head: edge(doc.head),
      body: [body],
      tail: [],
      min: doc.items.min,
      max: doc.items.max,
      def: doc.items.min,
      perPage: doc.items.perPage.default,
      // a price list's section heading (a name with no price) is never the last row of a frame (keep-with-next)
      heading: menu ? (t, id) => !!t[`${id}.name`]?.trim() && !t[`${id}.price`]?.trim() : undefined,
      fits: menu ? (t, ids) => menuFits(t, ids, doc.format !== 'feed45', liveKit().lang === 'hi') : undefined,
      shared,
      slideH: doc.format === 'feed45' ? undefined : STORY_H,
      fixed: doc.items.fixed ?? 0,
      fixedSamples: Array.from({ length: doc.items.fixed ?? 0 }, () => 'mithai' as const),
      samplePool: ['mithai'],
      unit: { en: ['item', 'items'], hi: ['आइटम', 'आइटम'] },
      badge: { en: `${doc.items.min}–${doc.items.max} items`, hi: `${doc.items.min}–${doc.items.max} आइटम` },
      bank: { en: bank, hinglish: bank, hindi: bank },
      copy: { hinglish: {}, hindi: {} },
    },
  });
  // a conditional tail page: the spec's tail list is read live (kit), so the slide count follows it
  const TAIL = edge(doc.tail);
  if (TAIL.length) Object.defineProperty(tpl.seq!, 'tail', { enumerable: true, get: () => (!doc.tailWhen || liveKit().wa?.number?.trim() ? TAIL : []) });
  tpl.draw = (a) => {
    const c = creatorOf(a, doc.job, doc.format);
    const th = themeOf(c.kit, c.look);
    const seq = a.seq ?? defaultSeq(tpl.seq!);
    const per = Math.max(1, c.perFrame ?? tpl.seq!.perPage ?? 1);
    const st = doc.items.photo === 2 ? 2 : 1; // photo slots per item
    const pages = pagesFor(tpl, seq, per, a.text);
    const count = pages.length;
    const m = a.ctx.getTransform();
    // every body page's words (a list sizes its type by the densest page, so the frames of one post match)
    const bodyItems: PageItem[][] = pages.filter((q) => q.kind === 'body').map((q) => q.ids.map((id) => ({ id, name: a.text[`${id}.name`] ?? '', price: a.text[`${id}.price`] ?? '', note: a.text[`${id}.note`] ?? '', sharp: false })));
    pages.forEach((pg, i) => {
      // a page far off the canvas is skipped (as defineSeq does): the strip draws on demand
      const x0 = m.a * (i * SLIDE_W - 48) + m.e;
      const x1 = m.a * ((i + 1) * SLIDE_W + 48) + m.e;
      if (x1 <= 0 || x0 >= a.ctx.canvas.width) return;
      const items: PageItem[] = pg.ids.map((id, j) => ({
        id,
        name: productWord(doc, a.text, c.show, id, 'name'),
        price: productWord(doc, a.text, c.show, id, 'price'),
        note: a.text[`${id}.note`] ?? '',
        line: a.text[`${id}.line`] ?? '',
        who: a.text[`${id}.who`] ?? '',
        photo: a.photos[pg.slots[j * st]],
        sharp: !!c.sharp[pg.slots[j * st]],
        // F2 `photo: 2`: the second photo of the pair
        ...(st === 2 ? { photo2: a.photos[pg.slots[j * 2 + 1]], sharp2: !!c.sharp[pg.slots[j * 2 + 1]] } : {}),
      }));
      const fx = tpl.seq!.fixed;
      const body0 = pages.find((q) => q.kind === 'body');
      const id0 = body0?.ids[0];
      const recap = pg.kind === 'tail' && body0 && id0 ? { first: { id: id0, name: a.text[`${id0}.name`] ?? '', price: a.text[`${id0}.price`] ?? '', note: '', photo: a.photos[body0.slots[0]], sharp: !!c.sharp[body0.slots[0]] }, n: pages.filter((q) => q.kind === 'body').reduce((n, q) => n + q.ids.length, 0) } : undefined;
      const page: PageData = { kind: pg.kind, index: i, count, recap, pages: bodyItems, items, shared: a.text, fixed: Array.from({ length: fx }, (_, k) => ({ photo: a.photos[k], sharp: !!c.sharp[k] })) };
      a.ctx.save();
      drawPage(a.ctx, doc, pg.kind === 'head' ? doc.head : pg.kind === 'tail' ? doc.tail : doc.body, page, c, th, i, { t: a.t, beat: a.beat });
      a.ctx.restore();
    });
  };
  return tpl;
}

/** The same template with `n` items per frame, for the slide COUNT (seq.ts reads `perPage` from the spec). Words, photos and ids are unchanged. */
export const withPerFrame = (tpl: Template, n: number): Template => {
  if (!tpl.seq || (tpl.seq.perPage ?? 1) === n) return tpl;
  // copy by descriptors so a live getter (the conditional `tail`) stays live
  const seq = Object.defineProperties({}, Object.getOwnPropertyDescriptors(tpl.seq)) as NonNullable<Template['seq']>;
  seq.perPage = n;
  return { ...tpl, seq, draw: tpl.draw };
};
