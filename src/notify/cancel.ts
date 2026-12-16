/**
 * A draft was deleted, finished or opened: its waiting notification goes, and one already showing in the shade is taken down (native side: pending
 * alarms by draftId, shown ones through the delivered log). Called from the drafts database (every delete path
 * ends there) and from App. Never throws, never waits for the phone.
 */
import { available, Notify } from './native';
import { loadLedger, saveLedger } from './store';

export function cancelDrafts(ids: string[]): void {
  if (!ids.length) return;
  void available()
    .then((ok) => {
      if (!ok) return;
      const set = new Set(ids);
      // Planned entries of these drafts leave the ledger; ones already sent stay (a draft is nudged once in its life, even if it was re-created).
      const ledger = loadLedger();
      const left = ledger.filter((e) => !(e.state === 'scheduled' && e.draftId && set.has(e.draftId)));
      if (left.length !== ledger.length) saveLedger(left);
      return Notify.cancelForDrafts({ draftIds: ids });
    })
    .catch(() => undefined);
}
