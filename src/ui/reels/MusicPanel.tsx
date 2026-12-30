import './reels.css';
import { useEffect, useMemo, useState } from 'react';
import { lengthsOf } from '../../engine/beat/plan';
import type { ReelLen } from '../../engine/beat/types';
import type { Template } from '../../engine/types';
import { loadIndex, onLibrary, ownSongs } from '../../music/library';
import { MIN_CONF } from '../../music/hits';
import { suggestVibes } from '../../music/suggest';
import { MUSIC_REEL_STRINGS } from '../../music/strings-reel';
import type { ReelMusic, Song } from '../../music/types';
import { VIBES } from '../../music/vibes';
import { haptic } from '../motion';
import { LengthSplit } from './LengthSplit';
import { SectionPicker } from './SectionPicker';
import { DEFAULT_REEL, lengthFits, lengthPlan, lengthSeconds, type ReelChoice } from './reel';
import { LENGTH_ORDER, REEL_STRINGS } from './strings';
import type { MusicCtx } from './useMusic';
import { templateName } from '../../drafts/store';

type Props = {
  tpl: Template;
  reel: ReelChoice | undefined;
  lang: 'en' | 'hi';
  ctx: MusicCtx;
  /** The Reel is playing with sound on the stage. */
  playing: boolean;
  onAdd: () => void;
  /** A suggested tile was tapped. */
  onUse: (song: Song) => void;
  onMusic: (patch: Partial<ReelMusic>) => void;
  onLen: (len: ReelLen) => void;
  /** A 4:5 Creator post: the song is used only by its Reel and Story versions (a one-line note). */
  feedOnly?: boolean;
  /** That post offers no Reel or Story: its Status is the one place the song plays. */
  statusOnly?: boolean;
  /** The section strip's fast-change marks, as the video will really cut (the editor knows the photos and Look Motion). */
  fills: 'on' | 'dim' | 'off';
};

const NOTE = <svg viewBox="0 0 24 24" aria-hidden><path d="M9 18V6l11-2v12" /><circle cx="6.5" cy="18" r="2.5" /><circle cx="17.5" cy="16" r="2.5" /></svg>;
const SPK = <svg data-icon="speaker" viewBox="0 0 24 24" aria-hidden><path d="M4 9.5v5h4l5 4v-13l-5 4z" /><path d="M16.5 9a4 4 0 0 1 0 6" /><path d="M19 6.5a7.5 7.5 0 0 1 0 11" /></svg>;
const MUTE = <svg data-icon="mute" viewBox="0 0 24 24" aria-hidden><path d="M4 9.5v5h4l5 4v-13l-5 4z" /><path d="m17 9.5 4 5M21 9.5l-4 5" /></svg>;

/** A cover from the song's vibe (a gradient and a glyph); a My song gets the neutral one. */
export function Cover({ song }: { song: Pick<Song, 'src' | 'vibe'> }) {
  const v = VIBES.find((x) => x.id === song.vibe);
  const bg = v ? `linear-gradient(135deg, ${v.from}, ${v.to})` : 'linear-gradient(135deg, #3a3a40, #1f1f24)';
  return (
    <i className="mu-cov" style={{ background: bg }} aria-hidden>
      <svg viewBox="0 0 24 24" dangerouslySetInnerHTML={{ __html: v ? v.glyph : '<path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>' }} />
    </i>
  );
}

/** The editor's Music tool (mockup A6 / B3): add a song, or its row, the Short | Long split with beats, the section picker, sync and volume. */
export function MusicPanel({ tpl, reel, lang, ctx, playing, onAdd, onUse, onMusic, onLen, feedOnly, statusOnly, fills }: Props) {
  const s = MUSIC_REEL_STRINGS[lang];
  const rs = REEL_STRINGS[lang];
  const r = reel ?? DEFAULT_REEL;
  const m = ctx.m;
  // A still Creator post has no timed photo changes, so nothing here speaks of them.
  const still = !tpl.beat;
  const [list, setList] = useState<Song[]>(() => ownSongs());
  useEffect(() => {
    if (m) return;
    void loadIndex().then(() => setList(ownSongs()), () => {});
    return onLibrary(() => setList(ownSongs()));
  }, [!!m]); // eslint-disable-line react-hooks/exhaustive-deps
  // A Creator Reel's Music panel is laid out for the half detent (reels.css `.mu.cr`); a Personal Reel's is as it was (X5).
  const mu = tpl.id.startsWith('cr-') ? 'mu cr' : 'mu';
  // A Creator motion post has no Short | Long (its clip is whole bars of the song): no split, no plan lines.
  const offered = tpl.beat ? LENGTH_ORDER.filter((l) => lengthsOf(tpl.beat!).includes(l)) : [];
  const song = ctx.state === 'ready' ? ctx.song : null;
  const sync = m?.sync !== false;

  // Short | Long: with a song the second line is "9.2 s · 16 beats"; without, "9.6 s · fixed cuts".
  const subs = Object.fromEntries(
    LENGTH_ORDER.map((l) => {
      if (tpl.beat && song && ctx.beat) {
        const p = lengthPlan(tpl, l, ctx.beat);
        return [l, s.lenBeats(p.seconds, p.beats)];
      }
      return [l, tpl.beat ? s.lenFixed(lengthSeconds(tpl, l)) : ''];
    }),
  ) as Record<ReelLen, string>;
  // Each check compiles a plan (a fresh beat source each time): only when the song or the sync switch changes, not on every volume tick.
  const disabled = useMemo(() => (song ? offered.filter((l) => !lengthFits(tpl, l, song, sync)) : []), [tpl, song, sync]); // eslint-disable-line react-hooks/exhaustive-deps
  const split = offered.length > 1 && (
    <LengthSplit value={r.len} options={offered} labels={{ short: rs.short, long: rs.long }} subs={Object.fromEntries(LENGTH_ORDER.map((l) => [l, disabled.includes(l) ? s.longDisabled : subs[l]])) as Record<ReelLen, string>} label={rs.length} disabled={disabled} onChange={onLen} />
  );

  const feedNote = feedOnly ? <p className="mu-note" data-feed-only>{statusOnly ? s.feedOnlyStatus : s.feedOnly}</p> : null;
  if (!m) {
    const picks = list.filter((x) => !x.err && suggestVibes(tpl.id).includes(x.vibe as never)).slice(0, 3);
    const tiles = picks.length ? picks : list.slice(0, 3);
    return (
      <div className={mu}>
        {feedNote}
        <button className="mu-add" onClick={() => (haptic(), onAdd())}>
          {NOTE}
          {s.addMusic}
        </button>
        {tiles.length > 0 && (
          <>
            <p className="mu-h">{s.suggestedFor(templateName(tpl.id, lang === 'hi', tpl.design?.isPlain))}</p>
            <div className="mu-sug">
              {tiles.map((x) => (
                <button key={x.id} className="mu-tile" onClick={() => (haptic(), onUse(x))}>
                  <Cover song={x} />
                  <b>{x.title}</b>
                </button>
              ))}
            </div>
          </>
        )}
        {!still && <p className="mu-note">{s.noMusicHint}</p>}
        {split}
      </div>
    );
  }

  const bpm = Math.round(ctx.song?.bpm ?? 0);
  // Only a My song with a measured, low confidence (or no beats at all) is "unclear"; Postique maps and old rows without conf are not (Plan DA M3).
  const unclear = !!song && song.src === 'mine' && (!song.beats?.length || (typeof song.conf === 'number' && song.conf < MIN_CONF));
  const sub = m.src === 'own' ? s.postiqueBeat(bpm) : s.yourSong(bpm, unclear);
  const beats = tpl.beat && song && ctx.beat ? lengthPlan(tpl, r.len, ctx.beat).beats : 0;
  const longOnlyShort = song && disabled.length > 0 && !disabled.includes('short');
  return (
    <div className={mu}>
      {feedNote}
      {ctx.state === 'missing' ? (
        <div className="mu-banner" role="status">
          <span>{s.missing}</span>
          <button className="mu-btn" onClick={() => (haptic(), onAdd())}>
            {s.change}
          </button>
        </div>
      ) : (
        <div className="mu-row">
          {ctx.song ? <Cover song={ctx.song} /> : <i className="mu-cov" aria-hidden />}
          <span className="mu-who">
            <b>{ctx.song ? (ctx.song.title) : s.loading}</b>
            <span>{ctx.state === 'finding' ? s.findingBeat : ctx.state === 'loading' ? s.loading : sub}</span>
          </span>
          <button className="mu-btn" onClick={() => (haptic(), onAdd())}>
            {s.change}
          </button>
        </div>
      )}
      {split}
      {longOnlyShort && ctx.song && <p className="mu-note warn">{s.onlyShortFits(Math.round(ctx.song.length))}</p>}
      {song && (
        <>
          <div className="mu-bar">
            <b>{s.startsAt(ctx.start)}</b>
            <span>{sync ? s.planLine(ctx.seconds, beats, true) : s.lenFixed(ctx.seconds)}</span>
          </div>
          <SectionPicker fills={fills} song={song} start={ctx.start} seconds={ctx.seconds} sync={sync} playing={playing} label={s.sectionLabel} valueText={s.sectionValue} onChange={(start) => onMusic({ start })} />
          <p className="mu-note">{s.dragHint}</p>
          <button className="mu-sw" role="switch" aria-checked={sync} onClick={() => (haptic(), onMusic({ sync: !sync }))}>
            <span>
              <b>{s.syncTitle}</b>
              <small>{sync ? s.syncOn : still ? s.syncOffStill : s.syncOff}</small>
            </span>
            <i className="mu-knob" aria-hidden />
          </button>
          {unclear && !still && <p className="mu-note warn" role="status">{s.beatUnclear(sync)}</p>}
        </>
      )}
      {ctx.state !== 'missing' && (
        <div>
          <div className="mu-vol">
            {m.vol <= 0 ? MUTE : SPK}
            <input type="range" min={0} max={1} step={0.01} value={m.vol} style={{ '--p': `${Math.round(m.vol * 100)}%` } as React.CSSProperties} aria-label={s.volume} aria-valuetext={`${Math.round(m.vol * 100)}%`} onChange={(e) => onMusic({ vol: +e.target.value })} />
          </div>
          {m.vol <= 0 && <p className="mu-note">{s.muted}</p>}
        </div>
      )}
    </div>
  );
}
