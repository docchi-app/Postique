import { useBack } from '../platform/back';
import type { Strings } from '../i18n';

/** Asked when the editor is left with changes that were not saved. Back (the phone's or the browser's) counts as "Keep editing". */
export function DiscardDialog({ s, onKeep, onDiscard }: { s: Strings; onKeep: () => void; onDiscard: () => void }) {
  useBack(true, onKeep);
  return (
    <div className="note-wrap" onClick={(e) => e.target === e.currentTarget && onKeep()}>
      <div className="note" role="dialog" aria-label={s.discardTitle}>
        <h3>{s.discardTitle}</h3>
        <p>{s.discardBody}</p>
        <button className="primary wide" onClick={onKeep} autoFocus>
          {s.keepEditing}
        </button>
        <button className="secondary wide" onClick={onDiscard}>
          {s.discard}
        </button>
      </div>
    </div>
  );
}
