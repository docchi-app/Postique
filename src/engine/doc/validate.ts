/*
 * validateDoc (S1.1): hand-written, no dependency. A doc is plain JSON: no code, no eval, no URLs. Returns the list of problems (empty = valid);
 * `compileDoc` throws on any, so a bad doc never registers (the build fails in dev).
 */
import { FRAME_IDS, JOB_IDS, TYPE_PAIRS } from '../../creator/contract';
import { hasPlugin } from '../../templates/plugins';
import type { Layer, TemplateDoc } from './types';

const KINDS = ['ground', 'photo', 'text', 'sticker', 'shape', 'wordmark', 'counter', 'cta', 'items', 'plugin'];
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
  if (!JOB_IDS.includes(doc.job)) e.push(`${at}: unknown job ${doc.job}`);
  const it = doc.items;
  if (!it || it.min < 1 || it.max > (it.photo ? 10 : 24) || it.min > it.max) e.push(`${at}: items min/max out of 1..10 (photo-less rows: 1..24)`);
  else {
    if (!it.perPage.allowed.length || it.perPage.allowed.some((n) => n < 1 || n > (it.photo ? 4 : 8))) e.push(`${at}: perPage.allowed must be within 1..4 (rows without photos: 1..8)`);
    if (!it.perPage.allowed.includes(it.perPage.default)) e.push(`${at}: perPage.default is not allowed`);
    if (!it.fields.length) e.push(`${at}: items need at least one field`);
    if (it.fields.some((f) => !['name', 'price', 'note'].includes(f.key))) e.push(`${at}: item field keys are name | price | note`);
  }
  if (!doc.type?.pairs?.length || doc.type.pairs.some((p) => !TYPE_PAIRS.includes(p))) e.push(`${at}: type.pairs`);
  if (doc.frames.some((f) => !FRAME_IDS.includes(f))) e.push(`${at}: unknown frame`);
  const photoJob = !!it && it.photo === 1;
  if (photoJob && new Set(doc.frames).size < 7) e.push(`${at}: a photo job lists ≥7 frames (${doc.frames.length})`);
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
      if (L.k === 'photo' && L.frames?.some((f) => !FRAME_IDS.includes(f))) e.push(`${w}: unknown frame`);
    });
  walk(doc.head, 'head');
  walk(doc.body, 'body');
  walk(doc.tail, 'tail');
  if (!doc.body.some((L) => L.k === 'items')) e.push(`${at}: the body page needs an items layer`);
  scan(doc, at, e);
  return e;
}
