import { memo, useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { loadSamples, onSamples, samplesLoaded } from '../engine/samples';
import type { Template } from '../engine/types';
import type { Strings } from '../i18n';
import { flags } from '../platform/flags';
import type { RenderInput } from '../engine/render';
import { LiveCanvas } from './LiveCanvas';
import { cardInput, cardWords } from './cardInput';
import { posterOf } from './posters';
import { isScrolling } from './scrolling';
import { cardLine, type HomeCard } from './homeSplit';
import { observeSeen } from '../notify/api';
import { NoteIcon } from './TabBar';

/* A template's card: Home's grid and the template page's "More like this". */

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
  /** The tapped card comes with it, for the template page's opening movement. */
  onPick: (t: Template, el: HTMLElement) => void;
  /** Music is on (W3): the Reel badge says ♪, because Reels are saved with their sound now. */
  music?: boolean;
  /** One of the "Reels with music" row: the same card, narrower; it does not take the `data-tid` the "new designs" scroll looks for. */
  row?: boolean;
};

/** Templates whose first seconds show empty frames (the booth strip takes its shots one by one): their card waits behind a shimmer until its photos are in, then starts with every frame filled. */
export const REVEALS = new Set(['booth']);
/** Where in the intro such a card starts once its photos are in: every frame is already filled (the shots land by 2.4 s); the loop later replays the reveal. */
export const REVEAL_FROM = 2.6;
/** Still waiting for the photos after this long (offline): show the card as it is. */
const SKELETON_MAX_MS = 2500;

export function useSamplesIn(t: Template, wanted: boolean) {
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

export const Card = memo(function Card({ c, i, s, hi, trending, fresh, onPick, music, row }: CardProps) {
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
  const input = useMemo<RenderInput>(() => cardInput(t), [t]);
  const style = useMemo(() => ({ '--i': i }) as CSSProperties, [i]);
  const line = cardLine(c, s);
  // The ready-made picture, until it turns out it cannot be had. Hindi on: the card paints itself, as before the pictures.
  const [noPoster, setNoPoster] = useState(false);
  const words = useMemo(() => cardWords(input), [input]);
  const poster = hi || noPoster ? undefined : posterOf(t.id, words);
  const samplesIn = useSamplesIn(t, REVEALS.has(t.id));
  // With the picture there is no shimmer to wait behind and no reveal to replay: the card starts from the picture's moment.
  const waiting = !poster && !samplesIn;
  return (
    <button ref={ref} className="card" {...(row ? { 'data-rid': t.id } : { 'data-tid': t.id })} style={style} onClick={(e) => onPick(t, e.currentTarget)}>
      <span className="card-frame">
        <LiveCanvas
          className="card-canvas"
          vtName={row ? undefined : `card-${t.id}`}
          autoPan
          pauseOnScroll
          maxDpr={flags.feedLowDpr ? 2 : 3}
          maxFps={flags.feedLowDpr ? 30 : undefined}
          replayKey={waiting || poster ? 0 : 1}
          replayFrom={REVEALS.has(t.id) && !waiting && !poster ? REVEAL_FROM : 0}
          input={input}
          poster={poster}
          onPosterFail={() => setNoPoster(true)}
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

// A play triangle with the Music tab off (the note would promise sound that is not saved); with it on, Reels are saved with their sound and the badge says ♪.
const Play = () => (
  <svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor" aria-hidden>
    <path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5Z" />
  </svg>
);
