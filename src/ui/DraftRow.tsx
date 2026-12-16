import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Lang, Strings } from '../i18n';
import * as db from '../drafts/db';
import { ago, deleteWithUndo, templateName, useDrafts, type DraftItem } from '../drafts/store';
import { haptic } from './motion';
import { useDismiss } from './useDismiss';
import { useScrollLock } from './useScrollLock';

const Check = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);
export const GearIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <circle cx="12" cy="12" r="3.2" />
    <path d="M19.4 14.4a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h0a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v0a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z" />
  </svg>
);
export const Dots = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden>
    <circle cx="12" cy="5.5" r="1.7" />
    <circle cx="12" cy="12" r="1.7" />
    <circle cx="12" cy="18.5" r="1.7" />
  </svg>
);

type CardProps = { it: DraftItem; s: Strings; lang: Lang; onOpen: (id: string) => void };

function DraftCard({ it, s, lang, onOpen }: CardProps) {
  // The menu is drawn in <body> at the ⋯ button's place: inside the row's sideways scroller it would be clipped.
  const [menu, setMenu] = useState<{ top: number; right: number } | null>(null);
  const pop = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const close = () => setMenu(null);
  useDismiss(pop, !!menu, close);
  useScrollLock(!!menu);
  const place = () => {
    const r = btn.current?.getBoundingClientRect();
    // Follow the ⋯ button when the row or page scrolls (focus can scroll the card into view); close once it leaves the screen.
    if (!r || r.bottom < 0 || r.top > window.innerHeight || r.right < 0 || r.left > window.innerWidth) return close();
    setMenu({ top: r.bottom + 4, right: Math.max(8, window.innerWidth - r.right) });
  };
  useEffect(() => {
    if (!menu) return;
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    return () => {
      window.removeEventListener('scroll', place, true);
      window.removeEventListener('resize', place);
    };
  }, [!!menu]);
  const toggle = () => (menu ? close() : place());
  const name = templateName(it.tplId, lang === 'hi');
  const del = () => {
    close();
    haptic();
    deleteWithUndo([it.id], s);
  };
  if (!it.openable) {
    return (
      <div className="dc broken" data-draft={it.id}>
        <div className="dc-t dwarn">
          <span aria-hidden>!</span>
        </div>
        <div className="dc-b">
          <span className="n">{s.cantOpen}</span>
          <span className="m">{it.why === 'newer' ? s.cantOpenNewer : s.cantOpenOld}</span>
        </div>
        <button className="dc-x" onClick={del} aria-label={s.deleteDraft}>
          {s.del}
        </button>
      </div>
    );
  }
  const saved = it.status === 'saved';
  return (
    <div className="dc" data-draft={it.id}>
      <button className="dc-open" onClick={() => onOpen(it.id)} aria-label={`${s.openDraft}: ${name}`}>
        <span className="dc-t">
          {it.snap ? <img src={it.snap} alt="" /> : null}
          {saved && (
            <span className="ck">
              <Check />
            </span>
          )}
        </span>
        <span className="dc-b">
          <span className="n">{name}</span>
          <span className="m">{ago(it.updated, s)}</span>
          {saved ? (
            <span className="m ok">{s.savedTick}</span>
          ) : (
            <>
              <span className="m">{s.draftPhotos(it.have, it.total)}</span>
              <span className="pbar" aria-hidden>
                <i style={{ width: `${it.total ? Math.round((Math.min(it.have, it.total) / it.total) * 100) : 0}%` }} />
              </span>
            </>
          )}
        </span>
      </button>
      <button className="dc-m" ref={btn} onClick={toggle} aria-label={s.moreOptions} aria-haspopup="menu" aria-expanded={!!menu}>
        <Dots />
      </button>
      {menu &&
        createPortal(
          <div className="dc-menu fixed" role="menu" ref={pop} style={{ top: menu.top, right: menu.right }}>
            <button role="menuitem" onClick={del}>
              {s.deleteDraft}
            </button>
          </div>,
          document.body,
        )}
    </div>
  );
}

/** Home's "Continue editing" row: one card per draft, newest first. Nothing at all when there are no drafts. */
export function DraftRow({ s, lang, onOpen, onAll }: { s: Strings; lang: Lang; onOpen: (id: string) => void; onAll: () => void }) {
  const { items } = useDrafts();
  if (!items.length) return null;
  const full = items.length >= db.MAX_DRAFTS;
  return (
    <section className={'dr' + (items.length === 1 ? ' one' : '')} aria-label={s.continueEditing}>
      <div className="dr-h">
        <h2>
          {s.continueEditing}
          <span className={'cnt' + (full ? ' full' : '')}>{full ? `${items.length} / ${db.MAX_DRAFTS}` : items.length}</span>
        </h2>
        {items.length > 1 && <button onClick={onAll}>{s.seeAll}</button>}
      </div>
      <div className="dr-s">
        {items.map((it) => (
          <DraftCard key={it.id} it={it} s={s} lang={lang} onOpen={onOpen} />
        ))}
      </div>
    </section>
  );
}
