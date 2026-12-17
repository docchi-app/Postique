import type { Lang } from '../../i18n';
import { entryOf } from '../library';
import type { MusicStrings } from '../strings';
import type { PlayerState, Song } from '../types';
import { Cover, Eq, Icon, PlayButton } from './Covers';
import { togglePreview } from './preview';

export const titleOf = (song: Song, lang: Lang) => (lang === 'hi' && song.src === 'own' && entryOf(song.id)?.titleHi) || song.title;

const errCopy = (m: MusicStrings, e?: Song['err']) => (e === 'short' ? m.errShort : e === 'big' ? m.errBig : e === 'quota' ? m.errQuota : m.errDecode);

type Tag = { text: string; cls?: string };

/** "Saves with music" only on a phone that can (`mux` true). A phone that cannot says so once, in the info line and the song sheet, not on every row; until it has answered: no claim. */
const savesTag = (m: MusicStrings, mux: boolean | null): Tag[] => (mux === true ? [{ text: m.tagSaves, cls: 'lime' }] : []);

/** The tags of a row: what it is and what it does. A song that cannot be fetched now says so. */
export function tagsOf(song: Song, m: MusicStrings, offline: boolean, mux: boolean | null): Tag[] {
  const out: Tag[] = [];
  if (song.src === 'own') {
    out.push({ text: m.tagExact }, ...savesTag(m, mux));
    if (entryOf(song.id)?.isNew) out.push({ text: m.tagNew, cls: 'lime' });
    if (offline && song.status === 'remote') out.push({ text: m.tagNet, cls: 'amber' });
  } else if (song.status === 'ready') out.push({ text: m.tagBpm(Math.round(song.bpm)) }, ...savesTag(m, mux));
  return out;
}

type Props = {
  song: Song;
  lang: Lang;
  m: MusicStrings;
  p: PlayerState;
  offline: boolean;
  /** Whether this phone can save the song into the video (null: not known yet). The list asks once for all its rows. */
  mux: boolean | null;
  /** Add music sheet: a tap opens the row in place (▶ and Use) instead of the song sheet. */
  picker?: boolean;
  open?: boolean;
  onBody: () => void;
  onUse?: () => void;
  onMenu?: () => void;
  onRemove?: () => void;
};

/** One song: cover, title, sub, tags, ▶. Tapping the row body is `onBody` (the song sheet, or expanding in the picker). */
export function SongRow({ song, lang, m, p, offline, mux, picker, open, onBody, onUse, onMenu, onRemove }: Props) {
  const title = titleOf(song, lang);
  const mine = p.id === song.id && p.tag === 'prev';
  const playing = mine && (p.playing || p.loading);
  const sub = song.src === 'mine' ? (song.status === 'finding' ? m.finding : song.status === 'error' ? errCopy(m, song.err) : m.subMine(song.length)) : m.subOwn(song.length);
  const tags = tagsOf(song, m, offline, mux);
  const shown = open ? tags.slice(0, 1) : tags;
  const blocked = song.src === 'own' && song.status === 'remote' && offline;
  const noPlay = song.src === 'mine' && song.status !== 'ready';
  return (
    <div className={'ms-row' + (playing ? ' ms-playing' : '') + (mine && !p.playing ? ' ms-paused' : '')} data-song={song.src + ':' + song.id}>
      <button type="button" className="ms-hit" onClick={onBody} aria-label={`${title}, ${sub}`} aria-expanded={picker ? !!open : undefined} />
      <Cover song={song} />
      <span className="ms-meta">
        <b>
          {playing && <Eq />}
          <em>{title}</em>
        </b>
        <span className="ms-sub">{sub}</span>
        {song.status === 'finding' ? (
          <span className="ms-find" aria-hidden>
            <i />
          </span>
        ) : (
          shown.length > 0 && (
            <span className="ms-tags">
              {shown.map((t) => (
                <span key={t.text} className={'ms-tag' + (t.cls ? ' ' + t.cls : '')}>
                  {t.text}
                </span>
              ))}
            </span>
          )
        )}
      </span>
      {song.status === 'error' && onRemove && (
        <button type="button" className="ms-rm" onClick={onRemove}>
          {m.remove}
        </button>
      )}
      {!noPlay && <PlayButton song={song} p={p} label={(playing && p.playing ? m.pause : m.play)(title)} disabled={blocked} onToggle={() => void togglePreview(song)} />}
      {open && onUse && (
        <button type="button" className="ms-use" onClick={onUse} disabled={blocked}>
          {m.use}
        </button>
      )}
      {!picker && song.src === 'mine' && song.status === 'ready' && onMenu && (
        <button type="button" className="ms-menu" aria-label={m.menuFor(title)} aria-haspopup="menu" onClick={onMenu}>
          <Icon name="more" size={20} />
        </button>
      )}
    </div>
  );
}
