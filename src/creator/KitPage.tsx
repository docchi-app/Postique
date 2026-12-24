/*
 * Settings › Your shop (AC-A7): edit name, kind, colour, WhatsApp number, photos, price lists; delete the kit. Changes are written to the kit
 * store on blur / tap (not per keystroke), so the feed behind this page redraws once per change, not once per letter.
 */
import { useEffect, useState } from 'react';
import { useScrollLock } from '../ui/useScrollLock';
import { dStrings } from './strings-d';
import type { Lang } from '../i18n';
import { useBack } from '../platform/back';
import { Confirm } from '../ui/Confirm';
import { haptic } from '../ui/motion';
import { toast } from '../platform/toast';
import { ColourSheet, colourIndex } from './ColourSheet';
import { MAX_PRICE_ITEMS, MAX_PRICE_LISTS, type Kit, type PriceItem, type PriceList } from './contract';
import { useKit } from './live';
import { addKitPhotos, colourFromPhotos, editKit, kitInitial, removeKitPhoto, setKitNumber } from './kitActions';
import { KINDS, guessLang } from './kindGuess';
import { kitStore } from './kitStore';
import { clearToday } from './CreatorFeed';
import { setChoice, setLater } from './setupState';
import { STRINGS_A } from './strings-a';
import { dotted } from './Dot';
import './creator.css';

const fmtNumber = (d: string) => (d.length === 10 ? `${d.slice(0, 5)} ${d.slice(5)}` : d);
/** A number that is still short: kept on the phone so it is not lost, and dropped once the kit's own number changes. */
const NUM_DRAFT = 'postique.creator.numDraft';
const numDraft = (saved: string): string | null => {
  try {
    const v = JSON.parse(localStorage.getItem(NUM_DRAFT) ?? 'null') as { typed: string; saved: string } | null;
    return v && v.saved === saved ? v.typed : null;
  } catch {
    return null;
  }
};
const keepNumDraft = (typed: string | null, saved = '') => {
  try {
    if (typed === null) localStorage.removeItem(NUM_DRAFT);
    else localStorage.setItem(NUM_DRAFT, JSON.stringify({ typed, saved }));
  } catch {
    // Only the reminder is lost.
  }
};
const newId = () => 'pl' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

const Chev = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="m9 6 6 6-6 6" />
  </svg>
);
const Back = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="m15 6-6 6 6 6" />
  </svg>
);

/** Settings main row: "Your shop · name", or "Set up your shop". */
export function KitRow({ lang, onOpen }: { lang: Lang; onOpen: () => void }) {
  const t = STRINGS_A[lang];
  const kit = useKit();
  return (
    <button className="setrow" onClick={onOpen}>
      <span className="si cr-si" style={kit ? { background: kit.colour.seed, color: '#fff' } : undefined}>
        {kit ? kitInitial(kit) : '＋'}
      </span>
      <span className="tx">
        <b>{kit ? t.kitRow : t.kitSetup}</b>
        <span className="s">{kit ? t.kitRowSub(kit.name) : t.kitSetupSub}</span>
      </span>
      <span className="cv">
        <Chev />
      </span>
    </button>
  );
}

export function KitPage({ lang, onClose }: { lang: Lang; onClose: () => void }) {
  const t = STRINGS_A[lang];
  const kit = useKit();
  const [lists, setLists] = useState(false);
  useBack(lists, () => setLists(false));
  if (!kit)
    return (
      <div className="st-body">
        <div className="cr-empty">
          <b>{t.kitSetup}</b>
          <span>{t.kitSetupSub}</span>
          <button
            className="primary wide"
            onClick={() => {
              setChoice('creator');
              onClose();
            }}
          >
            {t.kitSetup}
          </button>
        </div>
      </div>
    );
  if (lists) return <PriceLists lang={lang} kit={kit} onDone={() => setLists(false)} />;
  return <KitFields lang={lang} kit={kit} onLists={() => setLists(true)} onClose={onClose} />;
}

function KitFields({ lang, kit, onLists, onClose }: { lang: Lang; kit: Kit; onLists: () => void; onClose: () => void }) {
  const t = STRINGS_A[lang];
  const [name, setName] = useState(kit.name);
  const [num, setNum] = useState(() => numDraft(kit.wa?.number ?? '') ?? kit.wa?.number ?? '');
  const [colour, setColour] = useState(false);
  const [del, setDel] = useState(false);
  const [thumbs, setThumbs] = useState<{ id: string; url: string }[]>([]);
  const ids = kit.photoIds.join(',');
  useEffect(() => {
    let live = true;
    const urls: string[] = [];
    void Promise.all(kit.photoIds.map(async (id) => ({ id, blob: await kitStore.photo(id) }))).then((r) => {
      if (!live) return;
      setThumbs(
        r
          .filter((x) => x.blob)
          .map((x) => {
            const url = URL.createObjectURL(x.blob!);
            urls.push(url);
            return { id: x.id, url };
          }),
      );
    });
    return () => {
      live = false;
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [ids]); // eslint-disable-line react-hooks/exhaustive-deps
  const bad = num.length > 0 && num.replace(/\D/g, '').length !== 10;
  const saveName = () => {
    const n = name.trim();
    if (!n) return setName(kit.name);
    if (n !== kit.name) void editKit(kit, { name: n });
  };
  return (
    <div className="st-body cr-kit">
      <div className="setlist cr-fields">
        <label className="cr-f">
          <span>{t.fName}</span>
          <input value={name} maxLength={60} autoComplete="off" onChange={(e) => setName(e.target.value)} onBlur={saveName} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
          {guessLang(name) === 'hi' && kit.lang !== 'hi' && <small>{t.hindiNote}</small>}
        </label>
        <div className="cr-f">
          <span>{t.fKind}</span>
          <div className="cr-kinds cr-kinds-s" role="group" aria-label={t.fKind}>
            {KINDS.map((k) => (
              <button key={k} className={'cr-kind' + (k === kit.kind ? ' on' : '')} aria-pressed={k === kit.kind} onClick={() => k !== kit.kind && void editKit(kit, { kind: k })}>
                {t.kinds[k]}
              </button>
            ))}
          </div>
        </div>
        <button className="cr-f cr-fbtn" onClick={() => setColour(true)}>
          <span>{t.fColour}</span>
          <span className="cr-dots" aria-hidden>
            {[kit.colour.seed, kit.colour.deep, kit.colour.mid, kit.colour.tint].map((c, i) => (
              <i key={i} style={{ background: c }} />
            ))}
          </span>
          <small>{kit.colourAuto ? (colourFromPhotos(kit) ? t.fColourAuto : t.colourKind) : t.colourNames[colourIndex(kit.colour)]}</small>
          <Chev />
        </button>
        <label className="cr-f">
          <span>{t.fNumber}</span>
          <input
            value={fmtNumber(num)}
            inputMode="numeric"
            type="tel"
            autoComplete="off"
            placeholder="98765 43210"
            aria-invalid={bad}
            onChange={(e) => {
              const v = e.target.value.replace(/\D/g, '').slice(0, 10);
              setNum(v);
              keepNumDraft(v.length > 0 && v.length < 10 ? v : null, kit.wa?.number ?? '');
            }}
            onBlur={() => !bad && void setKitNumber(kit, num)}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          />
          <small className={bad ? 'bad' : ''}>{bad ? `${dStrings(lang).askBad}. ${t.fNumberUnsaved}` : t.fNumberHint}</small>
        </label>
      </div>
      <div className="setlist cr-fields">
        <div className="cr-f">
          <span>{t.fPhotos}</span>
          <div className="cr-ph">
            {thumbs.map((p) => (
              <span key={p.id} className="cr-phi">
                <img src={p.url} alt="" />
                <button
                  aria-label="✕"
                  onClick={() => {
                    haptic();
                    void removeKitPhoto(kit, p.id);
                  }}
                >
                  ✕
                </button>
              </span>
            ))}
            {kit.photoIds.length < 3 && <AddPhotos lang={lang} kit={kit} />}
            {kit.photoIds.length === 0 && <small className="cr-nophotos">{t.noPhotosYet}</small>}
          </div>
        </div>
        <button className="setrow cr-lists" onClick={onLists}>
          <span className="tx">
            <b>{t.fPrices}</b>
            <span className="s">{kit.priceLists.length ? dotted(kit.priceLists.map((l) => l.title).join(' · ')) : t.fPricesNone}</span>
          </span>
          <span className="cv">
            <Chev />
          </span>
        </button>
      </div>
      <button className="del-all" onClick={() => setDel(true)}>
        {t.deleteKit}
      </button>
      {colour && <ColourSheet kit={kit} lang={lang} onClose={() => setColour(false)} />}
      {del && (
        <Confirm
          title={t.deleteKit}
          body={t.deleteBody}
          yes={t.deleteYes}
          no={t.cancel}
          onNo={() => setDel(false)}
          onYes={() => {
            setDel(false);
            setChoice('personal');
            setLater(false);
            clearToday();
            keepNumDraft(null);
            void kitStore.del().then(onClose);
          }}
        />
      )}
    </div>
  );
}

function AddPhotos({ lang, kit }: { lang: Lang; kit: Kit }) {
  const t = STRINGS_A[lang];
  return (
    <label className="cr-addph" aria-label={t.addPhotos}>
      <input
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          const f = Array.from(e.target.files ?? []).slice(0, 3 - kit.photoIds.length);
          e.target.value = '';
          if (f.length) void addKitPhotos(kit, f).then((r) => r.added < f.length && toast(t.photoFail));
        }}
      />
      ＋
    </label>
  );
}

/** The price lists: up to 3 named lists of up to 36 items; commits on blur / tap. */
function PriceLists({ lang, kit, onDone, inSheet }: { lang: Lang; kit: Kit; onDone: () => void; inSheet?: boolean }) {
  const t = STRINGS_A[lang];
  // In the sheet a shop with no list starts with one blank list, so the first row is ready to type in.
  const [lists, setLists] = useState<PriceList[]>(() => (inSheet && !kit.priceLists.length ? [{ id: newId(), title: '', items: [{ name: '', price: '' }] }] : kit.priceLists));
  const commit = (next: PriceList[]) => {
    setLists(next);
    void kitStore.put({ ...(kitStore.peek() ?? kit), priceLists: next.map((l) => ({ ...l, items: l.items.filter((i) => i.name.trim() || i.price.trim()) })) });
  };
  const edit = (id: string, f: (l: PriceList) => PriceList) => setLists((ls) => ls.map((l) => (l.id === id ? f(l) : l)));
  const setItem = (id: string, i: number, patch: Partial<PriceItem>) => edit(id, (x) => ({ ...x, items: x.items.map((y, j) => (j === i ? { ...y, ...patch } : y)) }));
  const flush = () => commit(lists);
  return (
    <div className={inSheet ? 'cr-kit cr-pl-sheet' : 'st-body cr-kit'}>
      {!inSheet && (
        <button className="cr-back" onClick={() => (flush(), onDone())}>
          <Back />
          {t.fPrices}
        </button>
      )}
      {lists.map((l) => (
        <div key={l.id} className="setlist cr-fields">
          <div className="cr-f">
            <input className="cr-ltitle" value={l.title} maxLength={30} placeholder={t.fPrices} aria-label={t.fPrices} onChange={(e) => edit(l.id, (x) => ({ ...x, title: e.target.value }))} onBlur={flush} />
          </div>
          {l.items.map((it, i) => (
            <div key={i} className="cr-item">
              <input value={it.name} maxLength={60} placeholder={t.fName} aria-label={t.fName} onChange={(e) => setItem(l.id, i, { name: e.target.value })} onBlur={flush} />
              <input className="cr-price" value={it.price} maxLength={14} inputMode="decimal" placeholder="₹" aria-label="₹" onChange={(e) => setItem(l.id, i, { price: e.target.value })} onBlur={flush} />
              <button aria-label="✕" onClick={() => commit(lists.map((x) => (x.id === l.id ? { ...x, items: x.items.filter((_, j) => j !== i) } : x)))}>
                ✕
              </button>
            </div>
          ))}
          <div className="cr-lbtns">
            {l.items.length < MAX_PRICE_ITEMS && (
              <button className="cr-pill" onClick={() => edit(l.id, (x) => ({ ...x, items: [...x.items, { name: '', price: '' }] }))}>
                ＋ {t.addItem}
              </button>
            )}
            <button className="cr-pill ghost" onClick={() => commit(lists.filter((x) => x.id !== l.id))}>
              {t.deleteList}
            </button>
          </div>
        </div>
      ))}
      {lists.length < MAX_PRICE_LISTS && (
        <button className="cr-pill" onClick={() => setLists([...lists, { id: newId(), title: '', items: [{ name: '', price: '' }] }])}>
          ＋ {t.newList}
        </button>
      )}
    </div>
  );
}

/** The price list editor in a bottom sheet (Creator feed › "Add your prices"): the same editor as Settings, saved as you go; Done closes it. */
export function PriceListSheet({ lang, kit, onClose }: { lang: Lang; kit: Kit; onClose: (saved: boolean) => void }) {
  const d = dStrings(lang);
  const [closing, setClosing] = useState(false);
  const [sheetH, setSheetH] = useState(() => window.visualViewport?.height ?? window.innerHeight);
  useBack(true, () => setClosing(true));
  useScrollLock();
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const on = () => setSheetH(vv.height);
    vv.addEventListener('resize', on);
    return () => vv.removeEventListener('resize', on);
  }, []);
  return (
    <div className={'sheet-wrap' + (closing ? ' out' : '')} onClick={(e) => e.target === e.currentTarget && setClosing(true)}>
      <div className="sheet cr-sheet cr-pl-host" role="dialog" aria-label={d.pricesSheet} style={{ maxHeight: Math.round(sheetH * 0.92) }} onAnimationEnd={(e) => closing && e.target === e.currentTarget && onClose(true)}>
        <div className="grabber" />
        <div className="sheet-head">
          <h2>{d.pricesSheet}</h2>
          <button className="ghost" onClick={() => setClosing(true)} aria-label={d.pricesDone}>
            ✕
          </button>
        </div>
        <div className="cr-pl-scroll">
          <PriceLists lang={lang} kit={kit} inSheet onDone={() => setClosing(true)} />
        </div>
        <button className="primary wide" onClick={() => {
            (document.activeElement as HTMLElement | null)?.blur();
            setClosing(true);
          }}>
          {d.pricesDone}
        </button>
      </div>
    </div>
  );
}
