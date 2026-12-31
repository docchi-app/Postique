import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { Template } from '../engine/types';
import type { Lang, Strings } from '../i18n';
import { VersionLabel } from '../platform/MeasurePanel';
import { Credits } from './Credits';
import { BrandLoader, useWait } from '../brand/loaders';
import { fontsLoaded, fontsReady } from '../engine/fonts';
import { isScrolling } from './scrolling';
import { warmPapers } from '../templates/wave5/strip-b';
import { haptic, reducedMotion, transition } from './motion';
import { readSide, saveSide, SPLIT, type HomeCard, type Side } from './homeSplit';
import { DraftRow, GearIcon } from './DraftRow';
import type { Draft } from './Editor';
import { startUsage } from '../usage/queue';
import { loadTrending, trendingNow } from '../usage/trending';
import { markSeen, unseenIds, useUnseen } from '../notify/api';
import { NoteIcon } from './TabBar';
import { MUSIC_STRINGS } from '../music/strings';
import { beatCards } from '../music/ui/beatCards';
import '../music/music.css';
import './start-photos.css';
import { creatorR1 } from './shellFlags';
import { Card } from './TemplateCard';
import { cardInput, cardWords } from './cardInput';
import { posterOf } from './posters';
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
  /** A card was tapped; `el` is that card. */
  onPick: (t: Template, el: HTMLElement) => void;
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
  const pick = useCallback((t: Template, el: HTMLElement) => pickRef.current(t, el), []);
  // Trending (src/usage): send queued save counts now that Home is up, and read the daily ranking. A failure just means no chips.
  const [trending, setTrending] = useState<ReadonlySet<string>>(() => new Set(trendingNow()));
  // The list wait: cards draw once the fonts are in. Past 0.4 s, one loader for the whole list, but it hides every card,
  // so only where not one of them has a ready-made picture to show (Hindi, say). A few without one do not count.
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
  const bare = lang === 'hi' || !SPLIT[side].some((c) => posterOf(c.t.id, cardWords(cardInput(c.t))));
  const listWait = useWait(bare && !drawn && !covered);
  // `bare` again: after a change of language or side the loader must not serve out its minimum time over pictures.
  const listLoader = bare && listWait.shown;
  const waited = useRef(false);
  if (listLoader) waited.current = true;
  // The papers of the carousels further down are painted in small steps while the page is still. Not under the opening: it would not stay smooth.
  useEffect(() => {
    let live = true, stop = () => {};
    afterOpening(() => live && (stop = warmPapers(isScrolling)));
    return () => {
      live = false;
      stop();
    };
  }, []);
  useEffect(() => {
    startUsage();
    let live = true, t = 0;
    // A moment after the first cards are up: the chips are only decoration.
    afterOpening(() => live && (t = window.setTimeout(() => void loadTrending().then((ids) => live && ids.length && setTrending(new Set(ids))), 1500)));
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
            className={'grid' + (listLoader ? ' bl-wait' : '')}
            key={side}
            ref={(el) => {
              // Once, as the loader leaves: the cards fade in.
              if (!el || listLoader || !waited.current) return;
              waited.current = false;
              el.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 160 });
            }}
          >
            {renderCards(SPLIT[side])}
            {listLoader && (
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

const Arrow = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M5 12h14M13 6l6 6-6 6" />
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
