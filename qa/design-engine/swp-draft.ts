/* The page of swp-draft.mjs: the real editor around a draft begun with photos, and the calls the buttons of S5 and S6 will make. */
import { createElement as h, StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../../src/styles.css';
import { Editor, newDraft, type Draft } from '../../src/ui/Editor';
import { settle } from '../../src/ui/draftEdits';
import { openChoice, photosOf, replaceChoice, type Memory } from '../../src/ui/fromPhotos';
import { addSlide, removeSlide, savedDraft } from '../../src/ui/seqEdit';
import { STRINGS } from '../../src/i18n';
import { DESIGNS } from '../../src/templates/designs';
import { forAny } from '../../src/engine/design/rank';
import { defaultSeq, seqSlots, slotMap } from '../../src/engine/seq';
import { chooseDesigns } from '../../src/engine/design/choose';
import { lineOf } from '../../src/engine/design/line';
import { loadFiles } from '../../src/engine/photo';
import { saver } from '../../src/drafts/queue';
import * as db from '../../src/drafts/db';
import { decode, photoIdsIn } from '../../src/drafts/codec';

let d: Draft;
let tongue: 'en' | 'hi' = 'en';
let put: (f: (d: Draft) => Draft) => void;
const App = ({ first }: { first: Draft }) => {
  const [x, set] = useState(first);
  d = x;
  put = set;
  return h(Editor, { d: x, set, s: STRINGS[tongue], lang: tongue, reviewKey: 0, onBack() {}, onExport() {} } as never);
};
let root: ReturnType<typeof createRoot> | undefined;
const show = (x: Draft) => {
  root?.unmount();
  root = createRoot(document.getElementById('root')!);
  root.render(h(StrictMode, null, h(App, { first: x })));
};
const design = (id: string) => forAny(DESIGNS).find((t) => t.id.includes(id))!;
/** What the engine will answer, without it: photo (v + k) mod m at view place v. */
const choice = (id: string, m: number, k = 0) => {
  const t = design(id);
  const seq = defaultSeq(t.seq!);
  const order: number[] = Array(seqSlots(t, seq)).fill(0);
  slotMap(t, seq).reading.forEach((s, v) => (order[s] = (v + k) % m));
  return { design: t, seq, order, unused: [...Array(m).keys()].filter((i) => !order.includes(i)) };
};
const name = (f?: File | null) => f?.name ?? '-';
const stateOf = (x: Draft) => ({
  tpl: x.tpl.id, seq: x.seq?.map((s) => s.id).join(), raw: x.raw.map((i) => name(i?.src)), crop: x.crop, spare: (x.spare ?? []).map((s) => name(s.img.src)),
  pick: x.pick?.map(name), held: x.held ?? [], line: x.line ?? null, again: x.again ?? null, text: x.text, filter: x.filter, strength: x.strength, watermark: x.watermark, reel: x.reel ?? null,
});
Object.assign(window, {
  t: {
    state: () => stateOf(d),
    /** The photos as the post is read, one for each view place. */
    read: () => slotMap(d.tpl, d.seq!).reading.map((s) => name(d.raw[s]?.src)),
    /** The photos of the open post as the engine arranges them for this design alone, by name. */
    async arranged() { const ph = photosOf(d); return (await chooseDesigns(ph, [d.tpl]).first)!.order.map((i) => name(ph[i].src)); },
    async open(files: File[], id: string, m: Memory) { show(openChoice([null, ...(await loadFiles(files, 1024))], { ...choice(id, files.length), ...shift(choice(id, files.length)) }, m)); },
    /** Begun for real: the engine's design and line. `lang`: of the editor. */
    async begin(files: File[], over = 0, lang: 'en' | 'hi' = 'en') {
      tongue = lang;
      const photos = await loadFiles(files, 1024);
      const job = chooseDesigns(photos);
      const c = (await job.first)!;
      await job.list;
      show(openChoice(photos, c, { line: lineOf({ ...c, lost: job.lost, nulls: 0, over, took: job.took }) ?? undefined }));
    },
    /** Only the first photo is left (no design for one photo is live yet). */
    one: () => put((x) => settle(x, { ...x, raw: x.raw.map(() => x.raw[0]), spare: [], held: [], pick: [x.raw[0]!.src!] })),
    /** Writes the open draft as a record, for the app to open. */
    async seed(id: string, status: 'draft' | 'saved') {
      saver.save(id, d, undefined, status);
      await saver.flush();
      saver.forget(id);
    },
    old: (id: string) => show(newDraft(design(id))),
    another: (id: string, m: Memory) => put((x) => settle(x, replaceChoice(x, photosOf(x), choice(id, photosOf(x).length), m))),
    rearrange: (k: number, m: Memory) => put((x) => settle(x, replaceChoice(x, photosOf(x), choice(x.tpl.id, photosOf(x).length, k), m))),
    set: (p: Partial<Draft>) => put((x) => settle(x, { ...x, ...p })),
    /** Pure slide edits: the photo in each held slot before and after. */
    slides() {
      const at = (x: Draft) => (x.held ?? []).map((s) => name(x.raw[s]?.src));
      const all = { ...d, held: d.raw.map((_, i) => i) };
      return [at(d), at(addSlide(d, 'en')), ...d.seq!.map((b) => { const r = removeSlide(all, b.id); return r.held!.length === r.raw.length && r.raw.length < d.raw.length ? 'ok' : 'bad'; }), at(savedDraft(d))];
    },
    draft: () => d,
    /** Opens the record of `reopen` as an app from before the photo ground wrote it: without the last spot. */
    async early() {
      const rec = (await db.getDraft('swp'))!;
      const recs = await db.getPhotos(photoIdsIn(rec.json));
      const j = JSON.parse(rec.json);
      for (const k of ['raw', 'crop', 'pan']) if (Array.isArray(j[k])) j[k].length = Math.min(j[k].length, d.raw.length - 1);
      show(await decode(JSON.stringify(j), rec.v, new Map(recs.flatMap((r) => (r ? [[r.id, r] as const] : [])))));
      return j.raw.length;
    },
    async reopen() {
      await saver.save('swp', d, undefined, 'draft');
      await saver.flush();
      const rec = (await db.getDraft('swp'))!;
      const recs = await db.getPhotos(photoIdsIn(rec.json));
      const x = await decode(rec.json, rec.v, new Map(recs.flatMap((r) => (r ? [[r.id, r] as const] : []))));
      const older = JSON.parse(rec.json);
      delete older.pick; delete older.held;
      const y = await decode(JSON.stringify(older), rec.v, new Map());
      show(x);
      return { keys: Object.keys(JSON.parse(rec.json)), older: 'pick' in y || 'held' in y };
    },
  },
});
/** Photo 0 of the list did not open (null): the numbers move by one. */
const shift = (c: ReturnType<typeof choice>) => ({ order: c.order.map((i) => i + 1), unused: c.unused.map((i) => i + 1) });
document.body.dataset.ready = '1';
