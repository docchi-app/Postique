import { useEffect, useId, useRef } from 'react';
import { useBack } from '../platform/back';
import type { Strings } from '../i18n';

/**
 * Asked when the editor is left with changes that were not saved. With autosave (drafts) it only comes up when the draft could not be
 * written (`fail`: the phone is out of space, or this browser window does not allow drafts), or for a post the person chose not to keep. Back (the phone's or the browser's) and Esc mean "Keep editing".
 * Modal: focus stays inside, and goes back to where it was when the person keeps editing.
 */
export function DiscardDialog({ s, onKeep, onDiscard, fail, onFree }: { s: Strings; onKeep: () => void; onDiscard: () => void; fail?: 'quota' | 'unavailable'; onFree?: () => void }) {
  useBack(true, onKeep);
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const before = useRef(document.activeElement as HTMLElement | null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onKeep();
      } else if (e.key === 'Tab') {
        const items = Array.from(box.current?.querySelectorAll('button') ?? []);
        const at = items.indexOf(document.activeElement as HTMLButtonElement);
        const next = e.shiftKey ? (at <= 0 ? items.length - 1 : at - 1) : at < 0 || at === items.length - 1 ? 0 : at + 1;
        e.preventDefault();
        items[next]?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    const back = before.current;
    return () => {
      document.removeEventListener('keydown', onKey);
      back?.focus?.();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="note-wrap" onClick={(e) => e.target === e.currentTarget && onKeep()}>
      <div ref={box} className="note" role="dialog" aria-modal="true" aria-labelledby={id + 't'} aria-describedby={id + 'b'}>
        <h3 id={id + 't'}>{fail ? s.failTitle : s.discardTitle}</h3>
        <p id={id + 'b'}>{fail ? (fail === 'quota' ? s.failFull : s.failPriv) : s.discardBody}</p>
        <button className="primary wide" onClick={onKeep} autoFocus>
          {s.keepEditing}
        </button>
        {fail === 'quota' && onFree && (
          <button className="secondary wide" onClick={onFree}>
            {s.freeUp}
          </button>
        )}
        <button className="secondary wide" onClick={onDiscard}>
          {s.discard}
        </button>
      </div>
    </div>
  );
}
