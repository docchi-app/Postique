/**
 * Playing a Reel's song while it is edited or previewed (music R1, W3b §4.6). One section loop on the app's single player (tag 'reel'), started from a
 * tap (the WebView needs a gesture). The picture reads the audio clock (`reelClock`) instead of its own timer, so cuts stay on the beat.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import * as player from '../../music/player';
import { decodeRange } from '../../music/section';
import { songBytes } from '../../music/songs';
import type { Decoded } from '../../music/types';
import type { MusicCtx } from './useMusic';

/** The song time now while this Reel's sound plays, else null. Other sounds (a preview in the Music tab) never drive a Reel. */
let reelOn = player.state().playing && player.state().tag === 'reel';
player.onPlayer((s) => void (reelOn = s.playing && s.tag === 'reel'));
export const reelClock = (): number | null => (reelOn ? player.clock() : null);

/** Cuts of a My song's section are decoded once per (song, start, length); the player then loops that buffer sample-accurately. */
let cached: { key: string; d: Promise<Decoded> } | undefined;
async function sectionFor(ctx: MusicCtx): Promise<Decoded | undefined> {
  const { song, m } = ctx;
  if (!song || !m || song.src !== 'mine') return undefined;
  const key = `${song.id}:${ctx.start.toFixed(4)}:${ctx.seconds.toFixed(4)}`;
  if (cached?.key === key) return cached.d;
  // The promise is kept, so two starts on a cold key share one decode; one section only (about 9 MB for a Long one).
  const d = songBytes('mine', song.id).then((b) => decodeRange(b, ctx.start, ctx.seconds));
  cached = { key, d };
  d.catch(() => cached?.d === d && (cached = undefined));
  return d;
}

export function useReelSound(ctx: MusicCtx, enabled: boolean) {
  const [playing, setPlaying] = useState(() => player.state().playing && player.state().tag === 'reel');
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const live = useRef(ctx);
  live.current = ctx;
  useEffect(
    () =>
      player.onPlayer((st) => {
        setPlaying(st.playing && st.tag === 'reel');
        setLoading(st.loading && st.tag === 'reel');
      }),
    [],
  );
  const ready = ctx.state === 'ready' && !!ctx.song && !!ctx.m && ctx.m.vol > 0;

  const start = useCallback(async () => {
    const c = live.current;
    if (!c.song || !c.m || c.state !== 'ready') return;
    setFailed(false);
    try {
      const decoded = await sectionFor(c);
      await player.play(c.song, { tag: 'reel', from: c.start, to: c.start + c.seconds, loop: true, at: c.start, gain: c.m.vol, ...(decoded ? { decoded } : {}) });
    } catch (e) {
      console.warn('[postique] the song could not be played', e);
      setFailed(true);
    }
  }, []);
  const stop = useCallback(() => {
    const s = player.state();
    if (s.tag === 'reel') player.stop();
  }, []);
  /** Call from inside a tap. */
  const toggle = useCallback(() => {
    player.unlock();
    if (player.state().playing && player.state().tag === 'reel') player.pause();
    else void start();
  }, [start]);

  // The volume moves the live sound at once.
  useEffect(() => {
    if (playing && ctx.m) player.setGain(ctx.m.vol);
  }, [playing, ctx.m?.vol]); // eslint-disable-line react-hooks/exhaustive-deps
  // A change of song, section or length while it plays: re-cut after the finger lifts (150 ms), then continue from the section start.
  const wasPlaying = useRef(false);
  wasPlaying.current = playing;
  const sig = `${ctx.m?.src}:${ctx.m?.id}:${ctx.start.toFixed(4)}:${ctx.seconds.toFixed(4)}:${ctx.state}`;
  useEffect(() => {
    if (!wasPlaying.current) return;
    if (!ready) return stop();
    const t = window.setTimeout(() => void start(), 150);
    return () => clearTimeout(t);
  }, [sig]); // eslint-disable-line react-hooks/exhaustive-deps
  // Muted: stop. Leaving (unmount) or switching the feature off: stop.
  useEffect(() => {
    if (!enabled || (ctx.m && ctx.m.vol <= 0)) stop();
  }, [enabled, ctx.m?.vol]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => stop, [stop]);
  return { playing, loading, failed, ready, toggle, start, stop };
}
