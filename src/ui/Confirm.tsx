import { useEffect, useId, useRef } from 'react';
import { useBack } from '../platform/back';
import { useScrollLock } from './useScrollLock';
import { useToastHold } from './useToastHold';

/**
 * A small modal in the app's own style: a primary "no" (the safe choice, focused first), an optional extra action, and the "yes" below.
 * Back and Esc mean "no". Focus stays inside, and goes back to where it was when the dialog closes.
 */
export function Confirm({ title, body, yes, no, onYes, onNo, extra, danger = true }: { title: string; body: string; yes: string; no: string; onYes: () => void; onNo: () => void; extra?: { label: string; onClick: () => void }; danger?: boolean }) {
  useBack(true, onNo);
  useScrollLock();
  useToastHold();
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const before = useRef(document.activeElement as HTMLElement | null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onNo();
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
    <div className="note-wrap" onClick={(e) => e.target === e.currentTarget && onNo()}>
      <div ref={box} className="note" role="dialog" aria-modal="true" aria-labelledby={id + 't'} aria-describedby={id + 'b'}>
        <h3 id={id + 't'}>{title}</h3>
        <p id={id + 'b'}>{body}</p>
        <button className="primary wide" onClick={onNo} autoFocus>
          {no}
        </button>
        {extra && (
          <button className="secondary wide" onClick={extra.onClick}>
            {extra.label}
          </button>
        )}
        <button className={'secondary wide' + (danger ? ' danger' : '')} onClick={onYes}>
          {yes}
        </button>
      </div>
    </div>
  );
}
