import type { Draft } from '../../ui/Editor';
import { newDraft } from '../../ui/Editor';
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
  const tpl = id ? templateOf(id) : undefined;
  if (!c || !tpl || tpl.id === d.tpl.id) return c ? { ...d, creator: { ...c, fmt } } : d;
  const nb = newDraft(tpl);
  const text = { ...nb.text };
  for (const k of Object.keys(nb.text)) if (d.text[k] !== undefined && d.text[k] !== '') text[k] = d.text[k];
  return {
    ...d,
    tpl,
    seq: nb.seq,
    grid: nb.grid,
    reel: nb.reel,
    raw: nb.raw.map((_, i) => d.raw[i] ?? null),
    crop: nb.crop.map((_, i) => d.crop[i] ?? 'auto'),
    text,
    creator: { ...c, fmt },
  };
}
