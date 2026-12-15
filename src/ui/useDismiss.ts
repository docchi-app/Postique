import { useEffect, type RefObject } from 'react';

/** While `active`, a press outside `ref` or Escape calls `onClose` (popup menus). */
export function useDismiss(ref: RefObject<HTMLElement | null>, active: boolean, onClose: () => void) {
  useEffect(() => {
    if (!active) return;
    // The button that opens the menu toggles it itself.
    const out = (e: Event) => !ref.current?.contains(e.target as Node) && !(e.target as Element).closest?.('[aria-haspopup="menu"]') && onClose();
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('pointerdown', out, true);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', out, true);
      document.removeEventListener('keydown', esc);
    };
  }, [ref, active, onClose]);
}
