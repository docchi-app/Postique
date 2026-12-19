import { useEffect, useState, type ReactNode } from 'react';
import type { Strings } from '../i18n';
import { creatorR1 } from './shellFlags';

export type Tab = 'templates' | 'music';

// The two icons are the mockup's (design/music-flow): grid and note, 22 px, 1.8 stroke.
const Grid = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <rect x="3" y="3" width="7" height="9" rx="2" />
    <rect x="14" y="3" width="7" height="5" rx="2" />
    <rect x="14" y="12" width="7" height="9" rx="2" />
    <rect x="3" y="16" width="7" height="5" rx="2" />
  </svg>
);
export const NoteIcon = ({ size = 22 }: { size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M9 18V5l11-2v13" />
    <circle cx="6" cy="18" r="3" />
    <circle cx="17" cy="16" r="3" />
  </svg>
);

const editable = (e: EventTarget | null) => e instanceof HTMLElement && (e.matches('input:not([type=file]):not([type=checkbox]):not([type=radio]), textarea') || e.isContentEditable);

/** Creator screens (flag on): true while a text field has focus, i.e. the keyboard is up. The bar then steps aside instead of riding above the keyboard. */
function useKeyboardUp(on: boolean): boolean {
  const [up, setUp] = useState(false);
  useEffect(() => {
    if (!on) return;
    let t = 0;
    const set = (v: boolean) => {
      clearTimeout(t);
      // A short delay on "off": moving from one field to the next must not flash the bar.
      t = window.setTimeout(() => setUp(v), v ? 0 : 80);
    };
    const inn = (e: FocusEvent) => editable(e.target) && set(true);
    const out = (e: FocusEvent) => editable(e.target) && set(false);
    document.addEventListener('focusin', inn);
    document.addEventListener('focusout', out);
    return () => {
      clearTimeout(t);
      document.removeEventListener('focusin', inn);
      document.removeEventListener('focusout', out);
    };
  }, [on]);
  return on && up;
}

/**
 * Bottom tab bar: Templates | Music. Opaque (no backdrop blur: it sits over a grid of live canvases). While it shows, `<html>` carries
 * `has-tabs` (unless a full-screen page covers it), which lifts toasts above it (styles.css). Sheets, dialogs and Settings sit above it.
 */
export function TabBar({ s, tab, onTab, covered }: { s: Strings; tab: Tab; onTab: (t: Tab) => void; covered?: boolean }) {
  // `covered`: a full-screen page (Settings) is over the bar, so toasts need no lift.
  const kb = useKeyboardUp(creatorR1());
  useEffect(() => {
    if (covered || kb) return;
    const root = document.documentElement;
    root.classList.add('has-tabs');
    return () => root.classList.remove('has-tabs');
  }, [covered, kb]);
  const item = (t: Tab, label: string, icon: ReactNode) => (
    <button type="button" className={tab === t ? 'on' : ''} aria-current={tab === t ? 'page' : undefined} onClick={() => onTab(t)}>
      {icon}
      <span>{label}</span>
    </button>
  );
  if (kb) return null;
  return (
    <nav className="tabs" aria-label={s.tabsLabel}>
      <div className="tabs-in">
        {item('templates', s.tabTemplates, <Grid />)}
        {item('music', s.tabMusic, <NoteIcon />)}
      </div>
    </nav>
  );
}
