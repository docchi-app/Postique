import { useEffect, useRef } from 'react';
import type { Lang } from '../../i18n';
import * as player from '../player';
import type { MusicStrings } from '../strings';
import type { PlayerState, Song } from '../types';
import { Cover, PlayButton } from './Covers';
import { togglePreview } from './preview';
import { titleOf } from './SongRow';

/**
 * Spotify-style mini player, pinned above the tab bar while a preview is loaded and its row is out of sight (scrolled away, or filtered out).
 * Tap it for the song sheet; Use, ▶/❚❚ with the ring, and a 2 px progress line.
 */
export function MiniPlayer({ song, lang, m, p, offline, onOpen, onUse }: { song: Song; lang: Lang; m: MusicStrings; p: PlayerState; offline: boolean; onOpen: () => void; onUse: () => void }) {
  const line = useRef<HTMLElement>(null);
  useEffect(() => {
    let raf = 0;
    const draw = () => {
      const st = player.state();
      const el = line.current?.firstElementChild as HTMLElement | undefined;
      if (el && st.to > st.from) el.style.width = Math.min(100, Math.max(0, ((st.pos - st.from) / (st.to - st.from)) * 100)) + '%';
      if (st.playing) raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [p.playing, p.id]);
  const title = titleOf(song, lang);
  const blocked = song.src === 'own' && song.status === 'remote' && offline;
  return (
    <div className="ms-mini" role="group" aria-label={m.nowPlaying}>
      <button type="button" className="ms-hit" onClick={onOpen} aria-label={m.openSong(title)} />
      <Cover song={song} size="sm" />
      <span className="ms-meta">
        <b>
          <em>{title}</em>
        </b>
        <span className="ms-sub">{song.src === 'own' ? m.subOwn(song.length) : m.subMine(song.length)}</span>
      </span>
      <button type="button" className="primary sm" onClick={onUse} disabled={blocked}>
        {m.use}
      </button>
      <PlayButton song={song} p={p} label={(p.playing ? m.pause : m.play)(title)} onToggle={() => void togglePreview(song)} />
      <span className="ms-line" ref={line as React.RefObject<HTMLSpanElement>} aria-hidden>
        <i />
      </span>
    </div>
  );
}
