import type { Draft } from '../../ui/Editor';
import { defaultGrid } from '../../engine/layout';
import { nextSlide, seqFields, seqOfLength, seqSlots, slotMap } from '../../engine/seq';
import { renumberPlaces } from '../../engine/placed';
import type { Template } from '../../engine/types';
import { withPerFrame } from '../../engine/doc/compile';
import { DEFAULT_REEL } from '../../engine/beat/choice';
import { docById, perFrameFor } from './model';
import { templateOf } from '../../drafts/codec';
import { templateFor } from '../jobs';
import type { Fmt } from '../contract';

const ITEM_KEY = /^b\d+\./;

/**
 * The post's items moved into another variant's shape. A Post / Status keeps an item's words under its id (`d.seq` gives the order); a Reel has no `seq`
 * and reads them by position (`b1…`), so going there renames them into display order and drops the words of removed items. Items the target has no room
 * for stay stored: a Reel keeps them after its own slots, a `seq` post keeps their photos as spare.
 */
export function recast(d: Draft, tpl: Template): Pick<Draft, 'seq' | 'raw' | 'crop' | 'text' | 'spare' | 'edit'> {
  const doc = docById(tpl.id) ?? docById(d.tpl.id);
  const fixed = doc?.items.fixed ?? 0;
  const st = doc?.items.photo ?? 1;
  const spec = tpl.seq;
  let seq: Draft['seq'];
  let text = d.text;
  let edit = d.edit;
  let from = d.raw.map((img, i) => ({ img, crop: d.crop[i] ?? ('auto' as const) }));
  if (!spec) {
    if (d.tpl.seq && d.seq) {
      const bodies = slotMap(d.tpl, d.seq).bodies;
      text = Object.fromEntries(Object.entries(d.text).filter(([k]) => !ITEM_KEY.test(k)));
      edit = renumberPlaces(d.edit, bodies.map((b) => b.id));
      bodies.forEach((b, i) => {
        for (const [k, v] of Object.entries(d.text)) if (k.startsWith(b.id + '.')) text[`b${i + 1}${k.slice(b.id.length)}`] = v;
      });
      from = [...from.slice(0, fixed), ...bodies.flatMap((b) => from.slice(b.start, b.start + b.count))];
    }
  } else if (d.tpl.seq && d.seq) {
    seq = d.seq.slice(0, spec.max);
    while (seq.length < spec.min) seq.push(nextSlide(spec, seq));
  } else {
    // from a Reel: as many items as reach the last one with a photo or a word
    let n = 0;
    for (let i = fixed; st && i < from.length; i++) if (from[i].img) n = Math.max(n, Math.floor((i - fixed) / st) + 1);
    for (const [k, v] of Object.entries(d.text)) if (ITEM_KEY.test(k) && v.trim()) n = Math.max(n, parseInt(k.slice(1), 10));
    seq = seqOfLength(spec, Math.min(spec.max, Math.max(spec.min, n)));
  }
  const slots = spec ? seqSlots(tpl, seq!) : Math.max(tpl.slots, from.length);
  const spare = [...(d.spare ?? []), ...from.slice(slots).flatMap((s) => (s.img ? [{ img: s.img, crop: s.crop }] : []))];
  return {
    seq,
    text,
    ...(d.edit ? { edit } : {}),
    raw: Array.from({ length: slots }, (_, i) => from[i]?.img ?? null),
    crop: Array.from({ length: slots }, (_, i) => from[i]?.crop ?? 'auto'),
    ...(spare.length ? { spare } : {}),
  };
}

/**
 * S3.4: switch the variant of a Creator post being edited (Status 9:16 ↔ Post 4:5 ↔ Reel). Photos and words move with their item (`recast`), the rest starts
 * at that template's own day-1 fields. The Look, text options, song and per-field `show` carry over untouched.
 */
export function switchCreatorFmt(d: Draft, fmt: Fmt): Draft {
  const c = d.creator;
  const id = c && templateFor(c.job, fmt);
  const base = id ? templateOf(id) : undefined;
  if (!c || !base || base.id === d.tpl.id) return c ? { ...d, creator: { ...c, fmt } } : d;
  // No newDraft here (it refreshes date copy and takes the pending Reel): items, photos and words all carry over.
  const per = perFrameFor(docById(base.id), c.perFrame);
  const tpl = withPerFrame(base, per);
  const moved = recast(d, tpl);
  const defaults = Object.fromEntries((moved.seq ? seqFields(tpl, moved.seq) : tpl.fields).map((f) => [f.key, f.value]));
  const text = { ...defaults };
  for (const [k, v] of Object.entries(moved.text)) if (v !== undefined && (v !== '' || !(k in defaults))) text[k] = v;
  return {
    ...d,
    ...moved,
    tpl,
    grid: defaultGrid(tpl),
    reel: d.reel ?? (tpl.beat ? DEFAULT_REEL : undefined),
    text,
    // a Reel has no pages: the person's own number waits for the way back
    creator: { ...c, fmt, perFrame: tpl.seq ? per : c.perFrame },
  };
}
