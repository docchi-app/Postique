import { useEffect, useMemo, useRef, useState } from 'react';
import type { Lang, Strings } from '../i18n';
import { ago, deleteWithUndo, sizeText, templateName, useDrafts, type DraftItem } from '../drafts/store';
import * as db from '../drafts/db';
import { useBack } from '../platform/back';
import { isNative } from '../platform';
import { BrokenMark, brokenTitle, Dots } from './DraftRow';
import { ActionSheet } from './ActionSheet';
import { Confirm } from './Confirm';
import { useScrollLock } from './useScrollLock';
import { LangSwitch } from './Home';
import { haptic } from './motion';
import { PRIVACY_URL } from '../usage/config';
import { useNotifySettings } from '../notify/api';
import { NotifyPage, notifySub } from './SettingsNotify';
import { MUSIC_REEL_STRINGS } from '../music/strings-reel';
import { creatorR1, hindi, musicTab } from './shellFlags';
import { SC } from '../creator/strings-c';
import { KitPage, KitRow } from '../creator/KitPage';
import { STRINGS_A } from '../creator/strings-a';
import { CreatorPreviewSheet, useSevenTaps } from '../creator/CreatorPreview';

export type SettingsView = 'main' | 'drafts' | 'alerts' | 'kit';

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
const IcoBell = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8" />
    <path d="M10 21a2 2 0 0 0 4 0" />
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
  useBack(true, onClose, true);
  useScrollLock();
  const { items, usage } = useDrafts();
  const notify = useNotifySettings();
  const [lic, setLic] = useState(false);
  // Test builds: 7 quick taps on "About" open the hidden Creator preview switch (nothing visible otherwise).
  const [preview, setPreview] = useState(false);
  const aboutTap = useSevenTaps(() => setPreview(true));
  // A 1 px divider under the opaque header once the page has scrolled under it.
  const topRef = useRef<HTMLElement>(null);
  const title = view === 'drafts' ? s.rowDrafts : view === 'alerts' ? s.rowAlerts : view === 'kit' ? STRINGS_A[lang].kitTitle : s.settingsTitle;
  return (
    <div className="settings" role="dialog" aria-modal="true" aria-label={title} onScroll={(e) => topRef.current?.classList.toggle('scrolled', e.currentTarget.scrollTop > 2)}>
      <header className="st-top" ref={topRef}>
        <button className="ib" onClick={onClose} aria-label={s.back}>
          <Back />
        </button>
        <h1>{title}</h1>
        <span className="st-sp" />
      </header>
      {view === 'main' ? (
        <div className="st-body">
          <div className="setlist">
            {creatorR1() && <KitRow lang={lang} onOpen={() => onNav('kit')} />}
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
            {notify.available && (
              <button className="setrow" onClick={() => onNav('alerts')}>
                <span className="si">
                  <IcoBell />
                </span>
                <span className="tx">
                  <b>{s.rowAlerts}</b>
                  <span className="s">{notifySub(s, notify.prefs, notify.blocked)}</span>
                </span>
                <span className="cv">
                  <Chev />
                </span>
              </button>
            )}
            {hindi() && (
              <div className="setrow">
                <span className="si">
                  <IcoLang />
                </span>
                <span className="tx">
                  <b>{s.rowLang}</b>
                </span>
                <LangSwitch lang={lang} setLang={setLang} />
              </div>
            )}
          </div>
          <div className="about">
            <span className="si">
              <IcoLock />
            </span>
            <div>
              <b onClick={aboutTap}>{s.rowAbout}</b>
              <p>{isNative ? s.aboutBody : s.aboutBodyWeb}</p>
              {musicTab() && <p>{MUSIC_REEL_STRINGS[lang].aboutMusic}</p>}
              <p>
                <a href={PRIVACY_URL} target="_blank" rel="noopener noreferrer">
                  {s.privacyLink}
                </a>
              </p>
              <p>
                <button className="link" onClick={() => setLic(true)}>
                  {MUSIC_REEL_STRINGS[lang].licences}
                </button>
              </p>
            </div>
          </div>
        </div>
      ) : view === 'alerts' ? (
        <NotifyPage s={s} />
      ) : view === 'kit' ? (
        <KitPage lang={lang} onClose={onClose} />
      ) : (
        <DraftsManager s={s} lang={lang} items={items} usage={usage} free={free} currentId={currentId} onOpenDraft={onOpenDraft} />
      )}
      {lic && <LicencesSheet lang={lang} onClose={() => setLic(false)} />}
      {preview && <CreatorPreviewSheet lang={lang} onClose={() => setPreview(false)} />}
    </div>
  );
}

/** Open-source licences (music R1, W3b §4.8): the LGPL notice for the AAC encoder, which Postique loads as a separate file. */
function LicencesSheet({ lang, onClose }: { lang: Lang; onClose: () => void }) {
  const m = MUSIC_REEL_STRINGS[lang];
  const [closing, setClosing] = useState(false);
  useBack(true, () => setClosing(true));
  useScrollLock();
  const a = (href: string, text: string) => (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {text}
    </a>
  );
  return (
    <div className={'sheet-wrap' + (closing ? ' out' : '')} onClick={(e) => e.target === e.currentTarget && setClosing(true)}>
      <div className="sheet" role="dialog" aria-label={m.licencesTitle} onAnimationEnd={(e) => closing && e.target === e.currentTarget && onClose()}>
        <div className="grabber" />
        <div className="sheet-head">
          <h2>{m.licencesTitle}</h2>
          <button className="ghost" onClick={() => setClosing(true)} aria-label="✕">
            ✕
          </button>
        </div>
        <div className="sheet-body lic">
          <p>
            <b>Mediabunny</b>
            <br />
            {m.licMediabunny} {a('https://github.com/Vanilagy/mediabunny', m.licSource)}
          </p>
          <p>
            <b>@mediabunny/aac-encoder</b>
            <br />
            {m.licAac}
            <br />
            {a('https://github.com/Vanilagy/mediabunny/tree/main/packages/aac-encoder', m.licSource + ' (package)')} · {a('https://ffmpeg.org/download.html', m.licSource + ' (FFmpeg)')} · {a('https://www.gnu.org/licenses/old-licenses/lgpl-2.1.html', m.licText)}
          </p>
          {isNative && (
            <p>
              <b>AndroidX Media3</b>
              <br />
              {musicTab() ? m.licMedia3 : m.licMedia3Plain} {a('https://github.com/androidx/media', m.licSource)} · {a('https://www.apache.org/licenses/LICENSE-2.0', 'Apache-2.0')}
            </p>
          )}
          {creatorR1() && (
            <p>
              <b>Tiro Devanagari Hindi · Mukta · Kalam</b>
              <br />
              {SC[lang === 'hi' ? 'hi' : 'en'].licFonts} {a(import.meta.env.BASE_URL + 'fonts/creator/OFL.txt', m.licText)}
            </p>
          )}
          <p>{m.licCredits}</p>
        </div>
      </div>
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
  // Back leaves Select first, and only then the page. A list that opened already selecting, to free room, has nothing of
  // the person's to leave until something is ticked.
  useBack(selecting && items.length > 0 && (!free || picked.size > 0), () => (setSelecting(false), setPicked(new Set())));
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
  };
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
          <span>{sizeText(usage.bytes)}{isNative && ` / ${sizeText(db.MAX_BYTES)}`}</span>
        </div>
        <div className="st-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={s.storageUsed}>
          <i className={pct >= 90 ? 'hot' : ''} style={{ width: pct + '%' }} />
        </div>
        <div className="st-n">{isNative ? s.limitLine : s.limitWeb}</div>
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
            const name = templateName(it.tplId, lang === 'hi', it.plain);
            const on = picked.has(it.id);
            const body = (
              <>
                <span className="thumb">{!it.openable ? <BrokenMark /> : it.snap ? <img src={it.snap} alt="" /> : null}</span>
                <span className="tx">
                  <b>{it.openable ? name : brokenTitle(s, it)}</b>
                  <span>
                    {ago(it.updated, s)} · {sizeText(it.bytes)}
                  </span>
                </span>
                {it.openable && it.status === 'saved' && <span className="dchip ok">{s.savedTick}</span>}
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
                    <button className="dm-main" disabled={!it.openable || mine || !!currentId} onClick={() => onOpenDraft(it.id)} aria-label={`${s.openDraft}: ${name}`}>
                      {body}
                    </button>
                    {!mine && (
                      <button className="dm-more" aria-label={s.rowMenu(name)} aria-haspopup="menu" aria-expanded={menu === it.id} onClick={() => setMenu(menu === it.id ? null : it.id)}>
                        <Dots />
                      </button>
                    )}
                    {menu === it.id && (
                      <ActionSheet title={it.openable ? name : brokenTitle(s, it)} cancel={s.cancel} menuClass="dm-menu" onClose={() => setMenu(null)}>
                        <button
                          role="menuitem"
                          onClick={() => {
                            setMenu(null);
                            doDelete([it.id]);
                          }}
                        >
                          {s.deleteDraft}
                        </button>
                      </ActionSheet>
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
            deleteWithUndo(ids, s, s.toastAllDeleted);
          }}
        />
      )}
    </div>
  );
}
