import { useEffect, useId, useLayoutEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import type { Lang } from '../../i18n';
import { useBack } from '../../platform/back';
import { toast } from '../../platform/toast';
import { haptic, useEased } from '../../ui/motion';
import { useScrollLock } from '../../ui/useScrollLock';
import { downloadAll, type Exported } from '../../engine/export';
import { MAX_VIDEO_BYTES } from '../../engine/videoBudget';
import type { Fmt } from '../contract';
import { dStrings, type DStrings } from '../strings-d';
import { STRINGS } from '../../i18n';
import { PhotoGone } from '../../engine/photo';
import { captionParts, parseNumber, prettyNumber, type CaptionFacts } from './caption';
import { copyText } from './clipboard';
import { NONE, shareKit } from './kit';
import { askLater, askSnoozed, clearAskSnooze, lastMode, lastTarget, rememberMode, rememberTarget, type TargetId } from './state';
import { layoutFor, targetsFor, type Target } from './targets';
import type { Installed } from '../../platform/shareKit';
import './share.css';
import type { Goto, Missing } from '../missing';


/** What the Share sheet needs to know about one post. The host (editor, Today card) builds it from the draft and the live kit. */
export type ShareSubject = {
  /** The post's own formats (Job.formats): the sheet only offers what exists. */
  formats: readonly Fmt[];
  /** The format on screen when the sheet was opened: what Save writes. */
  onScreen?: Fmt;
  /** Number of slides in the 4:5 post RIGHT NOW (it follows the live kit: the number given adds a slide to New in). */
  feedSlides(): number;
  /** Caption facts without the number (the sheet adds the number the person gave). */
  facts: Omit<CaptionFacts, 'number'>;
  /** The kit is a creator's (an @handle): Instagram leads and the WhatsApp number is asked only when a WhatsApp target is tapped. */
  creator?: boolean;
  /** The kit's number when already given. */
  number?: string;
  /** Persist the number into the kit (the live kit re-renders posts with "Order on WhatsApp …"). */
  saveNumber(digits: string): Promise<void>;
  /** Make the files for one format (shareRender). `progress` is 0..1; `signal` cancels a Reel; `number` is the one just typed (newer than the kit store's copy). */
  /** S3: what a video of this post depends on besides its words (song id, start, Look Motion strength, transition): part of the cache key. The Editor fills it from draft.reel + look.motion. */
  mkey?: string;
  render(fmt: Fmt, o: { progress?: (p: number) => void; signal?: AbortSignal; number?: string; motion?: boolean }): Promise<Exported[]>;
  /** M1.4: this format can leave as a motion video (a doc post whose Look.motion is not None). Absent = photo only. */
  canMotion?(fmt: Fmt): boolean;
  /** A share or save went through (the draft becomes "Saved ✓" like the old Save sheet). */
  onShared?: () => void;
  /** The thing this post is for is not there yet: one line and a button to its box. Share and Save still work. */
  missing?: Missing;
  goTo?(to: Goto): void;
};

const Ic = ({ children, size = 22, sw = 1.8 }: { children: ReactNode; size?: number; sw?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {children}
  </svg>
);
const ICONS: Record<Target['kind'], ReactNode> = {
  status: (
    <Ic>
      <path d="M4 20l1.3-4.2A8 8 0 1 1 8.4 19z" />
      <path d="M9 9.2c.2 2.6 2.7 5.2 5.6 5.8l1.3-1.3-2-1-1 .7c-.9-.4-1.6-1.2-2-2l.7-1-1-2z" />
    </Ic>
  ),
  post: (
    <Ic>
      <rect x="4" y="4" width="16" height="16" rx="4" />
      <path d="M4 15l4-4 4 4 3-3 5 5" />
    </Ic>
  ),
  story: (
    <Ic>
      <rect x="7" y="3" width="10" height="18" rx="2.5" />
    </Ic>
  ),
  reel: (
    <Ic>
      <rect x="4" y="4" width="16" height="16" rx="4" />
      <path d="M4 9h16M9 4l3 5M15 4l3 5" />
      <path d="M10.5 12.5l4 2.5-4 2.5z" />
    </Ic>
  ),
  save: (
    <Ic>
      <path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19h14" />
    </Ic>
  ),
};
const IcCopy = () => (
  <Ic>
    <rect x="8" y="8" width="11" height="11" rx="2.5" />
    <path d="M5 15V7a2 2 0 0 1 2-2h8" />
  </Ic>
);
const IcCheck = () => (
  <Ic size={14} sw={3.2}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Ic>
);

/** The visible height of the screen (shrinks with the keyboard), so the sheet never runs under it. */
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

/** What a target's buttons say. WhatsApp targets are named after the app; the rest after what they are. */
function labels(x: Target, t: DStrings, slides: number) {
  const app = x.id === 'wab' ? t.wabName : t.waName;
  const word = { status: app, post: t.tPost, story: t.tStory, reel: t.tReel, save: t.tSave }[x.kind];
  const fmt = x.fmt === 'feed45' ? t.fmtFeed : x.fmt === 'reel916' ? t.videoFmt : t.fmtStatus;
  const gets = x.kind === 'status' ? t.statusLine(fmt) : x.kind === 'save' ? t.toPhone : x.kind === 'post' && slides > 1 ? t.slides(slides) : fmt;
  return {
    /** The big button's title: "Post · Instagram". */
    title: x.kind === 'status' || x.kind === 'save' ? word : `${word}${t.sep}${t.igWord}`,
    fmt,
    gets,
    tileTitle: x.kind === 'status' ? t.waName : word,
    tileSub: x.kind === 'status' ? (x.id === 'wab' ? t.businessWord : x.id === 'wa' ? t.personalWord : t.statusWord) : x.kind === 'save' ? t.toPhone : x.kind === 'post' && slides > 1 ? t.slides(slides) : t.igWord,
  };
}

function AskNumber({ t, initial, onAdd, onLater }: { t: DStrings; initial: string; onAdd: (digits: string) => void; onLater: () => void }) {
  const [value, setValue] = useState(initial);
  const [bad, setBad] = useState(false);
  return (
    <form
      className="shd-ask"
      onSubmit={(e) => {
        e.preventDefault();
        const digits = parseNumber(value);
        if (digits) onAdd(digits);
        else setBad(true);
      }}
    >
      <h3>{t.askHead}</h3>
      <p>{t.askSub}</p>
      <div className="shd-num">
        <label className={bad ? 'bad' : ''}>
          <span className="cc">+91</span>
          <input
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            aria-label={t.askLabel}
            value={value}
            placeholder={t.askPlaceholder}
            onChange={(e) => {
              setBad(false);
              setValue(e.target.value.replace(/[^\d\s+-]/g, ''));
            }}
            onFocus={(e) => e.currentTarget.scrollIntoView({ block: 'center', behavior: 'smooth' })}
          />
        </label>
        <button type="submit" className="primary">
          {t.askAdd}
        </button>
      </div>
      {bad && <span className="shd-err">{t.askBad}</span>}
      <p className="shd-trust">{t.askTrust}</p>
      <button type="button" className="shd-later" onClick={onLater}>
        {t.askNotNow}
      </button>
    </form>
  );
}

type Busy = { video: boolean; stage: 'make' | 'send'; p: number };

function BusyBar({ t, busy, onCancel }: { t: DStrings; busy: Busy; onCancel: () => void }) {
  const shown = useEased(busy.p, 8);
  return (
    <div className="shd-busy" role="status">
      <p>
        <span>{busy.stage === 'make' ? t.makingPost : t.makingPostSub}</span>
        {busy.video && <span className="num">{Math.round(shown * 100)}%</span>}
      </p>
      <div className={'bar-track' + (busy.video ? '' : ' wait')}>
        <div className="bar-fill" style={busy.video ? { transform: `scaleX(${shown})` } : undefined} />
      </div>
      {busy.video && busy.stage === 'make' && (
        <button className="link" onClick={onCancel}>
          {t.cancel}
        </button>
      )}
    </div>
  );
}

export function ShareSheet({ subject, lang, onClose }: { subject: ShareSubject; lang: Lang; onClose: () => void }) {
  const t = dStrings(lang);
  const sheetRef = useRef<HTMLDivElement>(null);
  const [closing, setClosing] = useState(false);
  const [inst, setInst] = useState<Installed | null>(null);
  const [last, setLast] = useState<TargetId | undefined>(() => lastTarget());
  const [number, setNumber] = useState<string | undefined>(subject.number);
  const [asking, setAsking] = useState(() => !subject.number && !askSnoozed() && !subject.creator);
  const askedForWa = useRef(false);
  /** Taken synchronously on a tap: a second tap while a share is starting (before `busy` shows) does nothing. */
  const going = useRef(false);
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState<Busy | null>(null);
  const abort = useRef<AbortController | null>(null);
  const vh = useVisibleHeight();
  const labelId = useId();

  const close = () => !busy && setClosing(true);
  // The second tap of a double tap on Share lands on the backdrop: it must not close what the first one opened.
  const [openedAt] = useState(() => performance.now());
  useBack(true, close);
  useScrollLock();
  // A Reel still being made when the sheet goes away stops (its files would never be used).
  useEffect(() => () => abort.current?.abort(), []);

  // Toasts sit above the sheet, not over its buttons (the sheet is bottom-aligned and its height varies).
  useLayoutEffect(() => {
    const el = sheetRef.current;
    if (!el) return;
    const root = document.documentElement;
    const lift = () => root.style.setProperty('--toast-bottom', `${Math.round(el.offsetHeight) + 12}px`);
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
    void shareKit()
      .then((k) => k.installed())
      .catch(() => NONE)
      .then((i) => live && setInst(i));
    return () => {
      live = false;
    };
  }, []);

  const slides = subject.feedSlides();
  const lay = inst ? layoutFor(targetsFor(subject.formats, inst, subject.onScreen), last, subject.creator) : null;
  const { body, tag } = useMemo(() => captionParts({ ...subject.facts, number }), [subject.facts, number]);
  const caption = [body, tag].filter(Boolean).join(' ');

  /* ---- renders: stills are cached per (number, format) so a second tap is instant; the lead target's file starts as soon as the sheet knows it ---- */
  const cache = useRef(new Map<string, Promise<Exported[]>>());
  const render = (fmt: Fmt, o: { progress?: (p: number) => void; signal?: AbortSignal; motion?: boolean } = {}) => {
    // The number is passed down, so a post made a moment after it was typed carries it whatever the kit store has caught up with.
    const so = { ...o, number };
    // Video is made on demand (it is big and slow).
    if (fmt === 'reel916' || o.motion) return subject.render(fmt, so);
    const k = `${number ?? ''}|${fmt}|${subject.mkey ?? ''}`;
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
  // S6: the Video / Photo choice shows whenever some target of the sheet can be a clip (not only the lead)
  const motionT = lay ? [lay.lead, ...lay.rows, ...lay.tiles].find((x) => x.kind !== 'reel' && !!subject.canMotion?.(x.fmt)) : undefined;
  // M1.4: Status / Story / Reel default to video ("Photo instead"), an Instagram post to a photo ("Video"); Save remembers the last choice.
  // Until a chip is tapped each target keeps its own default; a tapped choice counts for every target that can be a clip.
  const [pick, setPick] = useState<'video' | 'photo'>();
  // Save is on the same sheet as the chips, so with chips on screen it gives what they show.
  const modeFor = (x: Target): 'video' | 'photo' => {
    if (pick) return pick;
    const k = x.kind === 'save' && motionT ? motionT.kind : x.kind;
    if (x.kind !== 'save') return k === 'post' ? 'photo' : 'video';
    // Save of a Post (4:5) is a photo until the person chose otherwise for posts, as the Post tile is.
    return subject.onScreen === 'feed45' ? (lastMode('feed45') ?? 'photo') : k === 'save' ? (lastMode(subject.onScreen) ?? 'video') : k === 'post' ? 'photo' : 'video';
  };
  const motionFor = (x: Target) => x.kind !== 'reel' && !!subject.canMotion?.(x.fmt) && modeFor(x) === 'video';
  /** "Photo" / "Video" for a button that will give the other one than the chips show (a Reel is always a Reel). */
  const other = (x: Target) => {
    if (!motionT || x.kind === 'reel' || motionFor(x) === (modeFor(motionT) === 'video')) return '';
    return motionFor(x) ? t.asVideo : t.asPhoto;
  };
  const [thumb, setThumb] = useState<string | null>(null);
  const leadFmt = lay && lay.lead.fmt !== 'reel916' ? lay.lead.fmt : null; // never make a video just for a thumbnail
  useEffect(() => {
    if (!leadFmt) return;
    let live = true;
    let url: string | null = null;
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
  }, [leadFmt, number]);

  /* ---- ask once ---- */
  const addNumber = async (digits: string) => {
    haptic();
    clearAskSnooze();
    setAsking(false);
    // Saved first: the post's slide count (and every render) reads the live kit.
    await subject.saveNumber(digits).catch(() => undefined);
    setNumber(digits);
    refresh();
  };

  /* ---- the caption ---- */
  const copyNow = async (quiet = false) => {
    const done = await copyText(caption);
    setCopied(done);
    if (!done) toast(t.captionCopyFail);
    else if (!quiet) toast(t.captionCopied);
  };

  /* ---- go ---- */
  const go = async (target: Target) => {
    if (busy || going.current) return;
    going.current = true;
    haptic();
    // A creator is asked for a WhatsApp number once, the first time they pick a WhatsApp target (nothing is sent yet).
    if (subject.creator && target.kind === 'status' && !number && !askedForWa.current && !askSnoozed()) {
      askedForWa.current = true;
      going.current = false;
      return setAsking(true);
    }
    const save = target.kind === 'save';
    const asMotion = motionFor(target);
    const video = target.fmt === 'reel916' || asMotion;
    // The caption first, straight from the tap: the browser only lets the page write the clipboard close to a gesture, and a Reel takes seconds to make.
    // Awaited, so "Caption copied" is said before anything else and the other app opens with the caption already on the clipboard.
    await copyNow(save);
    const ac = new AbortController();
    abort.current = ac;
    let b: Busy = { video, stage: 'make', p: 0 };
    // Re-render only when the shown percent changes (a Reel reports every frame).
    const progress = (p: number) => Math.round(p * 100) !== Math.round(b.p * 100) && setBusy((b = { ...b, p }));
    setBusy(b);
    try {
      const files = await render(target.fmt, { progress, signal: ac.signal, motion: asMotion });
      if (ac.signal.aborted) return;
      if (files.some((f) => f.name.endsWith('.webm'))) toast(t.webmNote);
      // a Reel has no Video / Photo choice: saving one leaves the remembered choice alone
      if (save && target.fmt !== 'reel916') rememberMode(asMotion ? 'video' : 'photo', target.fmt);
      if (!save && files.some((f) => f.type.startsWith('video') && f.blob.size > MAX_VIDEO_BYTES)) return void toast(t.reelBig);
      setBusy((b = { video, stage: 'send', p: 0 }));
      if (save) {
        if ((await downloadAll(files, progress)) !== 'saved') return void toast(t.saveFailed);
        haptic();
        toast(t.savedToPhone);
      } else {
        const r = await (await shareKit()).shareTo({
          files,
          pkg: target.pkg,
          // WhatsApp takes the caption as text; Instagram only ever gets it from the clipboard.
          text: target.kind === 'status' ? caption : undefined,
          onProgress: progress,
        });
        if (r === 'failed') return void toast(t.shareFailed);
        if (r === 'cancelled') return;
        // No direct Story hand-off in R1: the image goes to Instagram, the person picks Story there.
        if (target.kind === 'story') toast(t.storyHint);
      }
      rememberTarget(target.id);
      setLast(target.id);
      subject.onShared?.();
    } catch (e) {
      if (!ac.signal.aborted) {
        console.error(e);
        toast(e instanceof PhotoGone ? STRINGS[lang].photoGone(e.file) : save ? t.saveFailed : t.shareFailed);
      }
    } finally {
      abort.current = null;
      going.current = false;
      setBusy(null);
    }
  };

  const row = (x: Target, lead: boolean) => {
    const l = labels(x, t, slides);
    const sub = x.id === 'wa' && lay?.choose ? t.waPersonal : lay && !lay.choose && lead && x.id === last && x.kind === 'status' ? t.statusRemembered(l.fmt) : l.gets;
    return (
      <button key={x.id} className={lead ? 'shd-lead' : 'shd-row'} onClick={() => void go(x)}>
        <span className="shd-ic">{ICONS[x.kind]}</span>
        <span className="shd-tx">
          <b>{x.kind === 'save' && subject.missing ? (lang === 'hi' ? 'फिर भी सेव करें' : 'Save anyway') : l.title}</b>
          <small>{other(x) ? `${other(x)} · ${sub}` : sub}</small>
        </span>
        {lead && thumb && x.fmt !== 'reel916' && (
          <span className="shd-th">
            <img src={thumb} alt="" />
          </span>
        )}
      </button>
    );
  };

  return (
    <div className={'sheet-wrap' + (closing ? ' out' : '')} onClick={(e) => e.target === e.currentTarget && performance.now() - openedAt > 500 && close()}>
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
          {subject.missing && (
            <div className="shd-added shd-miss" role="alert">
              <span>{subject.missing.line}</span>
              <span className="sp" />
              {subject.goTo && <button onClick={() => (subject.goTo!(subject.missing!.to), onClose())}>{subject.missing.button}</button>}
            </div>
          )}
          <div className="shd-cap">
            <div className={'shd-cap-h' + (copied ? ' done' : '')} role="status">
              {copied && <IcCheck />}
              {copied ? t.captionCopied : t.captionHead}
            </div>
            <button className="shd-copy" onClick={() => void copyNow()} aria-label={t.captionCopy}>
              <IcCopy />
            </button>
            <p className="shd-cap-t">
              {body}
              {tag && (
                <>
                  {body && ' '}
                  <span className="tag">{tag}</span>
                </>
              )}
            </p>
          </div>

          {asking ? (
            <AskNumber t={t} initial={number ?? ''} onAdd={(d) => void addNumber(d)} onLater={() => (askLater(), setAsking(false))} />
          ) : number ? (
            <div className="shd-added">
              <span className="ck">
                <IcCheck />
              </span>
              <span>
                {t.numberAdded} <b>{prettyNumber(number)}</b>
              </span>
              <span className="sp" />
              <button onClick={() => setAsking(true)}>{t.numberChange}</button>
            </div>
          ) : null}

          {lay &&
            (busy ? (
              <BusyBar t={t} busy={busy} onCancel={() => abort.current?.abort()} />
            ) : (
              <>
                {lay.choose && <p className="shd-lbl">{t.twoWa}</p>}
                {row(lay.lead, true)}
                {lay.rows.map((x) => row(x, false))}
                {motionT && (
                  <div className="shd-mode" role="group" aria-label={t.sendAs}>
                    <span>{t.sendAs}</span>
                    {(['video', 'photo'] as const).map((m) => (
                      <button key={m} aria-pressed={modeFor(motionT) === m} onClick={() => setPick(m)}>
                        {m === 'video' ? t.asVideo : t.asPhoto}
                      </button>
                    ))}
                  </div>
                )}
                <div className="shd-tiles" style={{ gridTemplateColumns: `repeat(${Math.min(lay.tiles.length, 3 + +(lay.tiles.length === 4))}, 1fr)` }}>
                  {lay.tiles.map((x) => {
                    const l = labels(x, t, slides);
                    return (
                      <button key={x.id} className="shd-tile" onClick={() => void go(x)}>
                        {ICONS[x.kind]}
                        <b>{x.kind === 'save' && subject.missing ? (lang === 'hi' ? 'फिर भी सेव करें' : 'Save anyway') : l.tileTitle}</b>
                        <small>{other(x) ? `${other(x)} · ${l.tileSub}` : l.tileSub}</small>
                      </button>
                    );
                  })}
                </div>
              </>
            ))}
        </div>
      </div>
    </div>
  );
}
