import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Lang } from '../../i18n';
import { useBack } from '../../platform/back';
import { toast } from '../../platform/toast';
import { haptic } from '../../ui/motion';
import { useScrollLock } from '../../ui/useScrollLock';
import type { Exported } from '../../engine/export';
import { dStrings } from '../strings-d';
import { buildCaption, hashtagOf, parseNumber, prettyNumber, type CaptionFacts } from './caption';
import { copyText } from './clipboard';
import { ok, saveFiles, shareKit } from './kit';
import { askLater, askSnoozed, clearAskSnooze, lastTarget, rememberTarget, type TargetId } from './state';
import { layoutFor, targetsFor, type Fmt, type Installed, type Target } from './targets';
import './share.css';

/** Reels and Status videos above this are not offered to the other app (WhatsApp's cap, B-038/D-045). */
export const MAX_SHARE_BYTES = 15 * 1024 * 1024;

/** What the Share sheet needs to know about one post. The host (editor CTA, Today card) builds it from the draft and the live kit. */
export type ShareSubject = {
  /** Changes whenever the post's pixels could change (draft edit counter, kit hash, number): renders are cached per rev. */
  rev: string;
  /** The post's own formats (Job.formats): the sheet only offers what exists. */
  formats: readonly Fmt[];
  /** Number of slides in the 4:5 post (a carousel says "5 slides"). */
  feedSlides: number;
  /** Caption facts without the number (the sheet adds the number the person gave). */
  facts: Omit<CaptionFacts, 'number'>;
  /** The kit's number when already given. */
  number?: string;
  /** Persist the number into the kit (the live kit re-renders posts with "Order on WhatsApp …"). */
  saveNumber(digits: string): void | Promise<void>;
  /** Make the files for one format (shareRender). `progress` is 0..1; `signal` cancels a Reel. */
  render(fmt: Fmt, o: { progress?: (p: number) => void; signal?: AbortSignal; number?: string }): Promise<Exported[]>;
  /** A share or save went through (the draft becomes "Saved ✓" like the old Save sheet). */
  onShared?: () => void;
};

const Ic = ({ children }: { children: ReactNode }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {children}
  </svg>
);
const IcWa = () => (
  <Ic>
    <path d="M4 20l1.3-4.2A8 8 0 1 1 8.4 19z" />
    <path d="M9 9.2c.2 2.6 2.7 5.2 5.6 5.8l1.3-1.3-2-1-1 .7c-.9-.4-1.6-1.2-2-2l.7-1-1-2z" />
  </Ic>
);
const IcPost = () => (
  <Ic>
    <rect x="4" y="4" width="16" height="16" rx="4" />
    <path d="M4 15l4-4 4 4 3-3 5 5" />
  </Ic>
);
const IcStory = () => (
  <Ic>
    <rect x="7" y="3" width="10" height="18" rx="2.5" />
  </Ic>
);
const IcReel = () => (
  <Ic>
    <rect x="4" y="4" width="16" height="16" rx="4" />
    <path d="M4 9h16M9 4l3 5M15 4l3 5" />
    <path d="M10.5 12.5l4 2.5-4 2.5z" />
  </Ic>
);
const IcSave = () => (
  <Ic>
    <path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19h14" />
  </Ic>
);
const IcCopy = () => (
  <Ic>
    <rect x="8" y="8" width="11" height="11" rx="2.5" />
    <path d="M5 15V7a2 2 0 0 1 2-2h8" />
  </Ic>
);
const IcCheck = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);
const iconOf = (t: Target) => (t.kind === 'status' ? <IcWa /> : t.kind === 'post' ? <IcPost /> : t.kind === 'story' ? <IcStory /> : t.kind === 'reel' ? <IcReel /> : <IcSave />);

/** The visible height of the screen (shrinks with the keyboard), as --shd-vh, so the sheet never runs under it. */
function useVisibleHeight(): number {
  const [h, setH] = useState(() => window.visualViewport?.height ?? window.innerHeight);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const on = () => setH(vv.height);
    vv.addEventListener('resize', on);
    return () => vv.removeEventListener('resize', on);
  }, []);
  return h;
}

type Busy = { id: TargetId; p: number; what: 'make' | 'send' } | null;

export function ShareSheet({ subject, lang, onClose }: { subject: ShareSubject; lang: Lang; onClose: () => void }) {
  const t = dStrings(lang);
  const sheetRef = useRef<HTMLDivElement>(null);
  const [closing, setClosing] = useState(false);
  const [inst, setInst] = useState<Installed | null>(null);
  const [last, setLast] = useState<TargetId | undefined>(() => lastTarget());
  const [number, setNumber] = useState<string | undefined>(subject.number);
  const [asking, setAsking] = useState(() => !subject.number && !askSnoozed());
  const [draftNum, setDraftNum] = useState('');
  const [numBad, setNumBad] = useState(false);
  const [copied, setCopied] = useState<'idle' | 'yes' | 'no'>('idle');
  const [busy, setBusy] = useState<Busy>(null);
  const abort = useRef<AbortController | null>(null);
  const vh = useVisibleHeight();
  const labelId = useId();

  const close = () => {
    if (busy) return;
    setClosing(true);
  };
  useBack(true, close);
  useScrollLock();

  // Toasts sit above the sheet, not over its buttons (the sheet is bottom-aligned and its height varies).
  useLayoutEffect(() => {
    const el = sheetRef.current;
    if (!el) return;
    const root = document.documentElement;
    const lift = () => root.style.setProperty('--toast-bottom', `${Math.round(el.getBoundingClientRect().height) + 12}px`);
    lift();
    const ro = new ResizeObserver(lift);
    ro.observe(el);
    return () => {
      ro.disconnect();
      root.style.removeProperty('--toast-bottom');
    };
  }, []);

  useEffect(() => {
    let live = true;
    void shareKit().then((k) => k.installed()).then((i) => live && setInst(i), () => live && setInst({ wa: false, wab: false, ig: false }));
    return () => {
      live = false;
    };
  }, []);

  const all = useMemo(() => (inst ? targetsFor(subject.formats, inst) : []), [inst, subject.formats]);
  const lay = useMemo(() => (all.length ? layoutFor(all, last) : null), [all, last]);

  const caption = useMemo(() => buildCaption({ ...subject.facts, number }), [subject.facts, number]);
  const tag = hashtagOf(subject.facts.name);
  const captionBody = tag && caption.endsWith(tag) ? caption.slice(0, -tag.length).trimEnd() : caption;

  /* ---- renders: cached per (rev, number, format); the lead target's file starts as soon as the sheet knows it ---- */
  const cache = useRef(new Map<string, Promise<Exported[]>>());
  const keyOf = (fmt: Fmt) => `${subject.rev}|${number ?? ''}|${fmt}`;
  const render = (fmt: Fmt, o: { progress?: (p: number) => void; signal?: AbortSignal } = {}) => {
    // The number is passed down, so a post made a moment after it was typed carries it whatever the kit store has caught up with.
    const so = { ...o, number };
    // Video is made on demand (it is big and slow); stills are cached so a second tap is instant.
    if (fmt === 'reel916') return subject.render(fmt, so);
    const k = keyOf(fmt);
    let p = cache.current.get(k);
    if (!p) {
      p = subject.render(fmt, so);
      p.catch(() => cache.current.delete(k));
      cache.current.set(k, p);
      // Keep memory small: the newest few only.
      if (cache.current.size > 3) cache.current.delete(cache.current.keys().next().value!);
    }
    return p;
  };
  const [thumb, setThumb] = useState<string | null>(null);
  const leadFmt = lay?.lead.fmt;
  const leadVideo = lay?.lead.video;
  useEffect(() => {
    if (!leadFmt || leadVideo) return;
    let live = true;
    let url: string | null = null;
    setThumb(null);
    void render(leadFmt).then(
      (outs) => {
        const f = outs.find((o) => o.type.startsWith('image'));
        if (!live || !f) return;
        url = URL.createObjectURL(f.blob);
        setThumb(url);
      },
      () => undefined,
    );
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leadFmt, leadVideo, subject.rev, number]);

  /* ---- ask once ---- */
  const addNumber = async () => {
    const digits = parseNumber(draftNum);
    if (!digits) return setNumBad(true);
    haptic();
    setNumBad(false);
    clearAskSnooze();
    setNumber(digits);
    setAsking(false);
    await Promise.resolve(subject.saveNumber(digits)).catch(() => undefined);
  };
  const notNow = () => {
    askLater();
    setAsking(false);
  };
  const change = () => {
    setDraftNum(number ?? '');
    setAsking(true);
  };

  /* ---- the caption ---- */
  const copyNow = async (quiet = false) => {
    const okc = await copyText(caption);
    setCopied(okc ? 'yes' : 'no');
    if (okc) {
      if (!quiet) toast(t.captionCopied);
    } else toast(t.captionCopyFail);
    return okc;
  };

  /* ---- go ---- */
  const go = async (target: Target) => {
    if (busy) return;
    haptic();
    // The caption first, straight from the tap: the browser only lets the page write the clipboard close to a gesture, and a Reel takes seconds to make.
    void copyNow(target.kind === 'save');
    const ac = new AbortController();
    abort.current = ac;
    setBusy({ id: target.id, p: 0, what: 'make' });
    try {
      const files = await render(target.fmt, { progress: (p) => setBusy((b) => b && { ...b, p }), signal: ac.signal });
      if (ac.signal.aborted) return;
      const big = files.some((f) => f.type.startsWith('video') && f.blob.size > MAX_SHARE_BYTES);
      if (big && target.kind !== 'save') return void toast(t.reelBig);
      setBusy({ id: target.id, p: 0, what: 'send' });
      if (target.kind === 'save') {
        const r = await saveFiles(files, (p) => setBusy((b) => b && { ...b, p }));
        if (r !== 'saved') return void toast(t.saveFailed);
        haptic();
        toast(t.savedToPhone);
      } else {
        const kit = await shareKit();
        const r = await kit.shareTo({
          files,
          pkg: target.pkg,
          story: target.kind === 'story',
          // WhatsApp takes the caption as text; Instagram only ever gets it from the clipboard.
          text: target.kind === 'status' ? caption : undefined,
          onProgress: (p) => setBusy((b) => b && { ...b, p }),
        });
        if (!ok(r)) return void toast(t.shareFailed);
        if (r === 'cancelled') return;
      }
      rememberTarget(target.id);
      setLast(target.id);
      subject.onShared?.();
    } catch (e) {
      if (!ac.signal.aborted) {
        console.error(e);
        toast(target.kind === 'save' ? t.saveFailed : t.shareFailed);
      }
    } finally {
      abort.current = null;
      setBusy(null);
    }
  };

  const slides = subject.feedSlides;
  const fmtText = (x: Target) => (x.fmt === 'feed45' ? t.fmtFeed : x.fmt === 'reel916' ? t.videoFmt : t.fmtStatus);
  const waName = (x: Target) => (x.id === 'wab' ? t.wabName : t.waName);
  /** What a button gets: a post says how many slides, a Status its shape, Save where it goes. */
  const subOf = (x: Target) => (x.kind === 'post' ? (slides > 1 ? t.slides(slides) : t.fmtFeed) : x.kind === 'save' ? t.toPhone : x.kind === 'status' ? t.statusLine(fmtText(x)) : x.kind === 'reel' ? t.videoFmt : t.fmtStatus);
  const tileTitle = (x: Target) => (x.kind === 'status' ? waName(x) : x.kind === 'post' ? t.tPost : x.kind === 'story' ? t.tStory : x.kind === 'reel' ? t.tReel : t.tSave);
  const tileSub = (x: Target) => (x.kind === 'status' ? (x.id === 'wab' ? t.businessWord : x.id === 'wa' ? t.personalWord : t.statusLine('').replace(/ · $/, '')) : x.kind === 'save' ? t.toPhone : t.igWord);
  const leadTitle = (x: Target) => (x.kind === 'status' ? (x.id === 'status' ? t.waName : waName(x)) : `${tileTitle(x)} · ${t.igWord}`);
  const reelBusy = busy?.id === 'igreel';

  const row = (x: Target, big: boolean) => {
    const remembered = !!lay && !lay.choose && x === lay.lead && x.id === last && x.kind === 'status';
    const sub = x.id === 'wa' && lay?.choose ? t.waPersonal : x.kind === 'status' && remembered ? t.statusRemembered(fmtText(x)) : subOf(x);
    return (
      <button key={x.id} className={big ? 'shd-lead' : 'shd-row'} onClick={() => void go(x)} disabled={!!busy} aria-label={`${leadTitle(x)}, ${sub}`}>
        <span className="shd-ic">{iconOf(x)}</span>
        <span className="shd-tx">
          <b>{leadTitle(x)}</b>
          <small>{sub}</small>
        </span>
        {big && thumb && !x.video && (
          <span className="shd-th">
            <img src={thumb} alt="" />
          </span>
        )}
      </button>
    );
  };

  return (
    <div className={'sheet-wrap' + (closing ? ' out' : '')} onClick={(e) => e.target === e.currentTarget && close()}>
      <div
        ref={sheetRef}
        className="sheet shd"
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelId}
        style={{ ['--shd-vh' as string]: vh + 'px' }}
        onAnimationEnd={(e) => closing && e.target === e.currentTarget && onClose()}
      >
        <div className="grabber" />
        <div className="sheet-head">
          <h2 id={labelId}>{t.shareTitle}</h2>
          <button className="ghost" onClick={close} aria-label={t.close} disabled={!!busy}>
            ✕
          </button>
        </div>
        <div className="shd-body">
          <div className="shd-cap">
            <div className={'shd-cap-h' + (copied === 'yes' ? ' done' : '')} role="status">
              {copied === 'yes' && <IcCheck />}
              {copied === 'yes' ? t.captionCopied : t.captionHead}
            </div>
            <button className="shd-copy" onClick={() => void copyNow()} aria-label={t.captionCopy}>
              <IcCopy />
            </button>
            <p className="shd-cap-t">
              {captionBody}
              {tag && captionBody !== caption && (
                <>
                  {' '}
                  <span className="tag">{tag}</span>
                </>
              )}
            </p>
          </div>

          {asking ? (
            <form
              className="shd-ask"
              onSubmit={(e) => {
                e.preventDefault();
                void addNumber();
              }}
            >
              <h3>{t.askHead}</h3>
              <p>{t.askSub}</p>
              <div className="shd-num">
                <label className={numBad ? 'bad' : ''}>
                  <span className="cc">+91</span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    aria-label={t.askLabel}
                    value={draftNum}
                    placeholder="98765 43210"
                    onChange={(e) => (setNumBad(false), setDraftNum(e.target.value.replace(/[^\d\s+-]/g, '')))}
                    onFocus={(e) => e.currentTarget.scrollIntoView({ block: 'center', behavior: 'smooth' })}
                  />
                </label>
                <button type="submit" className="primary">
                  {t.askAdd}
                </button>
              </div>
              {numBad && <span className="shd-err">{t.askBad}</span>}
              <button type="button" className="shd-later" onClick={notNow}>
                {t.askNotNow}
              </button>
            </form>
          ) : number ? (
            <div className="shd-added">
              <span className="ck">
                <IcCheck />
              </span>
              <span>
                {t.numberAdded} <b>{prettyNumber(number)}</b>
              </span>
              <span className="sp" />
              <button onClick={change}>{t.numberChange}</button>
            </div>
          ) : null}

          {lay &&
            (busy ? (
              <div className="shd-busy" role="status">
                <p>
                  <span>{busy.what === 'make' ? t.makingPost : t.makingPostSub}</span>
                  {reelBusy && <span className="num">{Math.round(busy.p * 100)}%</span>}
                </p>
                <div className={'bar-track' + (reelBusy ? '' : ' wait')}>
                  <div className="bar-fill" style={reelBusy ? { transform: `scaleX(${busy.p})` } : undefined} />
                </div>
                {reelBusy && busy.what === 'make' && (
                  <button className="link" onClick={() => abort.current?.abort()}>
                    {t.cancel}
                  </button>
                )}
              </div>
            ) : (
              <>
                {lay.choose && <p className="shd-lbl">{t.twoWa}</p>}
                {row(lay.lead, true)}
                {lay.rows.map((x) => row(x, false))}
                <div className="shd-tiles" style={{ gridTemplateColumns: `repeat(${lay.tiles.length <= 4 ? lay.tiles.length : 3}, 1fr)` }}>
                  {lay.tiles.map((x) => (
                    <button key={x.id} className="shd-tile" onClick={() => void go(x)} aria-label={`${tileTitle(x)}, ${tileSub(x)}`}>
                      {iconOf(x)}
                      <b>{tileTitle(x)}</b>
                      <small>{tileSub(x)}</small>
                    </button>
                  ))}
                </div>
              </>
            ))}
        </div>
      </div>
    </div>
  );
}
