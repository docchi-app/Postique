import { useCallback, useEffect, useState } from 'react';
import type { Lang, Strings } from '../i18n';
import * as db from '../drafts/db';
import { rowNote } from '../drafts/rowNote';
import { ago, deleteWithUndo, templateName, useDrafts, type DraftItem } from '../drafts/store';
import { haptic } from './motion';
import { ActionSheet } from './ActionSheet';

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

/** The one look of a draft this app version cannot open (Home, Settings, the full-storage picker): a ! icon, "Needs app update" (or "Can't open"), and only Delete. */
export const brokenTitle = (s: Strings, it: DraftItem) => (it.why === 'newer' ? s.needsUpdate : s.cantOpen);
export const BrokenMark = () => (
  <i className="dwarn" aria-hidden>
    !
  </i>
);

type CardProps = { it: DraftItem; s: Strings; lang: Lang; onOpen: (id: string) => void };

function DraftCard({ it, s, lang, onOpen }: CardProps) {
  // The ⋯ menu is a bottom action sheet drawn in <body> (like Instagram / Google Photos), so the row's sideways scroller cannot clip it.
  const [menu, setMenu] = useState(false);
  const close = useCallback(() => setMenu(false), []);
  const name = templateName(it.tplId, lang === 'hi', it.plain);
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
          <span className="n">{brokenTitle(s, it)}</span>
          <span className="m">{it.why === 'newer' ? ago(it.updated, s) : s.cantOpenOld}</span>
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
          {saved ? <span className="m ok">{s.savedTick}</span> : <span className="m">{s.draftPhotos(it.have, it.total)}</span>}
        </span>
      </button>
      <button className="dc-m" onClick={() => setMenu(true)} aria-label={s.moreOptions} aria-haspopup="menu" aria-expanded={menu}>
        <Dots />
      </button>
      {!saved && (
        <span className="pbar" aria-hidden>
          <i style={{ width: `${it.total ? Math.round((Math.min(it.have, it.total) / it.total) * 100) : 0}%` }} />
        </span>
      )}
      {menu && (
        <ActionSheet title={name} cancel={s.cancel} menuClass="dc-menu" onClose={close}>
          <button role="menuitem" onClick={del}>
            {s.deleteDraft}
          </button>
        </ActionSheet>
      )}
    </div>
  );
}

/** How long the row's empty space is kept for a list that does not come (a database that hangs). */
const ROW_WAIT = 2000;

/** The row's exact space while the list is read: the same boxes with nothing in them, unseen, so the style sheet sets the height. */
const RowSpace = ({ bar }: { bar: boolean }) => (
  <div className="dr dr-wait" aria-hidden>
    <div className="dr-h" />
    <div className="dr-s">
      <div className="dc">
        <span className="dc-open">
          <span className="dc-t" />
          <span className="dc-b">
            <span className="n">&nbsp;</span>
            <span className="m">&nbsp;</span>
            <span className="m">&nbsp;</span>
          </span>
        </span>
        {/* Holds no text, but it is what puts the progress bar on a line of its own. */}
        <span className="dc-m" />
        {bar && <span className="pbar" />}
      </div>
    </div>
  </div>
);

/** Home's "Continue editing" row: one card per draft, newest first. Nothing at all when there are no drafts. */
export function DraftRow({ s, lang, onOpen, onAll }: { s: Strings; lang: Lang; onOpen: (id: string) => void; onAll: () => void }) {
  const { items, read } = useDrafts();
  // Were there drafts last time? Then their space is there from the first draw, and nothing below moves when they arrive.
  const [note] = useState(rowNote);
  const [late, setLate] = useState(false);
  const waiting = !read && !late && (note === '1' || note === '2');
  useEffect(() => {
    if (!waiting) return;
    const t = window.setTimeout(() => setLate(true), ROW_WAIT);
    return () => clearTimeout(t);
  }, [waiting]);
  if (!items.length) return waiting ? <RowSpace bar={note === '1'} /> : null;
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
