import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Lang, Strings } from '../i18n';
import { commitDeletes, ago, sizeText, softDelete, templateName, useDrafts, type DraftItem } from '../drafts/store';
import * as db from '../drafts/db';
import { saver } from '../drafts/queue';
import { useBack } from '../platform/back';
import { isNative } from '../platform';
import { deleteWithUndo } from './DraftRow';
import { LangSwitch } from './Home';
import { undoToast } from './undoToast';
import { haptic } from './motion';

export type SettingsView = 'main' | 'drafts';

type Props = {
  s: Strings;
  lang: Lang;
  setLang: (l: Lang) => void;
  view: SettingsView;
  /** Opened from "Free up space": select mode, the biggest drafts first, and a "your phone is full" note. */
  free: boolean;
  /** The draft being edited right now, if any: listed, but it cannot be deleted from here. */
  currentId: string | null;
  onNav: (v: SettingsView) => void;
  onClose: () => void;
  onOpenDraft: (id: string) => void;
};

const Back = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="m15 6-6 6 6 6" />
  </svg>
);
const Chev = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="m9 6 6 6-6 6" />
  </svg>
);
const IcoDrafts = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <rect x="4" y="3.5" width="13" height="17" rx="2" />
    <path d="M8 8h5M8 12h5M20 7v12a1.5 1.5 0 0 1-1.5 1.5" />
  </svg>
);
const IcoLang = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.500 5.600 12 3z" />
  </svg>
);
const IcoLock = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <rect x="5" y="10.5" width="14" height="10" rx="2" />
    <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
  </svg>
);

/** The Settings page (an overlay over Home or the editor). Browser/phone back goes one level: Drafts → Settings → where you were. */
export function Settings({ s, lang, setLang, view, free, currentId, onNav, onClose, onOpenDraft }: Props) {
  // Back (the phone's button) closes the newest layer: the editor's own sheets under this page do not get it first.
  useBack(true, onClose);
  // Drafts in the middle of an undo window are really removed when the person leaves Settings.
  useEffect(() => () => void commitDeletes(), []);
  const { items, usage } = useDrafts();
  const title = view === 'drafts' ? s.rowDrafts : s.settingsTitle;
  return (
    <div className="settings" role="dialog" aria-modal="true" aria-label={title}>
      <header className="st-top">
        <button className="ib" onClick={onClose} aria-label={s.back}>
          <Back />
        </button>
        <h1>{title}</h1>
        <span className="st-sp" />
      </header>
      {view === 'main' ? (
        <div className="st-body">
          <div className="setlist">
            <button className="setrow" onClick={() => onNav('drafts')}>
              <span className="si">
                <IcoDrafts />
              </span>
              <span className="tx">
                <b>{s.rowDrafts}</b>
                <span className="s">{s.rowDraftsSub(usage.count, sizeText(usage.bytes))}</span>
              </span>
              <span className="cv">
                <Chev />
              </span>
            </button>
            <div className="setrow">
              <span className="si">
                <IcoLang />
              </span>
              <span className="tx">
                <b>{s.rowLang}</b>
              </span>
              <LangSwitch lang={lang} setLang={setLang} />
            </div>
          </div>
          <div className="about">
            <span className="si">
              <IcoLock />
            </span>
            <div>
              <b>{s.rowAbout}</b>
              <p>{isNative ? s.aboutBody : s.aboutBodyWeb}</p>
            </div>
          </div>
        </div>
      ) : (
        <DraftsManager s={s} lang={lang} items={items} usage={usage} free={free} currentId={currentId} onOpenDraft={onOpenDraft} />
      )}
    </div>
  );
}

type Sort = 'date' | 'size';

function DraftsManager({ s, lang, items, usage, free, currentId, onOpenDraft }: { s: Strings; lang: Lang; items: DraftItem[]; usage: { count: number; bytes: number }; free: boolean; currentId: string | null; onOpenDraft: (id: string) => void }) {
  const [sort, setSort] = useState<Sort>(free ? 'size' : 'date');
  const [selecting, setSelecting] = useState(free);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [confirmAll, setConfirmAll] = useState(false);
  const [menu, setMenu] = useState<string | null>(null);
  const sorted = useMemo(() => [...items].sort((a, b) => (sort === 'size' ? b.bytes - a.bytes : b.updated - a.updated)), [items, sort]);
  // A draft that is gone (deleted, undone elsewhere) drops out of the selection.
  useEffect(() => setPicked((p) => (p.size ? new Set([...p].filter((id) => items.some((i) => i.id === id))) : p)), [items]);
  const deletable = sorted.filter((i) => i.id !== currentId);
  const pct = Math.min(100, Math.round((usage.bytes / db.MAX_BYTES) * 100));
  const toggle = (id: string) =>
    setPicked((p) => {
      const n = new Set(p);
      if (!n.delete(id)) n.add(id);
      return n;
    });
  const doDelete = (ids: string[]) => {
    haptic();
    deleteWithUndo(ids, s);
    setPicked(new Set());
    saver.retry();
  };
  const [est, setEst] = useState<{ usage: number; quota: number } | null>(null);
  useEffect(() => void db.estimate().then(setEst), [items]);
  return (
    <div className="st-body dm">
      <p className="priv">
        <b>{isNative ? s.privApp : s.privWeb}</b>
        <span>{isNative ? s.privAppSub : s.privWebSub}</span>
      </p>
      {free && <p className="free-ban">{s.freeBanner}</p>}
      <div className="stt">
        <div className="st-l">
          {s.storageUsed}
          <span>{sizeText(usage.bytes)}{isNative && ` / 400 MB`}</span>
        </div>
        <div className="st-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={s.storageUsed}>
          <i className={pct >= 90 ? 'hot' : ''} style={{ width: pct + '%' }} />
        </div>
        <div className="st-n">{isNative ? s.limitLine : s.limitWeb}{!isNative && est ? ` ${sizeText(est.usage)}` : ''}</div>
      </div>
      {items.length > 0 && (
        <div className="dm-bar">
          <div className="seg3" role="group" aria-label={s.sortDate + ' / ' + s.sortSize}>
            {(['date', 'size'] as Sort[]).map((k) => (
              <button key={k} aria-pressed={sort === k} className={sort === k ? 'on' : ''} onClick={() => setSort(k)}>
                {k === 'date' ? s.sortDate : s.sortSize}
              </button>
            ))}
          </div>
          <span className="dm-sp" />
          {selecting && (
            <button className="dlink" onClick={() => setPicked(picked.size === deletable.length ? new Set() : new Set(deletable.map((i) => i.id)))}>
              {picked.size === deletable.length && picked.size > 0 ? s.selClear : s.selAll}
            </button>
          )}
          <button
            className="dlink"
            onClick={() => {
              setSelecting((v) => !v);
              setPicked(new Set());
            }}
          >
            {selecting ? s.selDone : s.select}
          </button>
        </div>
      )}
      {items.length === 0 ? (
        <div className="dm-empty">
          <b>{s.noDrafts}</b>
          <span>{s.noDraftsSub}</span>
        </div>
      ) : (
        <ul className="dm-list">
          {sorted.map((it) => {
            const mine = it.id === currentId;
            const name = templateName(it.tplId, lang === 'hi');
            const on = picked.has(it.id);
            const body = (
              <>
                <span className="thumb">{it.snap ? <img src={it.snap} alt="" /> : it.openable ? null : <i className="dwarn">!</i>}</span>
                <span className="tx">
                  <b>{it.openable ? name : s.cantOpen}</b>
                  <span>
                    {ago(it.updated, s)} · {sizeText(it.bytes)}
                  </span>
                </span>
                <span className={'dchip' + (it.status === 'saved' ? ' ok' : '')}>{it.status === 'saved' ? s.savedTick : s.unfinished}</span>
              </>
            );
            return (
              <li key={it.id} className={'dm-row' + (on ? ' on' : '')}>
                {selecting ? (
                  mine ? (
                    <div className="dm-main dim">{body}</div>
                  ) : (
                    <button className="dm-main" role="checkbox" aria-checked={on} onClick={() => toggle(it.id)}>
                      <span className={'box' + (on ? ' on' : '')} aria-hidden>
                        {on && '✓'}
                      </span>
                      {body}
                    </button>
                  )
                ) : (
                  <>
                    <button className="dm-main" disabled={!it.openable || mine} onClick={() => onOpenDraft(it.id)} aria-label={`${s.openDraft}: ${name}`}>
                      {body}
                    </button>
                    {!mine && (
                      <button className="dm-more" aria-label={s.rowMenu(name)} aria-haspopup="menu" aria-expanded={menu === it.id} onClick={() => setMenu(menu === it.id ? null : it.id)}>
                        <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden>
                          <circle cx="12" cy="5.5" r="1.7" />
                          <circle cx="12" cy="12" r="1.7" />
                          <circle cx="12" cy="18.5" r="1.7" />
                        </svg>
                      </button>
                    )}
                    {menu === it.id && (
                      <Menu onClose={() => setMenu(null)}>
                        <button
                          role="menuitem"
                          onClick={() => {
                            setMenu(null);
                            doDelete([it.id]);
                          }}
                        >
                          {s.deleteDraft}
                        </button>
                      </Menu>
                    )}
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {selecting && items.length > 0 && (
        <div className="dm-act">
          <button className="primary wide danger" disabled={!picked.size} onClick={() => doDelete([...picked])}>
            {picked.size ? s.delSel(picked.size) : s.delSelNone}
          </button>
        </div>
      )}
      {items.length > 0 && !selecting && (
        <button className="del-all" onClick={() => setConfirmAll(true)}>
          {s.deleteAll}
        </button>
      )}
      {confirmAll && (
        <Confirm
          title={s.deleteAll}
          body={isNative ? s.delAllBody : s.delAllBodyWeb}
          yes={s.deleteAllBtn}
          no={s.cancel}
          onNo={() => setConfirmAll(false)}
          onYes={() => {
            setConfirmAll(false);
            const ids = deletable.map((i) => i.id);
            const undo = softDelete(ids);
            undoToast(s.toastAllDeleted, s.undo, undo);
            saver.retry();
          }}
        />
      )}
    </div>
  );
}

function Menu({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: Event) => !ref.current?.contains(e.target as Node) && onClose();
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('pointerdown', close, true);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', close, true);
      document.removeEventListener('keydown', esc);
    };
  }, [onClose]);
  return (
    <div className="dc-menu dm-menu" role="menu" ref={ref}>
      {children}
    </div>
  );
}

/** A small yes/no dialog in the app's own style: Esc and back mean "no", focus stays inside. */
export function Confirm({ title, body, yes, no, onYes, onNo, danger = true }: { title: string; body: string; yes: string; no: string; onYes: () => void; onNo: () => void; danger?: boolean }) {
  useBack(true, onNo);
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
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
    return () => document.removeEventListener('keydown', onKey);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="note-wrap" onClick={(e) => e.target === e.currentTarget && onNo()}>
      <div ref={box} className="note" role="dialog" aria-modal="true" aria-labelledby={id + 't'} aria-describedby={id + 'b'}>
        <h3 id={id + 't'}>{title}</h3>
        <p id={id + 'b'}>{body}</p>
        <button className="primary wide" onClick={onNo} autoFocus>
          {no}
        </button>
        <button className={'secondary wide' + (danger ? ' danger' : '')} onClick={onYes}>
          {yes}
        </button>
      </div>
    </div>
  );
}
