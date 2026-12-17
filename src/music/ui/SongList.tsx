import { useState } from 'react';
import type { Lang } from '../../i18n';
import { toast } from '../../platform/toast';
import { ActionSheet } from '../../ui/ActionSheet';
import { Confirm } from '../../ui/Confirm';
import { draftsUsing, loadIndex } from '../library';
import { addMine, removeMine } from '../mine';
import { useMusicOverlay } from '../overlays';
import { matches } from '../search';
import type { MusicStrings } from '../strings';
import type { Song, Vibe } from '../types';
import { VIBES } from '../vibes';
import { Icon } from './Covers';
import { useCanSaveWithMusic, useLibrary, useMine, usePlayerState, type Browse } from './hooks';
import { SongRow } from './SongRow';

const ACCEPT = 'audio/*,.mp3,.m4a,.aac,.wav,.ogg,.opus,.flac';

/** Search, the Postique beats | My songs split, the vibe chips and the one-line note. Opaque; the tab pins it under its header. */
export function MusicControls({ m, lang, b, update, headRef }: { m: MusicStrings; lang: Lang; b: Browse; update: (p: Partial<Browse>) => void; headRef?: React.Ref<HTMLDivElement> }) {
  const searching = b.q.trim().length > 0;
  const mux = useCanSaveWithMusic();
  return (
    <div className="ms-head" ref={headRef}>
      <div className="ms-search">
        <Icon name="search" size={20} />
        <input type="search" enterKeyHint="search" placeholder={m.searchPh} aria-label={m.searchLabel} value={b.q} onChange={(e) => update({ q: e.target.value })} autoComplete="off" autoCorrect="off" spellCheck={false} />
        <button type="button" className="ms-x" aria-label={m.clearSearch} hidden={!b.q} onClick={() => update({ q: '' })}>
          <Icon name="close" size={18} />
        </button>
      </div>
      <div className={'ms-seg ' + (b.seg === 'mine' ? 'i1' : 'i0')} role="tablist" aria-label={m.segLabel}>
        <span className="ms-seg-pill" />
        {(['own', 'mine'] as const).map((v) => (
          <button key={v} type="button" role="tab" aria-selected={b.seg === v} className={b.seg === v ? 'on' : ''} onClick={() => update({ seg: v })}>
            {v === 'own' ? m.segOwn : m.segMine}
          </button>
        ))}
      </div>
      {b.seg === 'own' && !searching && (
        <div className="ms-chips" role="group" aria-label={m.vibesLabel}>
          {(['all', ...VIBES.map((v) => v.id)] as (Vibe | 'all')[]).map((v) => (
            <button key={v} type="button" className={'chip' + (b.vibe === v ? ' on' : '')} aria-pressed={b.vibe === v} onClick={() => update({ vibe: v })}>
              {v === 'all' ? m.vibeAll : VIBES.find((x) => x.id === v)![lang]}
            </button>
          ))}
        </div>
      )}
      {!searching && (
        <p className="ms-info">
          <Icon name="info" size={16} />
          <span>{b.seg === 'mine' ? m.infoMine : mux === true ? m.infoOwnSaves : mux === false ? m.infoOwnNo : m.infoOwn}</span>
        </p>
      )}
    </div>
  );
}

const Skeleton = ({ n }: { n: number }) => (
  <>
    {Array.from({ length: n }, (_, i) => (
      <div className="ms-row ms-sk" key={i} aria-hidden>
        <span className="ms-cov" />
        <span className="ms-meta">
          <span className="ln" style={{ width: '62%' }} />
          <span className="ln" style={{ width: '38%', marginTop: 6 }} />
        </span>
      </div>
    ))}
  </>
);

/** A file picker as a button: a label around the hidden input, so it opens the phone's picker from a real tap. */
function FilePick({ className, children, onFile, label }: { className: string; children: React.ReactNode; onFile: (f: File) => void; label?: string }) {
  return (
    <label className={className + ' ms-label'}>
      {children}
      <input
        type="file"
        accept={ACCEPT}
        className="ms-file"
        aria-label={label}
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) onFile(f);
        }}
      />
    </label>
  );
}

/**
 * The rows under MusicControls: Postique beats (by vibe), My songs, or search results across both; with their loading, offline, empty and no-result states.
 * `picker`: the Add music sheet (a tap opens the row in place, with Use); otherwise a tap opens the song sheet.
 */
export function SongList({ m, lang, b, update, picker, suggest, onOpenSong, onUse }: { m: MusicStrings; lang: Lang; b: Browse; update: (p: Partial<Browse>) => void; picker?: boolean; suggest?: Vibe[]; onOpenSong?: (song: Song) => void; onUse?: (song: Song) => void }) {
  const { own, state, offline } = useLibrary();
  const mine = useMine();
  const mux = useCanSaveWithMusic();
  const p = usePlayerState();
  const [open, setOpen] = useState<string | null>(null);
  const [menu, setMenu] = useState<Song | null>(null);
  const [rm, setRm] = useState<{ song: Song; n: number } | null>(null);
  const q = b.q.trim();
  useMusicOverlay(!!menu, () => setMenu(null));
  useMusicOverlay(!!rm, () => setRm(null));

  const pick = (f: File) => void addMine(f).catch(() => toast(m.errDecode));
  const askRemove = async (song: Song) => {
    setMenu(null);
    const n = await draftsUsing('mine', song.id);
    if (n > 0) setRm({ song, n });
    else void removeMine(song.id);
  };
  const row = (song: Song) => (
    <SongRow
      key={song.src + song.id}
      song={song}
      lang={lang}
      m={m}
      p={p}
      offline={offline}
      mux={mux}
      picker={picker}
      open={picker && open === song.src + song.id}
      onBody={() => (picker ? setOpen((o) => (o === song.src + song.id ? null : song.src + song.id)) : onOpenSong?.(song))}
      onUse={() => onUse?.(song)}
      onMenu={() => setMenu(song)}
      onRemove={() => void removeMine(song.id)}
    />
  );

  let body: React.ReactNode;
  if (q) {
    const hits = [...own, ...mine.filter((x) => x.status === 'ready')].filter((x) => matches(x, q));
    body = hits.length ? (
      <>
        <p className="ms-results">{m.results(hits.length, q)}</p>
        {hits.map(row)}
      </>
    ) : (
      <div className="ms-empty">
        <div className="ms-ill">
          <Icon name="search" size={28} />
        </div>
        <h3>{m.noResultTitle(q)}</h3>
        <p>{m.noResultBody}</p>
        <div className="ms-acts">
          <button type="button" className="secondary" onClick={() => update({ q: '' })}>
            {m.clear}
          </button>
          <button type="button" className="ghost" onClick={() => update({ q: '', seg: 'mine' })}>
            {m.useMine}
          </button>
        </div>
      </div>
    );
  } else if (b.seg === 'mine') {
    body = !mine.length ? (
      <div className="ms-empty">
        <div className="ms-ill">
          <Icon name="note" size={30} />
        </div>
        <h3>{m.emptyMineTitle}</h3>
        <p>{m.emptyMineBody}</p>
        <div className="ms-acts">
          <FilePick className="primary" onFile={pick}>
            <Icon name="file" size={20} /> {m.pickFile}
          </FilePick>
        </div>
      </div>
    ) : (
      <>
        <FilePick className="ms-add" onFile={pick} label={m.addSong}>
          <span className="plus">
            <Icon name="plus" size={20} />
          </span>
          <span>
            {m.addSong}
            <small>{m.addSongSub}</small>
          </span>
        </FilePick>
        {mine.map(row)}
      </>
    );
  } else if (state === 'loading' && !own.length) body = <Skeleton n={7} />;
  else if (state === 'offline' && !own.length)
    body = (
      <div className="ms-empty">
        <div className="ms-ill">
          <Icon name="wifi" size={28} />
        </div>
        <h3>{m.offTitle}</h3>
        <p>{m.offBody}</p>
        <div className="ms-acts">
          <button type="button" className="secondary" onClick={() => void loadIndex(true)}>
            {m.tryAgain}
          </button>
          <button type="button" className="ghost" onClick={() => update({ seg: 'mine' })}>
            {m.toMine}
          </button>
        </div>
      </div>
    );
  else {
    const items = own.filter((x) => b.vibe === 'all' || x.vibe === b.vibe);
    if (!items.length)
      body = (
        <div className="ms-empty">
          <div className="ms-ill">
            <Icon name="note" size={28} />
          </div>
          <h3>{m.vibeEmptyTitle}</h3>
          <p>{m.vibeEmptyBody}</p>
          <div className="ms-acts">
            <button type="button" className="secondary" onClick={() => update({ vibe: 'all' })}>
              {m.showAll}
            </button>
          </div>
        </div>
      );
    else {
      const top = picker && suggest?.length ? items.filter((x) => x.vibe && suggest.includes(x.vibe)).slice(0, 3) : [];
      const rest = items.filter((x) => !top.includes(x));
      body = top.length ? (
        <>
          <p className="ms-sec">{m.suggested}</p>
          {top.map(row)}
          {rest.length > 0 && <p className="ms-sec">{m.songsHead}</p>}
          {rest.map(row)}
        </>
      ) : (
        items.map(row)
      );
    }
  }

  return (
    <div className="ms-list">
      {body}
      {menu && (
        <ActionSheet title={menu.title} cancel={m.cancel} menuClass="ms-menu-list" onClose={() => setMenu(null)}>
          <button role="menuitem" onClick={() => void askRemove(menu)}>
            {m.removeSong}
          </button>
        </ActionSheet>
      )}
      {rm && (
        <Confirm
          title={m.removeTitle}
          body={m.removeUsed(rm.n)}
          yes={m.remove}
          no={m.cancel}
          onNo={() => setRm(null)}
          onYes={() => {
            void removeMine(rm.song.id);
            setRm(null);
          }}
        />
      )}
    </div>
  );
}
