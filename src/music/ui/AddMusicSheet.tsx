import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import type { Lang } from '../../i18n';
import { STRINGS } from '../../i18n';
import * as player from '../player';
import { MUSIC_STRINGS } from '../strings';
import type { Song, Vibe } from '../types';
import { Icon } from './Covers';
import { useBrowse } from './hooks';
import { MusicControls, SongList } from './SongList';
import { useSheet } from './SongSheet';
import '../music.css';

/**
 * Add music (template-first flow, mockup B3): a tall bottom sheet with the Music tab's search, segments, chips and list. A tap on a row opens it in
 * place (▶ and Use); Use hands the song to the caller and closes. Scrim, page locked, Back and a drag down close it; closing stops the preview.
 */
export function AddMusicSheet({ open, onClose, onUse, suggest, lang }: { open: boolean; onClose: () => void; onUse: (song: Song) => void; suggest?: Vibe[]; lang?: Lang }) {
  if (!open) return null;
  return <Sheet onClose={onClose} onUse={onUse} suggest={suggest} lang={lang ?? (localStorage.getItem('postique.lang') === 'hi' ? 'hi' : 'en')} />;
}

function Sheet({ onClose, onUse, suggest, lang }: { onClose: () => void; onUse: (song: Song) => void; suggest?: Vibe[]; lang: Lang }) {
  const m = MUSIC_STRINGS[lang];
  const { out, close, sheet, grab } = useSheet(onClose);
  const [b, update] = useBrowse(false);
  useEffect(
    () => () => {
      if (player.state().tag === 'prev') player.stop();
    },
    [],
  );
  return createPortal(
    <div className={'ms-layer' + (out ? ' out' : '')}>
      <div className="ms-scrim" onClick={close} />
      <div ref={sheet} className="ms-sheet tall" role="dialog" aria-modal="true" aria-label={m.addTitle}>
        <div className="ms-grab" {...grab} aria-hidden>
          <i />
        </div>
        <div className="ms-shead">
          <h2>{m.addTitle}</h2>
          <button type="button" className="ms-x" aria-label={m.close} onClick={close}>
            <Icon name="close" size={22} />
          </button>
        </div>
        <MusicControls m={m} lang={lang} b={b} update={update} />
        <div className="ms-sbody pick">
          <SongList
            s={STRINGS[lang]}
            m={m}
            lang={lang}
            b={b}
            update={update}
            picker
            suggest={suggest}
            onUse={(song) => {
              player.stop();
              onUse(song);
              close();
            }}
          />
        </div>
      </div>
    </div>,
    document.body,
  );
}
