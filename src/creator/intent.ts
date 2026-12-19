/*
 * A hand-over between builders: "Share" on Home's Today card opens the draft and wants the Share sheet up at once (screen 11 -> 12, one tap).
 * A sets `shareOnOpen = draftId` right before `onOpenDraft(id)`; D's Share code (ctaFor / the editor mount) calls `takeShareIntent(draftId)` when the
 * draft is open and opens its sheet if that returns true. Until D does, the draft just opens (the CTA says Share).
 */
let shareOnOpen: string | null = null;
export const wantShare = (id: string) => void (shareOnOpen = id);
export function takeShareIntent(id: string): boolean {
  const yes = shareOnOpen === id;
  if (yes) shareOnOpen = null;
  return yes;
}
