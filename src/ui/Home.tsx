import { memo, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { flushSync } from 'react-dom';
import { loadSamples, onSamples, sampleImgs, samplesLoaded } from '../engine/samples';
import { defaultGrid } from '../engine/layout';
import type { Template } from '../engine/types';
import type { Lang, Strings } from '../i18n';
import { flags } from '../platform/flags';
import { VersionLabel } from '../platform/MeasurePanel';
import { Credits } from './Credits';
import type { RenderInput } from '../engine/render';
import { LiveCanvas } from './LiveCanvas';
import { BrandLoader, useWait } from '../brand/loaders';
import { fontsLoaded, fontsReady } from '../engine/fonts';
import { isScrolling } from './scrolling';
import { warmPapers } from '../templates/wave5/strip-b';
import { haptic, reducedMotion, transition } from './motion';
import { cardLine, readSide, saveSide, SPLIT, type HomeCard, type Side } from './homeSplit';
import { DraftRow, GearIcon } from './DraftRow';
import type { Draft } from './Editor';
import { startUsage } from '../usage/queue';
import { loadTrending, trendingNow } from '../usage/trending';
import { markSeen, observeSeen, unseenIds, useUnseen } from '../notify/api';
import { NoteIcon } from './TabBar';
import { MUSIC_STRINGS } from '../music/strings';
import { beatCards } from '../music/ui/beatCards';
import '../music/music.css';
import './start-photos.css';
import { creatorR1 } from './shellFlags';
import { afterOpening, openingAimed, openingOn } from '../brand/opening';
import { WM_DOT, WM_PATH, WM_VIEWBOX } from '../brand/mark';
import { SetupCard } from '../creator/SetupCard';
import { CreatorFeed, creatorCount } from '../creator/CreatorFeed';
import { STRINGS_A } from '../creator/strings-a';
import { useCreatorSetup } from '../creator/useSetup';
import { kitInitial } from '../creator/kitActions';

/** Cards rise in on the first visit only (the opening brings them up itself); coming back from the editor should feel instant. */
let firstVisit = !openingOn();

type Props = {
  s: Strings;
  lang: Lang;
  onPick: (t: Template) => void;
  /** Drafts: open one, see them all (Settings › Drafts), and the Settings page itself. */
  onOpenDraft: (id: string) => void;
  /** Creator: open a post built in memory (saved as a draft on the first change). */
  onOpenNew: (d: Draft, resume?: boolean) => Promise<void> | void;
  onSeeAll: () => void;
  onSettings: () => void;
  /** A tap on a "new designs" notification: show the side holding the first new card and scroll to it. */
  reveal?: { ids: string[]; key: number } | null;
  /** Home has taken the reveal (it is not asked for again when Home comes back from the editor). */
  onRevealed?: () => void;
  /** Music R1 (flag): the tab bar shows, so Home leaves room under its footer and offers the "Start with a song" card. */
  music?: boolean;
  /** Home stays mounted while the Music tab shows: hidden, so its cards stop drawing. */
  hidden?: boolean;
  /** The "Start with a song" card: opens the Music tab. */
  onMusic?: () => void;
  /** "Start with your photos": opens the phone's picker. */
  onPhotos: () => void;
};

const SIDES: Side[] = ['personal', 'creator'];

/** Home: a Personal | Creator control under the top bar, then that side's cards. The side is remembered on the device. */
export function Home({ s, lang, onPick, onOpenDraft, onOpenNew, onSeeAll, onSettings, reveal, onRevealed, music, hidden, onMusic, onPhotos }: Props) {
  const [side, setSideState] = useState<Side>(readSide);
  // Creator R1 (flag): the shop kit, the first-run card and the Creator feed. Everything below is inert while the flag is off.
  const cr = creatorR1();
  const { kit, ready, choice, phase, handlers, startSetup } = useCreatorSetup(cr, lang, () => set('creator'));
  // Templates this phone has not shown on screen yet (app only): their cards carry the "New" chip until seen.
  const unseen = useUnseen();
  const toReveal = useRef<string | null>(null);
  const [intro] = useState(() => {
    const v = firstVisit;
    firstVisit = false;
    return v;
  });
  // Cards only re-render when their own props change, so a Home re-render never touches a canvas.
  const pickRef = useRef(onPick);
  pickRef.current = onPick;
  const pick = useCallback((t: Template) => pickRef.current(t), []);
  // Trending (src/usage): send queued save counts now that Home is up, and read the daily ranking. A failure just means no chips.
  const [trending, setTrending] = useState<ReadonlySet<string>>(() => new Set(trendingNow()));
  // The list wait: cards draw once the fonts are in. Past 0.4 s, one loader for the whole list.
  const [drawn, setDrawn] = useState(fontsLoaded);
  useEffect(() => {
    // At once: on a slow phone the loader's timer is overdue by now and would put the loader over cards that have just been drawn.
    if (!drawn) void Promise.all([fontsReady(), openingAimed()]).then(() => flushSync(() => setDrawn(true)));
  }, [drawn]);
  // Counted from when the list can be seen: under the opening the loader would come up as Home rises, over the tabs, on a slow phone.
  const [covered, setCovered] = useState(openingOn);
  useEffect(() => {
    let live = true;
    if (covered) afterOpening(() => live && setCovered(false));
    return () => void (live = false);
  }, [covered]);
  const listWait = useWait(!drawn && !covered);
  const waited = useRef(false);
  if (listWait.shown) waited.current = true;
  // The papers of the carousels further down are painted in small steps while the page is still.
  useEffect(() => warmPapers(isScrolling), []);
  useEffect(() => {
    startUsage();
    let live = true;
    // A moment after the first cards are up: the chips are only decoration.
    const t = setTimeout(() => void loadTrending().then((ids) => live && ids.length && setTrending(new Set(ids))), 1500);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, []);
  const reels = useMemo(() => (music ? beatCards() : []), [music]);
  const set = (v: Side) => {
    if (v === side) return;
    haptic();
    saveSide(v);
    transition(() => setSideState(v));
    window.scrollTo({ top: 0 });
  };
  // Arriving from a "new designs" notification: pick the side that holds the first new card, then scroll to it (below, once that side is drawn).
  useEffect(() => {
    if (!reveal) return;
    onRevealed?.();
    const id = reveal.ids.find((i) => unseenIds().includes(i)) ?? unseenIds()[0] ?? reveal.ids[0];
    if (!id) return;
    const holds = (v: Side) => SPLIT[v].some((c) => c.t.id === id);
    const target = holds(side) ? side : SIDES.find(holds);
    toReveal.current = id;
    if (target && target !== side) {
      saveSide(target);
      setSideState(target);
    } else setScrollTick((n) => n + 1);
  }, [reveal]); // eslint-disable-line react-hooks/exhaustive-deps
  // A 1 px divider under the opaque header once the page has scrolled under it.
  const topRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const on = () => topRef.current?.classList.toggle('scrolled', window.scrollY > 2);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  const [scrollTick, setScrollTick] = useState(0);
  useEffect(() => {
    const id = toReveal.current;
    // Waits until the side holding the card is the one on screen (this effect also runs in the commit that asks for the switch).
    if (!id || !SPLIT[side].some((c) => c.t.id === id)) return;
    toReveal.current = null;
    // The cards of a side are drawn a frame after it switches.
    const t = window.setTimeout(() => {
      const el = document.querySelector(`[data-tid="${CSS.escape(id)}"]`);
      el?.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' });
      markSeen([id]);
    }, 120);
    return () => clearTimeout(t);
  }, [side, scrollTick]);
  const renderCards = (list: HomeCard[]) => list.map((c, i) => <Card key={c.t.id} c={c} i={i} s={s} hi={lang === 'hi'} trending={trending.has(c.t.id)} fresh={unseen.has(c.t.id)} onPick={pick} music={!!music} />);
  return (
    <div className={'home' + (intro ? ' intro' : '') + (music ? ' tabbed' : '')} hidden={hidden}>
      <header className="top" ref={topRef}>
        <div className="brand">
          <svg className="logo" viewBox={WM_VIEWBOX} role="img" aria-label="Postique">
            <path d={WM_PATH} />
            <rect x={WM_DOT.x} y={WM_DOT.y} width={WM_DOT.w} height={WM_DOT.h} />
          </svg>
        </div>
        <div className="tr">
          {cr && kit && (
            <button className="gb cr-avatar" style={{ background: kit.colour.seed }} onClick={onSettings} aria-label={STRINGS_A[lang].avatarAria}>
              {kitInitial(kit)}
            </button>
          )}
          <button className="gb" onClick={onSettings} aria-label={s.settingsBtn}>
            <GearIcon />
          </button>
        </div>
      </header>
      <DraftRow s={s} lang={lang} onOpen={onOpenDraft} onAll={onSeeAll} />
      {phase && (
        <SetupCard lang={lang} phase={phase} name={kit?.name} kind={kit?.kind} {...handlers} />
      )}
      {(!cr || ready) && (
        <div className={'starts' + (music && !phase ? '' : ' one')}>
          <button className="st-photos" onClick={onPhotos}>
            <b>{s.swp.home}</b>
            <small>{s.swp.homeSub}</small>
          </button>
          {music && !phase && (
            <button className="hero" onClick={onMusic}>
              <NoteIcon />
              <b>{s.heroTitle}</b>
            </button>
          )}
        </div>
      )}
      <div className={'split ' + side} role="group" aria-label={s.splitLabel}>
        <span className="split-pill" />
        {SIDES.map((v) => (
          <button key={v} aria-pressed={v === side} className={v === side ? 'on' : ''} onClick={() => set(v)}>
            {s[v]}
            <small>{v === 'creator' && cr ? creatorCount(kit) : SPLIT[v].length}</small>
          </button>
        ))}
      </div>
      {reels.length > 0 && !(cr && side === 'creator') && (
        <>
          <div className="sechead ms-sec-head">
            <h2>{MUSIC_STRINGS[lang].reelsWithMusic}</h2>
            <span className="tag-new">{s.newChip}</span>
          </div>
          <div className="ms-reels">
            {reels.map((c, i) => (
              <Card key={c.t.id} c={c} i={i} s={s} hi={lang === 'hi'} trending={false} fresh={false} onPick={pick} music row />
            ))}
          </div>
        </>
      )}
      {side === 'creator' && cr ? (
        ready && (
          <>
            {!kit && choice === 'personal' && (
              <button className="cr-set-row" onClick={startSetup}>
                <span>{STRINGS_A[lang].setUpRow}</span>
                <Arrow />
              </button>
            )}
            <CreatorFeed lang={lang} kit={kit} onOpenDraft={onOpenDraft} onOpenNew={onOpenNew} hideToday={!!phase} />
          </>
        )
      ) : (
        <>
          <div className="sechead">
            <h2>{side === 'personal' ? s.tagline : s.taglineCreator}</h2>
          </div>
          <div
            className={'grid' + (listWait.shown ? ' bl-wait' : '')}
            key={side}
            ref={(el) => {
              // Once, as the loader leaves: the cards fade in.
              if (!el || listWait.shown || !waited.current) return;
              waited.current = false;
              el.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 160 });
            }}
          >
            {renderCards(SPLIT[side])}
            {listWait.shown && (
              <div className="bl-list">
                <BrandLoader state="gallery" label={s.loadingTemplates} since={listWait.since} />
              </div>
            )}
          </div>
        </>
      )}
      <footer className="foot">
        <Credits s={s} />
        <VersionLabel />
      </footer>
    </div>
  );
}

/*
 * Thumbnails are fetched only for cards that come near the screen (a wide margin, so they have usually arrived before the card is in view).
 * Until a photo has loaded, the card shows its cartoon stand-in, which is the same shape, so nothing jumps.
 * One observer serves all the cards (not one per card).
 */
const toLoad = new WeakMap<Element, Template>();
let feedIO: IntersectionObserver | undefined;
function watchCard(el: HTMLElement, t: Template) {
  feedIO ??= new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const tpl = toLoad.get(e.target);
        if (!e.isIntersecting || !tpl) continue;
        toLoad.delete(e.target);
        feedIO!.unobserve(e.target);
        // A card still out of view, or the list in motion, gets its photo at once: no fade to draw while the page scrolls.
        const r = e.boundingClientRect;
        const shown = r.bottom > 0 && r.top < innerHeight;
        void loadSamples(tpl.samples, 'thumb', !shown || isScrolling());
      }
    },
    { rootMargin: '700px 0px' },
  );
  toLoad.set(el, t);
  feedIO.observe(el);
  return () => {
    toLoad.delete(el);
    feedIO?.unobserve(el);
  };
}

type CardProps = {
  c: HomeCard;
  i: number;
  s: Strings;
  hi: boolean;
  trending: boolean;
  /** Not yet seen on this phone (app only): shows the "New" chip even when the template is not marked new. */
  fresh: boolean;
  onPick: (t: Template) => void;
  /** Music is on (W3): the Reel badge says ♪, because Reels are saved with their sound now. */
  music?: boolean;
  /** One of the "Reels with music" row: the same card, narrower; it does not take the `data-tid` the "new designs" scroll looks for. */
  row?: boolean;
};

/** Templates whose first seconds show empty frames (the booth strip takes its shots one by one): their card waits behind a shimmer until its photos are in, then starts with every frame filled. */
const REVEALS = new Set(['booth']);
/** Where in the intro such a card starts once its photos are in: every frame is already filled (the shots land by 2.4 s); the loop later replays the reveal. */
const REVEAL_FROM = 2.6;
/** Still waiting for the photos after this long (offline): show the card as it is. */
const SKELETON_MAX_MS = 2500;

function useSamplesIn(t: Template, wanted: boolean) {
  const all = t.samples.length;
  const [ready, setReady] = useState(() => !wanted || samplesLoaded(t.samples, 'thumb') >= all);
  useEffect(() => {
    if (ready) return;
    const check = () => samplesLoaded(t.samples, 'thumb') >= all && setReady(true);
    check();
    const off = onSamples(check);
    const giveUp = window.setTimeout(() => setReady(true), SKELETON_MAX_MS);
    return () => {
      off();
      clearTimeout(giveUp);
    };
  }, [ready, t, all]);
  return ready;
}

const Card = memo(function Card({ c, i, s, hi, trending, fresh, onPick, music, row }: CardProps) {
  const t = c.t;
  const ref = useCallback(
    (el: HTMLButtonElement | null) => {
      if (!el) return;
      const stopLoad = watchCard(el, t);
      const stopSeen = observeSeen(el, t.id);
      return () => {
        stopLoad();
        stopSeen();
      };
    },
    [t],
  );
  // The same object every render, so the canvas is not asked to look again.
  const input = useMemo<RenderInput>(
    () => ({
      template: t,
      photos: sampleImgs(t.samples, 'thumb'),
      text: Object.fromEntries(t.fields.map((f) => [f.key, f.value])),
      accent: t.accents[0],
      watermark: false,
      grid: defaultGrid(t),
    }),
    [t],
  );
  const style = useMemo(() => ({ '--i': i }) as CSSProperties, [i]);
  const line = cardLine(c, s);
  const waiting = !useSamplesIn(t, REVEALS.has(t.id));
  return (
    <button ref={ref} className="card" {...(row ? { 'data-rid': t.id } : { 'data-tid': t.id })} style={style} onClick={() => onPick(t)}>
      <span className="card-frame">
        <LiveCanvas
          className="card-canvas"
          vtName={row ? undefined : `card-${t.id}`}
          autoPan
          pauseOnScroll
          maxDpr={flags.feedLowDpr ? 2 : 3}
          maxFps={flags.feedLowDpr ? 30 : undefined}
          replayKey={waiting ? 0 : 1}
          replayFrom={REVEALS.has(t.id) && !waiting ? REVEAL_FROM : 0}
          input={input}
        />
        {waiting && <span className="card-skel" aria-hidden />}
        {line.badge ? <span className="card-badge">⇆ {line.badge}</span> : c.kind === 'reel' && (
            <span className="card-badge">
              {music ? <NoteIcon size={11} /> : <Play />} {s.reel}
            </span>
          )}
        {c.isNew || fresh ? <span className="card-new">{s.newChip}</span> : trending && <span className="card-new card-trend">🔥 {s.trendChip}</span>}
      </span>
      <span className="card-meta">
        <span className="card-name">{c.name[hi ? 1 : 0]}</span>
        {!hi && <span className="card-best">{c.best}</span>}
        <span className="card-sub">{line.sub}</span>
      </span>
    </button>
  );
});

const Arrow = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);
// A play triangle with the Music tab off (the note would promise sound that is not saved); with it on, Reels are saved with their sound and the badge says ♪.
const Play = () => (
  <svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor" aria-hidden>
    <path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5Z" />
  </svg>
);

export function LangSwitch({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  return (
    <div className="lang" role="group" aria-label="Language">
      <span className="lang-pill" style={{ transform: lang === 'hi' ? 'translateX(100%)' : 'none' }} />
      <button className={lang === 'en' ? 'on' : ''} onClick={() => setLang('en')}>
        EN
      </button>
      <button className={'hi' + (lang === 'hi' ? ' on' : '')} onClick={() => setLang('hi')}>
        हिं
      </button>
    </div>
  );
}
