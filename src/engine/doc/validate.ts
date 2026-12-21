/*
 * validateDoc (S1.1): hand-written, no dependency. A doc is plain JSON: no code, no eval, no URLs. Returns the list of problems (empty = valid);
 * `compileDoc` throws on any, so a bad doc never registers (the build fails in dev).
 */
import { DOC_JOB_IDS, FRAME_IDS, ITEM_FIELDS, TYPE_PAIRS } from '../../creator/contract';
import { MOVES } from './moves';
import { isPairLayout } from './pairLayouts';
import { hasPlugin } from '../../templates/plugins';
import type { Layer, TemplateDoc } from './types';

const KINDS = ['ground', 'photo', 'text', 'sticker', 'shape', 'wordmark', 'counter', 'cta', 'items', 'plugin'];
/** Move ids a doc may name: today's registry + the factory's signature moves (their poses land with F5's moves.ts). */
const NEW_MOVES = ['type', 'draw'];
const CHANGE_KINDS = ['photo', 'frame', 'text', 'end'];
const URLISH = /(https?:|data:|javascript:|\/\/|\beval\b|=>|function\s*\()/i;

function scan(v: unknown, path: string, out: string[]) {
  if (typeof v === 'string' && URLISH.test(v)) out.push(`${path}: looks like a URL or code`);
  else if (Array.isArray(v)) v.forEach((x, i) => scan(x, `${path}[${i}]`, out));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) scan(x, `${path}.${k}`, out);
}

export function validateDoc(doc: TemplateDoc): string[] {
  const e: string[] = [];
  const at = doc?.id ?? '?';
  if (!doc || typeof doc !== 'object') return ['not an object'];
  if (doc.schema !== 1) e.push(`${at}: schema ${doc.schema} (this engine reads 1)`);
  if (!doc.id) e.push('no id');
  if (!(DOC_JOB_IDS as string[]).includes(doc.job)) e.push(`${at}: unknown job ${doc.job}`);
  const it = doc.items;
  if (!it || it.min < 1 || it.max > (it.photo ? 10 : 24) || it.min > it.max) e.push(`${at}: items min/max out of 1..10 (photo-less rows: 1..24)`);
  else {
    if (!it.perPage.allowed.length || it.perPage.allowed.some((n) => n < 1 || n > (it.photo === 2 ? 2 : it.photo ? 4 : 8))) e.push(`${at}: perPage.allowed must be within 1..4 (pairs: 1..2, rows without photos: 1..8)`);
    if (!it.perPage.allowed.includes(it.perPage.default)) e.push(`${at}: perPage.default is not allowed`);
    if (!it.fields.length && !doc.fields?.length) e.push(`${at}: items need at least one field (or the doc shared fields)`);
    if (it.fields.some((f) => !(ITEM_FIELDS as readonly string[]).includes(f.key))) e.push(`${at}: item field keys are ${ITEM_FIELDS.join(' | ')}`);
    if (![0, 1, 2].includes(it.photo)) e.push(`${at}: items.photo is 0, 1 or 2`);
  }
  if (!doc.type?.pairs?.length || doc.type.pairs.some((p) => !TYPE_PAIRS.includes(p))) e.push(`${at}: type.pairs`);
  if (doc.frames.some((f) => !FRAME_IDS.includes(f))) e.push(`${at}: unknown frame`);
  const photoJob = !!it && it.photo >= 1;
  if (photoJob && new Set(doc.frames).size < 7) e.push(`${at}: a photo job lists ≥7 frames (${doc.frames.length})`);
  const itemsLayers = [...doc.head, ...doc.body, ...doc.tail].filter((L) => L.k === 'items');
  if (it?.photo === 2 && !itemsLayers.some((L) => L.k === 'items' && L.pair)) e.push(`${at}: photo: 2 needs an items layer with pair: true (a non-pair layout cannot place two photos)`);
  if (it?.photo !== 2 && itemsLayers.some((L) => L.k === 'items' && L.pair)) e.push(`${at}: pair layout needs items.photo: 2`);
  if (it?.photo === 2 && it.perPage?.allowed?.some((n) => !isPairLayout('diptych', n) && n !== 2)) e.push(`${at}: pair layouts exist for 1 and 2 pairs per frame`);
  const shared = new Set((doc.fields ?? []).map((f) => f.key));
  const walk = (ls: Layer[], where: string) =>
    ls.forEach((L, i) => {
      const w = `${at} ${where}[${i}]`;
      if (!KINDS.includes(L.k)) return void e.push(`${w}: unknown layer ${L.k}`);
      if (L.k === 'items' && L.plugin && !hasPlugin(L.plugin)) e.push(`${w}: unknown plugin ${L.plugin}`);
      if (L.k === 'plugin' && !hasPlugin(L.name)) e.push(`${w}: unknown plugin ${L.name}`);
      if ((L.k === 'text' || L.k === 'sticker') && L.of !== 'item' && !shared.has(L.field)) e.push(`${w}: ${L.field} is not a shared field`);
      if (L.k === 'text' && L.fit && L.fit.min < 26) e.push(`${w}: fit.min below the 26 px floor`);
      if (L.k === 'items' && L.layout === 'list' && photoJob) e.push(`${w}: list layout is for photo-less items`);
      if (L.k === 'photo') {
        if (L.crop && [L.crop.top, L.crop.bottom].some((v) => !(v >= 0 && v <= 0.3))) e.push(`${w}: crop top/bottom must be within 0..0.3`);
        if (L.tilt !== undefined && !(Math.abs(L.tilt) <= 4)) e.push(`${w}: tilt must be within −4..4 degrees`);
        if (L.blur && L.blur !== 'top-line') e.push(`${w}: unknown blur ${L.blur}`);
        if (L.half !== undefined && it?.photo !== 2) e.push(`${w}: half needs items.photo: 2`);
      }
      if (typeof L.when === 'object' && L.when.date && !shared.has('date')) e.push(`${w}: when.date needs a shared field "date"`);
      if (L.k === 'photo' && L.frames?.some((f) => !FRAME_IDS.includes(f))) e.push(`${w}: unknown frame`);
    });
  walk(doc.head, 'head');
  walk(doc.body, 'body');
  walk(doc.tail, 'tail');
  const known = new Set([...Object.keys(MOVES), ...NEW_MOVES]);
  for (const [name, p] of Object.entries(doc.motion?.parts ?? {})) if (!known.has(p.move)) e.push(`${at}: motion part ${name}: unknown move ${p.move}`);
  if (doc.changes) {
    const video = doc.format === 'reel916' || doc.format === 'status916';
    const dur = doc.duration ?? 8;
    if (!video) e.push(`${at}: changes are for reel916 / status916 only`);
    doc.changes.forEach((c, i) => {
      const w = `${at} changes[${i}]`;
      if (!CHANGE_KINDS.includes(c.kind)) e.push(`${w}: unknown kind ${c.kind}`);
      if (!(c.at >= 0 && c.at <= dur)) e.push(`${w}: at ${c.at} is outside 0..${dur} s`);
      if (c.own && !video) e.push(`${w}: own is for a video format`);
      if (c.per && c.per !== 'item') e.push(`${w}: per is 'item'`);
    });
  }
  if (!doc.body.some((L) => L.k === 'items' || (L.k === 'photo' && L.of !== 'fixed'))) e.push(`${at}: the body page needs an items layer (or a photo layer of an item: Product Reel shows one item at a time)`);
  scan(doc, at, e);
  return e;
}
