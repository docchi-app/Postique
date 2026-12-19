import { memo, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { loadSamples, onSamples, sampleImgs, samplesLoaded } from '../engine/samples';
import { defaultGrid } from '../engine/layout';
import type { Template } from '../engine/types';
import type { Lang, Strings } from '../i18n';
import { flags } from '../platform/flags';
import { VersionLabel } from '../platform/MeasurePanel';
import { Credits } from './Credits';
import type { RenderInput } from '../engine/render';
import { LiveCanvas } from './LiveCanvas';
import { isScrolling } from './scrolling';
import { haptic, reducedMotion, transition } from './motion';
import { cardLine, readSide, saveSide, SPLIT, type HomeCard, type Side } from './homeSplit';
import { DraftRow, GearIcon } from './DraftRow';
import { startUsage } from '../usage/queue';
import { loadTrending, trendingNow } from '../usage/trending';
import { markSeen, observeSeen, unseenIds, useUnseen } from '../notify/api';
import { NoteIcon } from './TabBar';
import { loadIndex, ownSongs } from '../music/library';
import { MUSIC_STRINGS } from '../music/strings';
import type { Song } from '../music/types';
import { vibeOf } from '../music/vibes';
import { beatCards } from '../music/ui/beatCards';
import '../music/music.css';
import { creatorR1 } from './shellFlags';
import { SetupCard, type SetupPhase } from '../creator/SetupCard';
import { CreatorFeed } from '../creator/CreatorFeed';
import { useKit } from '../creator/live';
import { initKit, kitStore } from '../creator/kitStore';
import { addKitPhotos, editKit, newKit } from '../creator/kitActions';
import { JOB_IDS } from '../creator/contract';
import { STRINGS_A } from '../creator/strings-a';
import { setChoice, setLater, useChoice, useLater } from '../creator/setupState';
import { toast } from '../platform/toast';

/** Cards rise in on the first visit only; coming back from the editor should feel instant. */
let firstVisit = true;

type Props = {
  s: Strings;
  lang: Lang;
  onPick: (t: Template) => void;
  /** Drafts: open one, see them all (Settings › Drafts), and the Settings page itself. */
  onOpenDraft: (id: string) => void;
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
};

const SIDES: Side[] = ['personal', 'creator'];

/** Home: a Personal | Creator control under the top bar, then that side's cards. The side is remembered on the device. */
export function Home({ s, lang, onPick, onOpenDraft, onSeeAll, onSettings, reveal, onRevealed, music, hidden, onMusic }: Props) {
  const [side, setSideState] = useState<Side>(readSide);
  // Creator R1 (flag): the shop kit, the first-run card and the Creator feed. Everything below is inert while the flag is off.
  const cr = creatorR1();
  const kit = useKit();
  const [ready, setReady] = useState(!cr);
  const choice = useChoice();
  const later = useLater();
  const [renaming, setRenaming] = useState(false);
  const [busyPhotos, setBusyPhotos] = useState(false);
  useEffect(() => {
    if (cr) void initKit().then(() => setReady(true));
  }, [cr]);
  const phase: SetupPhase | null = !cr || !ready ? null : busyPhotos ? 'busy' : renaming ? 'name' : !kit ? (choice === null ? 'choose' : choice === 'creator' ? 'name' : null) : kit.photoIds.length === 0 && !later ? 'photos' : null;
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
  // Music tab on: the hero shows the first songs of the library (the index is read at most once per 6 h); with none yet, W1's neutral tiles.
  const [, setSongsTick] = useState(0);
  useEffect(() => {
    if (!music) return;
    let live = true;
    void loadIndex().then(() => live && setSongsTick((n) => n + 1));
    return () => {
      live = false;
    };
  }, [music]);
  const covers = music ? ownSongs().slice(0, 3) : [];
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
  return (
    <div className={'home' + (intro ? ' intro' : '') + (music ? ' tabbed' : '')} hidden={hidden}>
      <header className="top" ref={topRef}>
        <div className="brand">
          <span className="logo">Postique</span>
          <span className="dot" />
        </div>
        <div className="tr">
          {cr && kit && (
            <button className="gb cr-avatar" style={{ background: kit.colour.seed }} onClick={onSettings} aria-label={STRINGS_A[lang].avatarAria}>
              {[...kit.name.replace(/^@/, '')][0]?.toUpperCase()}
            </button>
          )}
          <button className="gb" onClick={onSettings} aria-label={s.settingsBtn}>
            <GearIcon />
          </button>
        </div>
      </header>
      <DraftRow s={s} lang={lang} onOpen={onOpenDraft} onAll={onSeeAll} />
      {phase && (
        <SetupCard
          lang={lang}
          phase={phase}
          name={kit?.name}
          kind={kit?.kind}
          onPersonal={() => {
            setChoice('personal');
          }}
          onCreator={() => {
            setChoice('creator');
            set('creator');
          }}
          onName={(name, kind, touched) => {
            void (async () => {
              if (kit) await editKit(kit, { name, kind });
              else await kitStore.put(newKit(name, kind));
              void touched;
              setRenaming(false);
            })();
          }}
          onFiles={(files) => {
            if (!kit) return;
            setBusyPhotos(true);
            void addKitPhotos(kit, files)
              .then((r) => r.added < files.length && toast(STRINGS_A[lang].photoFail))
              .finally(() => setBusyPhotos(false));
          }}
          onLater={() => {
            setLater(true);
          }}
          onEditName={() => setRenaming(true)}
        />
      )}
      {music && !phase && (!cr || ready) && (
        <button className="hero" onClick={onMusic}>
          <span className="hero-stack" aria-hidden>
            {covers.length ? covers.map((c) => <HeroCover key={c.id} song={c} />) : (
              <>
                <i />
                <i />
                <i />
              </>
            )}
          </span>
          <span className="hero-txt">
            <b>{s.heroTitle}</b>
            <span>{s.heroSub}</span>
          </span>
          <span className="hero-go" aria-hidden>
            <Arrow />
          </span>
        </button>
      )}
      <div className={'split ' + side} role="group" aria-label={s.splitLabel}>
        <span className="split-pill" />
        {SIDES.map((v) => (
          <button key={v} aria-pressed={v === side} className={v === side ? 'on' : ''} onClick={() => set(v)}>
            {s[v]}
            <small>{SPLIT[v].length + (v === 'creator' && cr && kit ? JOB_IDS.length : 0)}</small>
          </button>
        ))}
      </div>
      {reels.length > 0 && !(cr && ready && kit && side === 'creator') && (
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
      {side === 'creator' && cr && !ready ? null : side === 'creator' && cr && kit ? (
        <CreatorFeed
          s={s}
          lang={lang}
          kit={kit}
          onPick={pick}
          onOpenDraft={onOpenDraft}
          hasPhotos={kit.photoIds.length > 0}
          hideToday={!!phase}
          legacy={SPLIT.creator.map((c, i) => (
            <Card key={c.t.id} c={c} i={i} s={s} hi={lang === 'hi'} trending={trending.has(c.t.id)} fresh={unseen.has(c.t.id)} onPick={pick} music={!!music} />
          ))}
        />
      ) : (
        <>
          {side === 'creator' && cr && !kit && choice === 'personal' && (
            <button
              className="cr-set-row"
              onClick={() => setChoice('creator')}
            >
              <span>{STRINGS_A[lang].setUpRow}</span>
              <Arrow />
            </button>
          )}
          <div className="sechead">
            <h2>{side === 'personal' ? s.tagline : s.taglineCreator}</h2>
          </div>
          <div className="grid" key={side}>
            {SPLIT[side].map((c, i) => (
              <Card key={c.t.id} c={c} i={i} s={s} hi={lang === 'hi'} trending={trending.has(c.t.id)} fresh={unseen.has(c.t.id)} onPick={pick} music={!!music} />
            ))}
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

const HeroCover = ({ song }: { song: Song }) => {
  const v = vibeOf(song.vibe);
  return (
    <i className="real" style={v ? { background: `linear-gradient(140deg, ${v.from}, ${v.to})` } : undefined}>
      {v && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: v.glyph }} />}
    </i>
  );
};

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
