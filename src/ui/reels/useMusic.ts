/**
 * The song of a Reel draft (music R1, W3b), for the editor and the Save sheet: which song, whether it is on this phone, the beats its plan is made
 * from, where its section starts and how long the Reel is. One place, so the preview, the Save sheet and the export all see the same plan.
 */
import { useEffect, useMemo, useState } from 'react';
import { getSong, songBytes } from '../../music/songs';
import { holdSong, onMine } from '../../music/mine';
import { onLibrary } from '../../music/library';
import type { Song, ReelMusic } from '../../music/types';
import { defaultSong } from '../../creator/share/defaultSong';
import { liveKit } from '../../creator/live';
import type { BeatSource } from '../../engine/beat/types';
import type { Template } from '../../engine/types';
import { beatSourceFor, reelSeconds, sectionStart, type ReelChoice } from './reel';

/** none: no song set · loading: looking it up · finding: a My song whose beat is still being found · ready · missing: the song is gone from this phone. */
export type MusicState = 'none' | 'loading' | 'finding' | 'ready' | 'missing';

export type MusicCtx = {
  m: ReelMusic | undefined;
  song: Song | null;
  state: MusicState;
  /** The plan's beats; undefined with sync off, no song, or a song whose beats are not here. */
  beat: BeatSource | undefined;
  /** Where in the song the audio starts (the plan's first beat when synced). */
  start: number;
  /** The Reel's length with this song. */
  seconds: number;
};

/** Resolves the draft's song and its plan. `tpl` and `reel` are the draft's. */
export function useReelMusic(d: { tpl: Template; reel?: ReelChoice; creator?: { fmt: string } }): MusicCtx {
  // A Creator Reel with no chosen song is saved with the kind's default one, so the preview has it too. It is not written into the draft.
  const wantsDefault = !d.reel?.music && !!d.tpl.beat && d.creator?.fmt === 'reel916';
  const kind = wantsDefault ? liveKit().kind : null;
  const [fallback, setFallback] = useState<{ kind: string; m: ReelMusic | null } | null>(null);
  useEffect(() => {
    if (!kind) return;
    let alive = true;
    const look = () => void defaultSong(kind).then((p) => alive && setFallback({ kind, m: p?.m ?? null }));
    look();
    const off = onLibrary(look);
    return () => ((alive = false), off());
  }, [kind]);
  const picked = kind && fallback?.kind === kind ? fallback.m : null;
  const resolving = !!kind && fallback?.kind !== kind;
  const m = d.reel?.music ?? picked ?? undefined;
  const [song, setSong] = useState<Song | null>(null);
  const [looked, setLooked] = useState(false);
  const [rev, setRev] = useState(0);
  const key = m ? m.src + ':' + m.id : '';
  useEffect(() => {
    if (!m) {
      setSong(null);
      setLooked(false);
      return;
    }
    let alive = true;
    setLooked(false);
    void getSong(m.src, m.id)
      .catch(() => null)
      .then((s) => {
        if (!alive) return;
        setSong(s);
        setLooked(true);
      });
    return () => {
      alive = false;
    };
  }, [key, rev]); // eslint-disable-line react-hooks/exhaustive-deps
  // A My song gets its beats a moment after it is added; a Postique beat can appear (or come back online) later.
  useEffect(() => {
    if (!m) return;
    const bump = () => setRev((n) => n + 1);
    const a = onMine(bump);
    const b = onLibrary(bump);
    return () => (a(), b());
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  // While the editor (or the Save sheet) cuts to a My song, hits the background look finds for it wait: the cuts must not move under the person's hands.
  useEffect(() => (m?.src === 'mine' ? holdSong(m.id) : undefined), [key]); // eslint-disable-line react-hooks/exhaustive-deps
  // The plan's beats depend on the song, the start and sync only: a volume tick or a transition pick keeps the same object (and its cached plan).
  const beat = useMemo(() => beatSourceFor(song, m), [song, m?.src, m?.id, m?.start, m?.sync]); // eslint-disable-line react-hooks/exhaustive-deps
  return useMemo(() => {
    const state: MusicState = resolving ? 'loading' : !m ? 'none' : !looked ? 'loading' : !song || song.status === 'error' || (song.status === 'remote' && !song.beats?.length) ? 'missing' : song.status === 'finding' ? 'finding' : 'ready';
    const seconds = reelSeconds(d, beat);
    return { m, song, state, beat, start: m ? sectionStart(m, beat) : 0, seconds };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [song, looked, resolving, m?.src, m?.id, m?.start, m?.sync, m?.vol, d.tpl, d.reel?.len, d.reel?.tr]);
}

/** The bytes of the song for the export, or null when they are not on this phone. */
export async function musicBytes(m: ReelMusic): Promise<Blob | ArrayBuffer | null> {
  try {
    return await songBytes(m.src, m.id);
  } catch {
    return null;
  }
}
