import { useEffect, useRef, useState } from 'react';
import type { Lang, Strings } from '../i18n';
import { ago, softDelete, templateName, useDrafts, type DraftItem } from '../drafts/store';
import { haptic } from './motion';
import { undoToast } from './undoToast';

/** Deletes one draft with an Undo toast. */
export function deleteWithUndo(ids: string[], s: Strings) {
  const undo = softDelete(ids);
  undoToast(ids.length === 1 ? s.toastDeleted : s.toastDeletedN(ids.length), s.undo, undo);
}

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
const Dots = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden>
    <circle cx="12" cy="5.5" r="1.7" />
    <circle cx="12" cy="12" r="1.7" />
    <circle cx="12" cy="18.5" r="1.7" />
  </svg>
);

type CardProps = { it: DraftItem; s: Strings; lang: Lang; onOpen: (id: string) => void };

function DraftCard({ it, s, lang, onOpen }: CardProps) {
  const [menu, setMenu] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu) return;
    const close = (e: Event) => !box.current?.contains(e.target as Node) && setMenu(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false);
    document.addEventListener('pointerdown', close, true);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', close, true);
      document.removeEventListener('keydown', esc);
    };
  }, [menu]);
  const name = templateName(it.tplId, lang === 'hi');
  const del = () => {
    setMenu(false);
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
    <div className="dc" data-draft={it.id} ref={box}>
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
      <button className="dc-m" onClick={() => setMenu((m) => !m)} aria-label={s.moreOptions} aria-haspopup="menu" aria-expanded={menu}>
        <Dots />
      </button>
      {menu && (
        <div className="dc-menu" role="menu">
          <button role="menuitem" onClick={del}>
            {s.deleteDraft}
          </button>
        </div>
      )}
    </div>
  );
}

/** Home's "Continue editing" row: one card per draft, newest first. Nothing at all when there are no drafts. */
export function DraftRow({ s, lang, onOpen, onAll }: { s: Strings; lang: Lang; onOpen: (id: string) => void; onAll: () => void }) {
  const { items } = useDrafts();
  if (!items.length) return null;
  const full = items.length >= 10;
  return (
    <section className={'dr' + (items.length === 1 ? ' one' : '')} aria-label={s.continueEditing}>
      <div className="dr-h">
        <h2>
          {s.continueEditing}
          <span className={'cnt' + (full ? ' full' : '')}>{full ? `${items.length} / 10` : items.length}</span>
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
