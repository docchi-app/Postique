import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { compilePlan, lengthsOf } from '../../engine/beat/plan';
import type { BeatSource, ReelLen } from '../../engine/beat/types';
import { defaultGrid } from '../../engine/layout';
import type { RenderInput } from '../../engine/render';
import { loadSamples, sampleImgs } from '../../engine/samples';
import type { Template } from '../../engine/types';
import type { Lang } from '../../i18n';
import { flags } from '../../platform/flags';
import { toast } from '../../platform/toast';
import { LiveCanvas } from '../../ui/LiveCanvas';
import { haptic } from '../../ui/motion';
import type { HomeCard } from '../../ui/homeSplit';
import { beatCards } from './beatCards';
import { LengthSplit } from '../../ui/reels/LengthSplit';
import { setPendingReel } from '../handoff';
import { MUSIC_STRINGS } from '../strings';
import * as player from '../player';
import { getSong } from '../songs';
import type { ReelMusic, Song, SongSrc } from '../types';
import { Cover, Icon } from './Covers';
import { usePlayerState, useScrolledClass } from './hooks';
import { playReel } from './preview';
import { titleOf } from './SongRow';
import '../music.css';

/** The bar the reel starts on: the song's hook, moved to the nearest bar line when it is not on one. */
export function sectionStart(song: Song): number {
  const d = song.downbeats ?? [];
  if (!d.length) return song.hook;
  return d.reduce((best, t) => (Math.abs(t - song.hook) < Math.abs(best - song.hook) ? t : best), d[0]);
}

/** The song as a beat source for a reel that starts at `start`. */
export const beatSource = (song: Song, start: number): BeatSource => ({ bpm: song.bpm, beats: song.beats?.filter((b) => b >= start - 1e-3), energy: song.energy, ...(song.hits?.length ? { hits: song.hits.filter((h) => h.t >= start - 1e-3) } : {}) });

const MIN_LONG = 15;

const SongCard = ({ c, hi, len, music, onPick }: { c: HomeCard; hi: boolean; len: ReelLen; music: BeatSource; onPick: () => void }) => {
  const t = c.t;
  const l = lengthsOf(t.beat!).includes(len) ? len : lengthsOf(t.beat!)[0];
  const input = useMemo<RenderInput>(
    () => ({
      template: t,
      photos: sampleImgs(t.samples, 'thumb'),
      text: Object.fromEntries(t.fields.map((f) => [f.key, f.value])),
      accent: t.accents[0],
      watermark: false,
      grid: defaultGrid(t),
      reel: { len: l, tr: 'auto', music },
    }),
    [t, l, music],
  );
  return (
    <button className="card" data-tid={t.id} onClick={onPick}>
      <span className="card-frame">
        <LiveCanvas className="card-canvas" autoPan pauseOnScroll maxDpr={flags.feedLowDpr ? 2 : 3} maxFps={flags.feedLowDpr ? 30 : undefined} replayKey={l + music.bpm} input={input} />
        <span className="card-badge">
          <Icon name="beat" size={12} /> {MUSIC_STRINGS[hi ? 'hi' : 'en'].onBeat}
        </span>
      </span>
      <span className="card-meta">
        <span className="card-name">{c.name[hi ? 1 : 0]}</span>
        {!hi && <span className="card-sub">{c.best}</span>}
      </span>
    </button>
  );
};

/**
 * Templates for this song (mockup A4 / D4): the song bar, Short | Long with the real length for this song, and every beat template cut to its beats.
 * A tap on a card hands the song to the editor (setPendingReel) and opens that template.
 */
export function SongTemplates({ lang, route, onBack, onOpen, onGone }: { lang: Lang; route: { src: SongSrc; id: string }; onBack: () => void; onOpen: (t: Template) => void; onGone: () => void }) {
  const m = MUSIC_STRINGS[lang];
  const hi = lang === 'hi';
  const [song, setSong] = useState<Song | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'fail'>('loading');
  const [len, setLen] = useState<ReelLen>('short');
  const [tryN, setTry] = useState(0);
  const bar = useRef<HTMLDivElement>(null);
  const split = useRef<HTMLDivElement>(null);
  useScrolledClass(bar);
  const p = usePlayerState();
  const cards = useMemo(beatCards, []);

  useEffect(() => {
    let live = true;
    setState('loading');
    getSong(route.src, route.id).then(
      (sg) => {
        if (!live) return;
        if (!sg) return onGone();
        setSong(sg);
        setState(sg.beats?.length ? 'ready' : 'fail');
      },
      () => live && setState('fail'),
    );
    return () => {
      live = false;
    };
  }, [route.src, route.id, tryN]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    void loadSamples(cards.flatMap((c) => c.t.samples), 'thumb', true);
  }, [cards]);
  // This screen's sound is its own: it ends with the screen.
  useEffect(
    () => () => {
      if (player.state().tag === 'reel') player.stop();
    },
    [],
  );

  const ready = state === 'ready' && !!song;
  const start = ready ? sectionStart(song) : 0;
  const music = useMemo(() => (ready ? beatSource(song, start) : { bpm: 120 }), [ready, song, start]);
  const canLong = ready && song.length >= MIN_LONG;
  const spec = cards[0]?.t.beat;
  const plan = (l: ReelLen) => (spec && ready ? compilePlan(spec, l, music) : null);
  const subs = (l: ReelLen) => {
    const t = plan(l);
    return l === 'long' && !canLong ? m.tooShortSub : t ? m.lenSub(t.frames / 30, t.bars * 4) : '';
  };
  const mode: ReelLen = len === 'long' && !canLong ? 'short' : len;
  // Long can not be chosen when the song is too short: the button is really disabled (the split component only knows 'on').
  useEffect(() => {
    const b = split.current?.querySelector<HTMLButtonElement>('.rl-split button:last-child');
    if (b) {
      b.disabled = !canLong;
      b.setAttribute('aria-disabled', String(!canLong));
    }
  });

  const playing = !!song && p.id === song.id && p.tag === 'reel' && p.playing;
  const toggle = async () => {
    if (!song) return;
    player.unlock();
    if (playing) return player.pause();
    try {
      await playReel(song, start, (plan(mode)?.frames ?? 270) / 30);
    } catch {
      toast(m.tplFail);
    }
  };
  const pick = (c: HomeCard) => {
    if (!song) return;
    haptic();
    const t = c.t;
    const l = lengthsOf(t.beat!).includes(mode) ? mode : lengthsOf(t.beat!)[0];
    const musicChoice: ReelMusic = { src: song.src, id: song.id, start, sync: true, vol: 0.8 };
    setPendingReel({ tplId: t.id, len: l, music: musicChoice });
    player.stop();
    onOpen(t);
  };
  const title = song ? titleOf(song, lang) : '';
  return (
    <div className="ms-song">
      <div className="ms-bar" ref={bar}>
        <button type="button" className="ib" onClick={onBack} aria-label={m.tplBack}>
          <Icon name="back" />
        </button>
        <h1>{m.tplTitle}</h1>
      </div>
      {state === 'loading' && (
        <div className="ms-load">
          <span className="ms-spin" />
          {m.tplLoading}
        </div>
      )}
      {state === 'fail' && (
        <div className="ms-empty">
          <div className="ms-ill">
            <Icon name="wifi" size={28} />
          </div>
          <h3>{m.tplFail}</h3>
          <div className="ms-acts">
            <button type="button" className="secondary" onClick={() => setTry((n) => n + 1)}>
              {m.tryAgain}
            </button>
          </div>
        </div>
      )}
      {ready && (
        <>
          <div className="ms-songbar">
            <Cover song={song} size="sm" />
            <span className="ms-meta">
              <b>
                <em>{title}</em>
              </b>
              <span className="ms-sub">{song.src === 'own' ? m.tplSongLine(Math.round(song.bpm)) : m.sheetLine(m.sheetArtistMine, song.length, Math.round(song.bpm))}</span>
            </span>
            <button type="button" className="ms-pp" aria-label={playing ? m.pauseSongLoop : m.playSongLoop} aria-pressed={playing} onClick={() => void toggle()}>
              {playing ? (
                <svg className="ic" viewBox="0 0 16 16" aria-hidden>
                  <rect x="3.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" />
                  <rect x="9.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" />
                </svg>
              ) : (
                <svg className="ic" viewBox="0 0 16 16" aria-hidden>
                  <path d="M4.5 2.5v11l9-5.5z" fill="currentColor" />
                </svg>
              )}
            </button>
          </div>
          <div className={'ms-len' + (canLong ? '' : ' no-long')} ref={split}>
            <LengthSplit value={mode} options={['short', 'long']} labels={{ short: m.short, long: m.long }} subs={{ short: subs('short'), long: subs('long') }} label={m.lenLabel} onChange={(v) => canLong || v === 'short' ? setLen(v) : undefined} />
          </div>
          {!canLong && (
            <div className="ms-note">
              <Icon name="info" size={16} />
              <span>{m.tooShortNote(song.length)}</span>
            </div>
          )}
          <p className="ms-hint">{m.tplHint}</p>
          <div className="ms-tgrid">
            {cards.map((c, i) => (
              <div key={c.t.id} style={{ '--i': i } as CSSProperties}>
                <SongCard c={c} hi={hi} len={mode} music={music} onPick={() => pick(c)} />
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
