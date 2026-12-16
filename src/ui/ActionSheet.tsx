import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useBack } from '../platform/back';
import { useScrollLock } from './useScrollLock';
import { useToastHold } from './useToastHold';

/**
 * A bottom action sheet (Instagram, Google Photos): a scrim, the actions in a rounded panel at the foot of the screen, and a separate
 * Cancel. The page behind is locked while it is open; Back, Escape and a tap on the scrim close it. `menuClass` goes on the actions
 * list (role=menu), so the actions stay addressable on their own.
 */
export function ActionSheet({ title, cancel, menuClass, onClose, children }: { title: string; cancel: string; menuClass: string; onClose: () => void; children: ReactNode }) {
  useBack(true, onClose);
  useScrollLock();
  useToastHold();
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [onClose]);
  return createPortal(
    <div className="act-wrap" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="act-sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="grabber" aria-hidden />
        <p className="act-title">{title}</p>
        <div className={'act-list ' + menuClass} role="menu">
          {children}
        </div>
        <button className="act-cancel" onClick={onClose}>
          {cancel}
        </button>
      </div>
    </div>,
    document.body,
  );
}
