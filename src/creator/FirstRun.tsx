/*
 * MOUNT POINT (owner: builder A). App.tsx renders `<CreatorFirstRun/>` once, gated on `creatorR1()`: the "Who's this for? Personal · Creator" card and the
 * setup flow (name, 3 photos, aha: AC-A1..A3). B0 STUB: renders nothing.
 */
export function CreatorFirstRun(props: { lang: string; onOpenDraft: (id: string) => Promise<void> | void }) {
  void props;
  return null;
}
