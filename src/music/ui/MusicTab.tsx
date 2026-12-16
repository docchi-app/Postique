import { useEffect, useRef, useState } from 'react';
import type { Lang, Strings } from '../../i18n';
import { GearIcon } from '../../ui/DraftRow';
import * as player from '../player';
import { MUSIC_STRINGS } from '../strings';
import type { Song, Vibe } from '../types';

const hooksOn = () => {
  try {
    return localStorage.getItem('postique.dev.hooks') === '1';
  } catch {
    return false;
  }
};
import { useBrowse, useLibrary, useMine, usePlayerState, useRowVisible, useScrolledClass } from './hooks';
import { MiniPlayer } from './MiniPlayer';
import { MusicControls, SongList } from './SongList';
import { SongSheet } from './SongSheet';
import { AddMusicSheet } from './AddMusicSheet';
import '../music.css';

/**
 * The Music tab: a header, the sticky control block (search, Postique beats | My songs, vibe chips), the song list, the mini player and the song sheet.
 * Search, segment and chip are kept while the tab is left (editor, Templates for this song). `hidden`: Templates for this song is on top.
 */
export function MusicTab({ s, lang, onSettings, onUse, hidden }: { s: Strings; lang: Lang; onSettings: () => void; onUse: (song: Song) => void; hidden?: boolean }) {
  const m = MUSIC_STRINGS[lang];
  const [b, update] = useBrowse(true);
  const [sheet, setSheet] = useState<Song | null>(null);
  // QA only (localStorage['postique.dev.hooks'] = '1'): the Add music sheet has no caller until the editor's music bar (W3b) uses it, so the checks open it here.
  const [addQa, setAddQa] = useState<Vibe[] | null>(null);
  useEffect(() => {
    if (!hooksOn()) return;
    const on = (e: Event) => setAddQa((e as CustomEvent<{ suggest?: Vibe[] }>).detail?.suggest ?? []);
    window.addEventListener('pq-add-music', on);
    return () => window.removeEventListener('pq-add-music', on);
  }, []);
  const head = useRef<HTMLDivElement>(null);
  useScrolledClass(head);
  const p = usePlayerState();
  const { own, offline } = useLibrary();
  const mine = useMine();
  // The mini player: a preview is loaded and its row is not fully on screen (scrolled away, or a segment, chip or search hid it).
  const key = p.tag === 'prev' && p.id ? (own.some((x) => x.id === p.id) ? 'own:' : 'mine:') + p.id : null;
  const rowVisible = useRowVisible(key, !hidden && !sheet);
  const current = key ? [...own, ...mine].find((x) => x.id === p.id) : undefined;

  // Leaving the Music tab (or going on to Templates for this song) stops the preview.
  const stopPrev = () => {
    if (player.state().tag === 'prev') player.stop();
  };
  useEffect(() => stopPrev, []);
  useEffect(() => {
    if (hidden) stopPrev();
  }, [hidden]);

  return (
    <div className="ms-tab music-tab" hidden={hidden}>
      <header className="top music-top">
        <h1>{s.musicTitle}</h1>
        <button className="gb" onClick={onSettings} aria-label={s.settingsBtn}>
          <GearIcon />
        </button>
      </header>
      <MusicControls m={m} lang={lang} b={b} update={update} headRef={head} />
      <SongList s={s} m={m} lang={lang} b={b} update={update} onOpenSong={setSheet} />
      {current && !rowVisible && !sheet && !hidden && <MiniPlayer song={current} lang={lang} m={m} p={p} offline={offline} onOpen={() => setSheet(current)} onUse={() => onUse(current)} />}
      {addQa && (
        <AddMusicSheet
          open
          lang={lang}
          suggest={addQa}
          onClose={() => setAddQa(null)}
          onUse={(song) => {
            const w = window as unknown as { __pqUsed?: string[] };
            (w.__pqUsed ??= []).push(song.src + ':' + song.id);
            setAddQa(null);
          }}
        />
      )}
      {sheet && (
        <SongSheet
          song={own.find((x) => x.id === sheet.id) ?? mine.find((x) => x.id === sheet.id) ?? sheet}
          lang={lang}
          m={m}
          offline={offline}
          onClose={() => setSheet(null)}
          onUse={(song) => {
            setSheet(null);
            onUse(song);
          }}
        />
      )}
    </div>
  );
}
