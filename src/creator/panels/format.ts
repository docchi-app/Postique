import type { Draft } from '../../ui/Editor';
import { defaultGrid } from '../../engine/layout';
import { seqFields, seqOfLength, seqSlots } from '../../engine/seq';
import { withPerFrame } from '../../engine/doc/compile';
import { DEFAULT_REEL } from '../../engine/beat/choice';
import { docById, perFrameFor } from './model';
import { templateOf } from '../../drafts/codec';
import { templateFor } from '../jobs';
import type { Fmt } from '../contract';

/**
 * S3.4: switch the variant of a Creator post being edited (Status 9:16 ↔ Post 4:5 ↔ Reel). Photos and words follow by slot order and key: whatever the other
 * variant has the same of is kept, the rest starts at that template's own day-1 fields. The Look, text options and per-field `show` carry over untouched.
 */
export function switchCreatorFmt(d: Draft, fmt: Fmt): Draft {
  const c = d.creator;
  const id = c && templateFor(c.job, fmt);
  const base = id ? templateOf(id) : undefined;
  if (!c || !base || base.id === d.tpl.id) return c ? { ...d, creator: { ...c, fmt } } : d;
  // No newDraft here (it refreshes date copy and takes the pending Reel): items, photos and words all carry over.
  const per = perFrameFor(docById(base.id), c.perFrame);
  const tpl = withPerFrame(base, per);
  let seq: Draft['seq'];
  let slots = tpl.slots;
  if (tpl.seq) {
    const spec = tpl.seq;
    const filled = d.raw.slice(spec.fixed).filter(Boolean).length;
    seq = d.seq ? seqOfLength(spec, Math.min(spec.max, Math.max(spec.min, d.seq.length))) : seqOfLength(spec, Math.min(spec.max, Math.max(spec.min, filled)));
    slots = seqSlots(tpl, seq);
  }
  const defaults = Object.fromEntries((seq ? seqFields(tpl, seq) : tpl.fields).map((f) => [f.key, f.value]));
  const text = { ...defaults };
  for (const [k, v] of Object.entries(d.text)) if (v !== undefined && (v !== '' || !(k in defaults))) text[k] = v;
  return {
    ...d,
    tpl,
    seq,
    grid: defaultGrid(tpl),
    reel: tpl.beat ? (d.reel ?? DEFAULT_REEL) : undefined,
    raw: Array.from({ length: slots }, (_, i) => d.raw[i] ?? null),
    crop: Array.from({ length: slots }, (_, i) => d.crop[i] ?? 'auto'),
    text,
    creator: { ...c, fmt, perFrame: per },
  };
}
