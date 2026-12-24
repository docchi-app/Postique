import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Lang } from '../../i18n';
import { useBack } from '../../platform/back';
import { useScrollLock } from '../../ui/useScrollLock';
import { useToastHold } from '../../ui/useToastHold';
import { isCached, onLibrary, trackPeaks } from '../library';
import { useMusicOverlay } from '../overlays';
import * as player from '../player';
import type { MusicStrings } from '../strings';
import { mmss } from '../strings';
import type { PlayerState, Song } from '../types';
import { Cover, Icon, PlayButton, type IconName } from './Covers';
import { useCanSaveWithMusic, usePlayerState } from './hooks';
import { previewRange, togglePreview } from './preview';
import { tagsOf, titleOf } from './SongRow';

/** The nearest element between `from` and `root` that scrolls vertically and has something to scroll. */
function scrollerOf(from: EventTarget | null, root: HTMLElement): HTMLElement | null {
  for (let n = from as HTMLElement | null; n && n !== root; n = n.parentElement) {
    if (n.scrollHeight > n.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(n).overflowY)) return n;
  }
  return null;
}

/**
 * A sheet's open/close: it animates out, then really closes. It closes like Instagram / Google Photos / the editor's sheets: a drag down on the
 * grab handle, or on anywhere in the body once its list is scrolled to the top; a tap on the scrim; Back; Escape.
 * A swipe that starts on the fixed block above the list (Add music: search, segments, chips) scrolls the list (swipe up) or pulls the sheet (swipe down).
 */
export function useSheet(onClose: () => void) {
  const [out, setOut] = useState(false);
  const closing = useRef(false);
  const sheet = useRef<HTMLDivElement>(null);
  const close = () => {
    if (closing.current) return;
    closing.current = true;
    setOut(true);
    window.setTimeout(onClose, 230);
  };
  useBack(true, close);
  useMusicOverlay(true, close);
  useScrollLock();
  useToastHold();
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && close();
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  /** The sheet follows the finger and goes if it was pulled far or flicked; one drag at a time, from the handle (pointer) or the body (touch). */
  const drag = useRef<{ y0: number; t: number; lastY: number; v: number; dy: number } | null>(null);
  const dragStart = (y: number) => {
    const el = sheet.current;
    if (!el || closing.current) return;
    drag.current = { y0: y, t: performance.now(), lastY: y, v: 0, dy: 0 };
    el.style.animation = 'none';
    el.style.transition = '';
  };
  const dragMove = (y: number) => {
    const g = drag.current;
    const el = sheet.current;
    if (!g || !el) return;
    const now = performance.now();
    g.dy = Math.max(0, y - g.y0);
    g.v = (y - g.lastY) / Math.max(1, now - g.t);
    g.t = now;
    g.lastY = y;
    el.style.transform = `translateY(${g.dy}px)`;
  };
  const dragEnd = (cancel: boolean) => {
    const g = drag.current;
    const el = sheet.current;
    drag.current = null;
    if (!g || !el) return;
    if (!cancel && (g.dy > el.offsetHeight * 0.3 || g.v > 0.6)) {
      // Carry on down from where the finger let go, then the real close.
      el.style.transition = 'transform 200ms var(--ease-out)';
      el.style.transform = 'translateY(100%)';
      close();
    } else {
      el.style.transition = 'transform 200ms var(--ease-out)';
      el.style.transform = '';
      window.setTimeout(() => (el.style.transition = ''), 220);
    }
  };
  /** Pointer handlers for the grab handle. */
  const grab = {
    onPointerDown: (e: React.PointerEvent) => {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      dragStart(e.clientY);
    },
    onPointerMove: (e: React.PointerEvent) => dragMove(e.clientY),
    onPointerUp: () => dragEnd(false),
    onPointerCancel: () => dragEnd(true),
  };
  // The rest of the sheet, by touch. The sheet's own scroller keeps its native scrolling; the sheet takes the gesture only for a pull down at the top.
  const live = useRef({ start: dragStart, move: dragMove, end: dragEnd });
  live.current = { start: dragStart, move: dragMove, end: dragEnd };
  useEffect(() => {
    const el = sheet.current;
    if (!el) return;
    let t0: { x: number; y: number; last: number; sc: HTMLElement | null; list: HTMLElement | null } | null = null;
    let mode: 'idle' | 'drag' | 'proxy' | 'ignore' = 'idle';
    const ts = (e: TouchEvent) => {
      mode = 'idle';
      t0 = null;
      if ((e.target as HTMLElement).closest('.ms-grab') || e.touches.length !== 1) return;
      const sc = scrollerOf(e.target, el);
      // A swipe that starts outside every scroller (the Add music search block) drives the list instead.
      t0 = { x: e.touches[0].clientX, y: e.touches[0].clientY, last: e.touches[0].clientY, sc, list: sc ? null : el.querySelector<HTMLElement>('.ms-sbody') };
    };
    const tm = (e: TouchEvent) => {
      if (!t0 || mode === 'ignore') return;
      const y = e.touches[0].clientY;
      if (mode === 'idle') {
        const dy = y - t0.y;
        const dx = e.touches[0].clientX - t0.x;
        if (Math.abs(dy) < 10 && Math.abs(dx) < 10) return;
        if (Math.abs(dy) < 2 * Math.abs(dx)) return void (mode = 'ignore');
        const target = t0.sc ?? t0.list;
        if (dy > 0 && (!target || target.scrollTop <= 0)) {
          mode = 'drag';
          live.current.start(y);
        } else mode = t0.sc ? 'ignore' : 'proxy';
      }
      if (mode === 'drag') {
        e.preventDefault();
        live.current.move(y);
      } else if (mode === 'proxy') {
        e.preventDefault();
        if (t0.list) t0.list.scrollTop -= y - t0.last;
        t0.last = y;
      }
    };
    const te = (e: TouchEvent) => {
      if (mode === 'drag') live.current.end(e.type === 'touchcancel');
      mode = 'idle';
      t0 = null;
    };
    el.addEventListener('touchstart', ts, { passive: true });
    el.addEventListener('touchmove', tm, { passive: false });
    el.addEventListener('touchend', te);
    el.addEventListener('touchcancel', te);
    return () => {
      el.removeEventListener('touchstart', ts);
      el.removeEventListener('touchmove', tm);
      el.removeEventListener('touchend', te);
      el.removeEventListener('touchcancel', te);
    };
  }, []);
  return { out, close, sheet, grab };
}

/** The preview's waveform: bars from the song's peaks inside the preview range; those already played are lime. Until the song is on the phone: a flat line (no made-up wave). */
function Wave({ song, peaks, p }: { song: Song; peaks: Float32Array | null; p: PlayerState }) {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = cv.current;
    if (!c) return;
    const [from, to] = previewRange(song);
    let raf = 0;
    const draw = () => {
      const w = c.clientWidth;
      const h = c.clientHeight;
      if (!w) return;
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      if (c.width !== Math.round(w * dpr)) {
        c.width = Math.round(w * dpr);
        c.height = Math.round(h * dpr);
      }
      const g = c.getContext('2d')!;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      const st = player.state();
      const mine = st.id === song.id && st.tag === 'prev';
      const f = mine && to > from ? Math.min(1, Math.max(0, (st.pos - from) / (to - from))) : 0;
      const n = Math.floor(w / 5);
      for (let i = 0; i < n; i++) {
        let a = 0.06;
        if (peaks) {
          const i0 = Math.floor(((from + ((to - from) * i) / n) / song.length) * peaks.length);
          const i1 = Math.max(i0 + 1, Math.floor(((from + ((to - from) * (i + 1)) / n) / song.length) * peaks.length));
          let mx = 0;
          for (let k = i0; k < i1 && k < peaks.length; k++) mx = Math.max(mx, peaks[k]);
          a = Math.max(0.06, mx);
        }
        const bh = Math.max(3, a * (h - 6));
        g.fillStyle = i / n < f ? '#d7ff3d' : '#6b6b72';
        g.beginPath();
        g.roundRect(i * 5, (h - bh) / 2, 3, bh, 1.5);
        g.fill();
      }
      if (mine && st.playing) raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [song, peaks, p.playing, p.id]);
  return <canvas ref={cv} aria-hidden />;
}

/** The bottom sheet of a song: what it is, a preview with its waveform, two facts, and "Use this song". Fits its content; scrim, page locked, Back closes. */
export function SongSheet({ song, lang, m, offline, onClose, onUse }: { song: Song; lang: Lang; m: MusicStrings; offline: boolean; onClose: () => void; onUse: (song: Song) => void }) {
  const { out, close, sheet, grab } = useSheet(onClose);
  const p = usePlayerState();
  const [peaks, setPeaks] = useState<Float32Array | null>(song.peaks ?? null);
  const [, tick] = useState(0);
  useEffect(() => {
    let live = true;
    const load = async () => {
      if (song.src !== 'own') return;
      if (await isCached(song.id)) void trackPeaks(song.id).then((pk) => live && setPeaks(pk), () => undefined);
    };
    void load();
    const off = onLibrary(() => {
      tick((n) => n + 1);
      void load();
    });
    return () => {
      live = false;
      off();
    };
  }, [song.id, song.src]);
  const title = titleOf(song, lang);
  const [from, to] = previewRange(song);
  const mine = p.id === song.id && p.tag === 'prev';
  const left = Math.max(0, to - (mine ? p.pos : from));
  const own = song.src === 'own';
  const mux = useCanSaveWithMusic();
  const blocked = own && song.status === 'remote' && offline;
  // The second fact is the "saved with the music" promise: only on a phone that can keep it; one that cannot gets the honest line.
  const fact1 = own ? m.factOwn1 : m.factMine1(Math.round(song.bpm));
  const fact2 = mux === true ? (own ? m.factOwn2 : m.factMine2) : mux === false ? m.factNo : null;
  const facts: [IconName, string, string][] = [['beat', fact1[0], fact1[1]], ...(fact2 ? [['note', fact2[0], fact2[1]] as [IconName, string, string]] : [])];
  return createPortal(
    <div className={'ms-layer' + (out ? ' out' : '')}>
      <div className="ms-scrim" onClick={close} />
      <div ref={sheet} className="ms-sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="ms-grab" {...grab} aria-hidden>
          <i />
        </div>
        <div className="ms-sbody">
          <div className="ms-ss-top">
            <Cover song={song} size="lg" />
            <span className="ms-meta">
              <b>{title}</b>
              <span className="ms-sub">{m.sheetLine(own ? m.sheetArtist : m.sheetArtistMine, song.length, Math.round(song.bpm))}</span>
              <span className="ms-tags">
                {tagsOf(song, m, offline, mux).map((t) => (
                  <span key={t.text} className={'ms-tag' + (t.cls ? ' ' + t.cls : '')}>
                    {t.text}
                  </span>
                ))}
              </span>
            </span>
          </div>
          <div className="ms-ss-play">
            <PlayButton song={song} p={p} ring={false} label={(mine && p.playing ? m.pause : m.play)(title)} disabled={blocked} onToggle={() => void togglePreview(song)} />
            <Wave song={song} peaks={peaks} p={p} />
            <span className="ms-tm" aria-label={m.timeLeft}>
              <small>{m.preview} </small>
              {mmss(left)}
            </span>
          </div>
          <ul className="ms-facts">
            {facts.map(([ic, b, t]) => (
              <li key={b}>
                <Icon name={ic} size={20} />
                <span>
                  <b>{b}</b>
                  {t}
                </span>
              </li>
            ))}
          </ul>
          <button type="button" className="primary wide" disabled={blocked} onClick={() => onUse(song)}>
            {m.useThis}
          </button>
          {blocked && <p className="ms-neednet">{m.needsNet}</p>}
          <p className="ms-foot">{own ? m.footOwn : m.footMine}</p>
        </div>
      </div>
    </div>,
    document.body,
  );
}
