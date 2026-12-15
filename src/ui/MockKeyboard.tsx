import { useState } from 'react';

export const KB_H = 290;
const ROWS = [['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'], ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'], ['⇧', 'z', 'x', 'c', 'v', 'b', 'n', 'm', '⌫']];
const SYM = [['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'], ['@', '#', '&', '-', '+', '(', ')', '/', '*'], ['!', '"', "'", ':', ';', '?', ',', '.', '⌫']];

/** A drawn phone keyboard whose keys type into the focused box (the page cannot raise the phone's own). Design prototype only. */
export function MockKeyboard({ done, bar = true }: { done: () => void; bar?: boolean }) {
  const [shift, setShift] = useState(true);
  const [sym, setSym] = useState(false);
  const type = (k: string) => {
    const el = document.activeElement as HTMLInputElement | HTMLTextAreaElement | null;
    if (!el || (el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA')) return;
    const proto = el.tagName === 'INPUT' ? HTMLInputElement.prototype : HTMLTextAreaElement.prototype;
    const set = Object.getOwnPropertyDescriptor(proto, 'value')!.set!;
    const v = el.value;
    const s = el.selectionStart ?? v.length;
    const e = el.selectionEnd ?? s;
    let next: string;
    let pos: number;
    if (k === '⌫') {
      next = s !== e ? v.slice(0, s) + v.slice(e) : v.slice(0, Math.max(0, s - 1)) + v.slice(e);
      pos = s !== e ? s : Math.max(0, s - 1);
    } else {
      next = v.slice(0, s) + k + v.slice(e);
      pos = s + k.length;
      if (el.maxLength > 0 && next.length > el.maxLength) return;
    }
    set.call(el, next);
    el.setSelectionRange(pos, pos);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  };
  const press = (k: string) => {
    try {
      navigator.vibrate?.(6);
    } catch {
      /* no haptics */
    }
    if (k === '⇧') return setShift((x) => !x);
    if (k === '⌫') return type(k);
    type(shift && !sym && k.length === 1 ? k.toUpperCase() : k);
    if (shift) setShift(false);
  };
  const rows = sym ? SYM : ROWS;
  // Keys must not take focus from the box they type into.
  const keep = (e: React.PointerEvent | React.MouseEvent) => e.preventDefault();
  return (
    <div className="mock-kb" style={{ height: KB_H }} onPointerDown={keep} onMouseDown={keep}>
      {bar && (
        <div className="mk-top">
          <span>Mock keyboard · tap keys</span>
          <button onClick={done}>Done</button>
        </div>
      )}
      {rows.map((r, i) => (
        <div className="mk-row" key={i} style={{ padding: i === 1 ? '0 16px' : '0 3px' }}>
          {r.map((k) => (
            <button key={k} className={'mk-key' + (k === '⇧' || k === '⌫' ? ' wide' : '') + (k === '⇧' && shift ? ' on' : '')} onClick={() => press(k)} aria-label={k}>
              {shift && !sym && k.length === 1 ? k.toUpperCase() : k}
            </button>
          ))}
        </div>
      ))}
      <div className="mk-row" style={{ padding: '0 3px' }}>
        <button className="mk-key wide" onClick={() => setSym((x) => !x)}>
          {sym ? 'ABC' : '?123'}
        </button>
        <button className="mk-key" onClick={() => press(',')}>
          ,
        </button>
        <button className="mk-key space" onClick={() => press(' ')}>
          space
        </button>
        <button className="mk-key" onClick={() => press('.')}>
          .
        </button>
        <button className="mk-key go" onClick={done}>
          ↵
        </button>
      </div>
    </div>
  );
}
