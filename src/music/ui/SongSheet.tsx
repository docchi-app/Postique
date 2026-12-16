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
import { usePlayerState } from './hooks';
import { previewRange, togglePreview } from './preview';
import { tagsOf, titleOf } from './SongRow';

/** A sheet's open/close: it animates out, then really closes. Drag the grab handle down to close it (Instagram, Google Photos). */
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
  /** Pointer handlers for the grab handle: the sheet follows the finger, and goes if it was pulled far or flicked. */
  const grab = {
    onPointerDown: (e: React.PointerEvent) => {
      const el = sheet.current;
      if (!el) return;
      const y0 = e.clientY;
      let dy = 0;
      let t0 = performance.now();
      let lastY = y0;
      let v = 0;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      el.style.animation = 'none';
      const move = (ev: PointerEvent) => {
        dy = Math.max(0, ev.clientY - y0);
        const now = performance.now();
        v = (ev.clientY - lastY) / Math.max(1, now - t0);
        t0 = now;
        lastY = ev.clientY;
        el.style.transform = `translateY(${dy}px)`;
      };
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        if (dy > el.offsetHeight * 0.3 || v > 0.6) close();
        else {
          el.style.transition = 'transform 200ms var(--ease-out)';
          el.style.transform = '';
          window.setTimeout(() => (el.style.transition = ''), 220);
        }
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    },
  };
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
  const blocked = own && song.status === 'remote' && offline;
  const facts: [IconName, string, string][] = own
    ? [
        ['beat', m.factOwn1[0], m.factOwn1[1]],
        ['note', m.factOwn2[0], m.factOwn2[1]],
      ]
    : [
        ['beat', m.factMine1(Math.round(song.bpm))[0], m.factMine1(Math.round(song.bpm))[1]],
        ['note', m.factMine2[0], m.factMine2[1]],
      ];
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
              <span className="ms-sub">{m.sheetLine(own ? m.sheetArtist : m.subMine(0).split(' · ')[0], song.length, Math.round(song.bpm))}</span>
              <span className="ms-tags">
                {tagsOf(song, m, offline).map((t) => (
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
