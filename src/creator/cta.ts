import type { Draft } from '../ui/Editor';

/*
 * MOUNT POINT (owner: builder D). The editor's main button for a Creator post says "Share" (AC-D1) and, like Preview's own button, opens the
 * Share sheet by target through the editor's `onExport` (App shows <CreatorShare/> for a Creator draft); Personal keeps "Save to phone".
 */
export type Cta = { label: string };

export function ctaFor(d: Draft, hi: boolean): Cta | null {
  if (!d.creator) return null;
  return { label: hi ? 'शेयर करें' : 'Share' };
}
