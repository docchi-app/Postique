/*
 * The first-run state machine of Creator Home (AC-A1..A3) in one place, so Home holds a single seam: which step the setup card is on
 * (choose · name · photos · busy · none) and what each of its buttons does. Inert while the flag is off (`on` false: nothing read, phase null).
 */
import { useState } from 'react';
import type { Lang } from '../i18n';
import { toast } from '../platform/toast';
import type { SetupPhase } from './SetupCard';
import type { ShopKind } from './kindGuess';
import { useKit } from './live';
import { addKitPhotos, editKit, newKit } from './kitActions';
import { kitStore, useKitReady } from './kitStore';
import { setChoice, setLater, useChoice, useLater } from './setupState';
import { STRINGS_A } from './strings-a';

export function useCreatorSetup(on: boolean, lang: Lang, showCreatorSide: () => void) {
  const kit = useKit();
  const ready = useKitReady(on);
  const choice = useChoice(on);
  const later = useLater(on);
  const [renaming, setRenaming] = useState(false);
  const [busy, setBusy] = useState(false);
  const phase: SetupPhase | null = !on || !ready ? null : busy ? 'busy' : renaming ? 'name' : !kit ? (choice === null ? 'choose' : choice === 'creator' ? 'name' : null) : kit.photoIds.length === 0 && !later ? 'photos' : null;
  const handlers = {
    onPersonal: () => setChoice('personal'),
    onCreator: () => {
      setChoice('creator');
      showCreatorSide();
    },
    onName: (name: string, kind: ShopKind) =>
      void (async () => {
        if (kit) await editKit(kit, { name, kind });
        else await kitStore.put(newKit(name, kind));
        setRenaming(false);
      })(),
    onFiles: (files: File[]) => {
      if (!kit) return;
      setBusy(true);
      void addKitPhotos(kit, files)
        .then((r) => r.added < files.length && toast(STRINGS_A[lang].photoFail))
        .finally(() => setBusy(false));
    },
    onLater: () => setLater(true),
    onEditName: () => setRenaming(true),
  };
  return { kit, ready, choice, phase, handlers, startSetup: () => setChoice('creator') };
}
