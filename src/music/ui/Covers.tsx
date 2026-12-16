import { useEffect, useRef } from 'react';
import * as library from '../library';
import * as player from '../player';
import type { PlayerState, Song } from '../types';
import { vibeOf } from '../vibes';

const P = {
  back: '<path d="M15 5l-7 7 7 7"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  note: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  beat: '<path d="M3 12h3l2-6 4 12 3-9 2 3h4"/>',
  file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
  vol: '<path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/>',
  more: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
  wifi: '<path d="M2 9a15 15 0 0 1 20 0M5.5 12.5a10 10 0 0 1 13 0M9 16a5 5 0 0 1 6 0"/><path d="M12 19.5h.01"/><path d="M3 3l18 18"/>',
};
export type IconName = keyof typeof P;
export const Icon = ({ name, size = 24 }: { name: IconName; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden dangerouslySetInnerHTML={{ __html: P[name] }} />
);

/** A song's cover: the vibe glyph on the vibe gradient (Postique beats), a note (My songs), animated bars while the beat is being found. */
export function Cover({ song, size }: { song: Pick<Song, 'src' | 'vibe' | 'status'>; size?: 'lg' | 'sm' }) {
  const cls = 'ms-cov' + (size ? ' ' + size : '') + (song.src === 'mine' ? ' mine' : '');
  if (song.src === 'mine')
    return (
      <span className={cls} aria-hidden>
        {song.status === 'finding' ? (
          <span className="ms-bars">
            {[10, 18, 12, 20, 14].map((h, i) => (
              <i key={i} style={{ height: h }} />
            ))}
          </span>
        ) : (
          <Icon name="note" />
        )}
      </span>
    );
  const v = vibeOf(song.vibe);
  return (
    <span className={cls} style={v ? { background: `linear-gradient(140deg, ${v.from}, ${v.to})` } : undefined} aria-hidden>
      {v ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: v.glyph }} /> : <Icon name="note" />}
    </span>
  );
}

export const Eq = () => (
  <span className="ms-eq" aria-hidden>
    <i />
    <i />
    <i />
  </span>
);

const PLAY = (
  <svg className="ic" viewBox="0 0 16 16" aria-hidden>
    <path d="M4.5 2.5v11l9-5.5z" fill="currentColor" />
  </svg>
);
const PAUSE = (
  <svg className="ic" viewBox="0 0 16 16" aria-hidden>
    <rect x="3.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" />
    <rect x="9.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" />
  </svg>
);

/**
 * The ▶ / ❚❚ of a song's preview: 44 px to tap, a 36 px ring that fills with the playing time (or, while the song downloads, with the download).
 * The ring reads the audio position on its own animation frame, only while this song's preview is the sound.
 */
export function PlayButton({ song, p, label, disabled, onToggle, ring = true }: { song: Song; p: PlayerState; label: string; disabled?: boolean; onToggle: () => void; ring?: boolean }) {
  const mine = p.id === song.id && p.tag === 'prev';
  const on = mine && p.playing;
  const loading = mine && p.loading;
  const fg = useRef<SVGCircleElement>(null);
  useEffect(() => {
    const el = fg.current;
    if (!el) return;
    let raf = 0;
    const draw = () => {
      let f = 0;
      const st = player.state();
      if (st.id === song.id && st.tag === 'prev') {
        if (st.loading) f = library.downloadProgress(song.id) ?? 0;
        else if (st.to > st.from) f = Math.min(1, Math.max(0, (st.pos - st.from) / (st.to - st.from)));
      }
      el.style.strokeDashoffset = String(100.5 * (1 - f));
      if (st.playing || st.loading) raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [song.id, mine, on, loading]);
  return (
    <button type="button" className="ms-pp" aria-label={label} aria-pressed={on} disabled={disabled} onClick={onToggle} data-pp={song.id}>
      {ring && (
        <svg className="ring" viewBox="0 0 36 36" aria-hidden>
          <circle className="bg" cx="18" cy="18" r="16" />
          <circle className="fg" ref={fg} cx="18" cy="18" r="16" strokeDasharray="100.5" strokeDashoffset="100.5" />
        </svg>
      )}
      {loading ? <span className="ms-spin" /> : on ? PAUSE : PLAY}
    </button>
  );
}
