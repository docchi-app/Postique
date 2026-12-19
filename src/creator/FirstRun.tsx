/*
 * MOUNT POINT (owner: builder A). App.tsx renders `<CreatorFirstRun/>` once, gated on `creatorR1()`. The first-run card itself sits in Home's layout
 * (the song card's slot: SetupCard.tsx, driven by Home), so this mount only wakes the kit at app start: it reads the kit from the device and counts
 * its bytes into the shared cap (kitStore `initKit`), so a draft opened from a notification or a shared photo already has the shop's kit.
 */
import { useEffect } from 'react';
import { initKit } from './kitStore';

export function CreatorFirstRun(props: { lang: string; onOpenDraft: (id: string) => Promise<void> | void }) {
  void props;
  useEffect(() => void initKit(), []);
  return null;
}
