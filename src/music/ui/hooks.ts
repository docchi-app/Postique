import { useEffect, useRef, useState } from 'react';
import { currentRung, probeWebCodecs } from '../../engine/export';
import { toast } from '../../platform/toast';
import * as library from '../library';
import { MIN_CONF } from '../hits';
import { listMine, onMine } from '../mine';
import * as player from '../player';
import { ms } from '../strings';
import type { PlayerState, Song, Vibe } from '../types';

/** The Postique beats: the list, whether the index loaded, and whether the network is down. Starts the index read (at most once per 6 h). */
export function useLibrary() {
  const [, tick] = useState(0);
  useEffect(() => {
    const off = library.onLibrary(() => tick((n) => n + 1));
    void library.loadIndex();
    return off;
  }, []);
  return { own: library.ownSongs(), state: library.indexState(), offline: library.netDown() };
}

const seenMine = new Map<string, Song['status']>();
/** My songs, newest first. A song that was finding its beat and now has one raises the "Beat found" toast (once, whoever is listening). */
export function useMine(): Song[] {
  const [list, setList] = useState<Song[]>([]);
  useEffect(() => {
    let live = true;
    const read = () =>
      void listMine()
        .then((l) => {
          for (const s of l) {
            if (seenMine.get(s.id) === 'finding' && s.status === 'ready') {
              // Same rule as the Music panel's note (MusicPanel `unclear`), so the toast never says "found" over an unclear beat.
              const unclear = !s.beats?.length || (typeof s.conf === 'number' && s.conf < MIN_CONF);
              const bpm = Math.round(s.bpm);
              toast(unclear ? ms().beatUnclearToast(bpm) : ms().beatFound(bpm));
            }
            seenMine.set(s.id, s.status);
          }
          if (live) setList(l);
        })
        .catch(() => undefined);
    read();
    const off = onMine(read);
    return () => {
      live = false;
      off();
    };
  }, []);
  return list;
}

/** The player's state, on its events (the ring reads the position on its own, see Covers.tsx). */
export function usePlayerState(): PlayerState {
  const [s, set] = useState(player.state);
  useEffect(() => {
    set(player.state());
    return player.onPlayer(set);
  }, []);
  return s;
}

export type Browse = { seg: 'own' | 'mine'; vibe: Vibe | 'all'; q: string };
const kept: Browse = { seg: 'own', vibe: 'all', q: '' };
/** Search, segment and chip. `keep` remembers them when the tab is left (editor, Templates for this song) and comes back; a sheet starts fresh. */
export function useBrowse(keep: boolean) {
  const [b, set] = useState<Browse>(() => (keep ? { ...kept } : { seg: 'own', vibe: 'all', q: '' }));
  const update = (p: Partial<Browse>) =>
    set((prev) => {
      const n = { ...prev, ...p };
      if (keep) Object.assign(kept, n);
      return n;
    });
  return [b, update] as const;
}

/** An element's top edge divider: `scrolled` once the page (or `root`) has moved. */
export function useScrolledClass(el: React.RefObject<HTMLElement | null>, root?: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const target: Window | HTMLElement = root?.current ?? window;
    const on = () => el.current?.classList.toggle('scrolled', (root?.current ? root.current.scrollTop : window.scrollY) > 2);
    on();
    target.addEventListener('scroll', on, { passive: true });
    return () => target.removeEventListener('scroll', on);
  }, [el, root]);
}

/** Is the row of this song fully inside the part of the screen between the sticky block and the tab bar? */
export function useRowVisible(key: string | null, enabled: boolean): boolean {
  const [vis, setVis] = useState(true);
  const ref = useRef<IntersectionObserver | null>(null);
  useEffect(() => {
    ref.current?.disconnect();
    if (!key || !enabled) {
      setVis(true);
      return;
    }
    const find = () => document.querySelector<HTMLElement>(`[data-song="${CSS.escape(key)}"]`);
    const head = document.querySelector('.ms-head');
    const top = head ? Math.round(head.getBoundingClientRect().bottom) : 120;
    const io = new IntersectionObserver((es) => setVis(es.some((e) => e.intersectionRatio >= 0.99)), { rootMargin: `-${top}px 0px -${72 + 8}px 0px`, threshold: [0, 0.99, 1] });
    ref.current = io;
    let el = find();
    let t = 0;
    const attach = () => {
      el = find();
      if (el) io.observe(el);
      else setVis(false); // a filter or search hid the row: the mini player keeps the song in reach
    };
    attach();
    // The list re-renders (a filter, a new row): look the row up again on the next frame.
    const mo = new MutationObserver(() => {
      cancelAnimationFrame(t);
      t = requestAnimationFrame(() => {
        const now = find();
        if (now !== el) {
          io.disconnect();
          attach();
        }
      });
    });
    const list = document.querySelector('.ms-list');
    if (list) mo.observe(list, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mo.disconnect();
      cancelAnimationFrame(t);
    };
  }, [key, enabled]);
  return vis;
}

/**
 * Whether this phone can put the song INTO a saved video (frame-by-frame H.264 through WebCodecs; the real-time recorder saves silent).
 * `null` until the browser has answered. The "saves with music" words show only on `true`; `false` gets the honest copy (D-051).
 * Read again every time the Save sheet opens (the probe's answer is cached in export.ts): a save that fell through to a lower rung, or found no rung
 * that really encodes, changes the answer, and the sheet must not keep promising music.
 */
export function useCanSaveWithMusic(): boolean | null {
  const [ok, set] = useState<boolean | null>(() => (currentRung() ? true : null));
  useEffect(() => {
    let live = true;
    void probeWebCodecs().then((v) => live && set(v));
    return () => {
      live = false;
    };
  }, []);
  return ok;
}
