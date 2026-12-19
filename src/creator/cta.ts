import type { Draft } from '../ui/Editor';

/*
 * MOUNT POINT (owner: builder D). The editor's main button for a Creator post says "Share" and opens the Share sheet by target (AC-D1);
 * Personal keeps "Save to phone". B0 STUB: the label only; `onTap` (when D sets it) replaces the default export sheet for that draft.
 */
export type Cta = { label: string; onTap?: () => void };

export function ctaFor(d: Draft, hi: boolean): Cta | null {
  if (!d.creator) return null;
  return { label: hi ? 'शेयर करें' : 'Share' };
}
