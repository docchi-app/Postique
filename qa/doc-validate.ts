/* Page side of qa/doc-validate.mjs (factory F2, AC-F4): validateDoc unit table. Every existing doc is accepted; each new rule rejects its bad case and accepts its good one. */
import '../src/templates/plugins/all';
import { validateDoc } from '../src/engine/doc/validate';
import { pairLayersOf, pairLayoutsFor } from '../src/engine/doc/pairLayouts';
import type { Layer, TemplateDoc } from '../src/engine/doc/types';

const mods = import.meta.glob('../src/templates/creator/docs/*.json', { eager: true, import: 'default' }) as Record<string, TemplateDoc>;
const DOCS = Object.entries(mods).map(([k, d]) => [k.split('/').pop()!, d] as const);
const clone = <T,>(d: T): T => JSON.parse(JSON.stringify(d));
const by = (id: string) => DOCS.find(([, d]) => d.id === id)![1];

type Mut = (d: TemplateDoc) => void;
const photoBase = () => clone(by('cr-restock-feed45'));
const reelBase = () => clone(DOCS.map(([, d]) => d).find((d) => d.format === 'reel916')!);
const setItems = (d: TemplateDoc, f: (l: Extract<Layer, { k: 'items' }>) => void) => d.body.forEach((l) => l.k === 'items' && f(l));
const pair: Mut = (d) => ((d.items.photo = 2), (d.items.perPage = { default: 1, allowed: [1, 2] }), setItems(d, (l) => (l.pair = true)));
const photoLayer = (d: TemplateDoc) => [...d.head, ...d.body].find((l) => l.k === 'photo') as Extract<Layer, { k: 'photo' }> | undefined;
const ensurePhoto = (d: TemplateDoc): Extract<Layer, { k: 'photo' }> => {
  let p = photoLayer(d);
  if (!p) d.body.unshift((p = { k: 'photo', box: 'full' }));
  return p;
};

type Case = { name: string; make: () => TemplateDoc; ok: boolean; has?: string };
const c = (name: string, ok: boolean, mk: () => TemplateDoc, ...muts: Mut[]): Case => ({ name, ok, make: () => { const d = mk(); muts.forEach((m) => m(d)); return d; } });
const cases: Case[] = [
  ...DOCS.map(([f, d]) => ({ name: 'existing doc accepted: ' + f, ok: true, make: () => clone(d) })),
  c('pair doc (photo 2 + pair layout) accepted', true, photoBase, pair),
  { ...c('photo 2 without a pair layout rejected', false, photoBase, (d) => ((d.items.photo = 2), (d.items.perPage = { default: 1, allowed: [1, 2] }))), has: 'pair' },
  { ...c('pair layer with photo 1 rejected', false, photoBase, (d) => setItems(d, (l) => (l.pair = true))), has: 'photo: 2' },
  { ...c('pair with 3 per frame rejected', false, photoBase, pair, (d) => (d.items.perPage = { default: 1, allowed: [1, 3] })), has: 'perPage' },
  { ...c('crop top 0.31 rejected', false, photoBase, (d) => (ensurePhoto(d).crop = { top: 0.31, bottom: 0 })), has: 'crop' },
  { ...c('crop bottom -0.1 rejected', false, photoBase, (d) => (ensurePhoto(d).crop = { top: 0, bottom: -0.1 })), has: 'crop' },
  c('crop 0.3 / 0.08 accepted', true, photoBase, (d) => (ensurePhoto(d).crop = { top: 0.3, bottom: 0.08 })),
  { ...c('tilt 5 rejected', false, photoBase, (d) => (ensurePhoto(d).tilt = 5)), has: 'tilt' },
  c('tilt -4 accepted', true, photoBase, (d) => (ensurePhoto(d).tilt = -4)),
  { ...c('unknown blur rejected', false, photoBase, (d) => ((ensurePhoto(d) as { blur?: string }).blur = 'all')), has: 'blur' },
  c('blur top-line accepted', true, photoBase, (d) => (ensurePhoto(d).blur = 'top-line')),
  { ...c('half on a one-photo item rejected', false, photoBase, (d) => (ensurePhoto(d).half = 1)), has: 'half' },
  { ...c('change at beyond duration rejected', false, reelBase, (d) => ((d.duration = 8), (d.changes = [{ kind: 'photo', scope: 'full', at: 9, keep: 'may' }]))), has: 'outside' },
  { ...c('changes on feed45 rejected', false, photoBase, (d) => (d.changes = [{ kind: 'frame', scope: 'full', at: 1, keep: 'must' }])), has: 'reel916 / status916' },
  { ...c('own on a non-video format rejected', false, photoBase, (d) => (d.changes = [{ kind: 'frame', scope: 'full', at: 1, keep: 'must', own: true }])), has: 'own' },
  c('changes on a reel accepted (own + per item)', true, reelBase, (d) => ((d.duration = 8), (d.changes = [{ kind: 'photo', scope: 'full', at: 0.6, keep: 'may', land: 'beat', per: 'item' }, { kind: 'frame', scope: 'full', at: 4, keep: 'must', land: 'down', own: true }, { kind: 'end', scope: 'full', at: 7, keep: 'must', land: 'down' }]))),
  { ...c('unknown move rejected', false, photoBase, (d) => (d.motion = { parts: { x: { move: 'wobble' } } })), has: 'unknown move' },
  c('new moves type / draw / pop accepted', true, photoBase, (d) => (d.motion = { parts: { a: { move: 'type' }, b: { move: 'draw' }, c: { move: 'pop' } } })),
  { ...c('fit.min 20 rejected', false, photoBase, (d) => d.body.unshift({ k: 'text', field: 'name', of: 'item', role: 'display', box: { x: 0, y: 0, w: 100, h: 50 }, fit: { max: 40, min: 20, lines: 1 } })), has: '26' },
  { ...c('6 frames on a pair job rejected', false, photoBase, pair, (d) => (d.frames = d.frames.slice(0, 6))), has: '≥7' },
  { ...c('unknown item field key rejected', false, photoBase, (d) => ((d.items.fields[0] as { key: string }).key = 'blurb')), has: 'item field keys' },
  c('item fields who / line accepted', true, photoBase, (d) => (d.items.fields = [{ key: 'line', label: ['Line', 'लाइन'], optional: true }, { key: 'who', label: ['Name', 'नाम'], optional: true }])),
  { ...c('when.date without a date field rejected', false, photoBase, (d) => d.body.unshift({ k: 'cta', y: 100, when: { date: true } })), has: 'date' },
  c('when.date with a date field accepted', true, photoBase, (d) => ((d.fields = [...(d.fields ?? []), { key: 'date', label: ['Date', 'तारीख'], optional: true }]), d.body.unshift({ k: 'cta', y: 100, when: { date: true } }))),
  c('no item fields but shared fields accepted (Product Reel)', true, photoBase, (d) => ((d.items.fields = []), (d.fields = d.fields?.length ? d.fields : [{ key: 'name', label: ['Name', 'नाम'] }]))),
  { ...c('no item fields and no shared fields rejected', false, photoBase, (d) => ((d.items.fields = []), (d.fields = []))), has: 'at least one field' },
  { ...c('unknown job rejected', false, photoBase, (d) => ((d as { job: string }).job = 'cr-nope')), has: 'unknown job' },
  c('factory job id cr-love accepted', true, photoBase, (d) => ((d as { job: string }).job = 'cr-love')),
];

/** pairLayouts: every id × 1..2 pairs gives 2n photo layers (half 0 = before, 1 = after), inside the post; `split` has the 4 px divider at x 538..542. */
const pairChecks = () =>
  [false, true].flatMap((tall) =>
    [1, 2].flatMap((n) =>
      pairLayoutsFor(n).map((o) => {
        const A = tall ? { x: 72, y: 380, w: 936, h: 1160 } : { x: 72, y: 150, w: 936, h: 1000 };
        const ls = pairLayersOf(o.id, n, A, tall);
        const ph = ls.filter((l) => l.k === 'photo') as Extract<Layer, { k: 'photo' }>[];
        const H = tall ? 1920 : 1350;
        const inside = ph.every((l) => l.box !== 'full' && l.box.x >= 0 && l.box.y >= 0 && l.box.x + l.box.w <= 1080 && l.box.y + l.box.h <= H);
        const halves = ph.filter((l) => l.half === 0).length === n && ph.filter((l) => l.half === 1).length === n;
        const rule = ls.find((l) => l.k === 'shape' && l.shape === 'vrule') as Extract<Layer, { k: 'shape' }> | undefined;
        const ruleOk = o.id === 'split' ? !!rule && rule.box.w === 4 && rule.box.x === 538 : !rule;
        const pass = ph.length === 2 * n && inside && halves && ruleOk;
        return { name: `pair layout ${o.id} x${n} ${tall ? 'tall' : 'feed45'}`, pass, why: pass ? '' : `photos ${ph.length} inside ${inside} halves ${halves} rule ${ruleOk}` };
      }),
    ),
  );

(window as unknown as { docValidate: () => { name: string; pass: boolean; why: string }[] }).docValidate = () => [
  ...pairChecks(),
  ...cases.map((k) => {
    const errs = validateDoc(k.make());
    const rejected = errs.length > 0;
    const pass = rejected === !k.ok && (k.ok || !k.has || errs.some((e) => e.includes(k.has!)));
    return { name: k.name, pass, why: pass ? '' : k.ok ? 'rejected: ' + errs.join(' | ') : errs.length ? 'wrong reason: ' + errs.join(' | ') : 'accepted' };
  }),
];
