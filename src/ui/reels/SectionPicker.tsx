import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { clock } from '../../music/player';
import type { Song } from '../../music/types';
import { haptic } from '../motion';

type Props = {
  song: Song;
  /** Section start in the song, seconds. */
  start: number;
  /** How long the section is (the plan's seconds): the width of the window box. */
  seconds: number;
  sync: boolean;
  /** The Reel is playing with sound: the playhead shows where it is inside the box. */
  playing: boolean;
  label: string;
  valueText: (s: number) => string;
  onChange: (start: number) => void;
};

const INSET = 2;
const SNAP_STEP = 0.1;

/** The nearest start where the whole section fits: a downbeat with sync on, else a multiple of 0.1 s. */
export function snapStart(song: Song, want: number, seconds: number, sync: boolean): number {
  const max = Math.max(0, song.length - seconds);
  const clamped = Math.min(Math.max(0, want), max);
  if (sync && song.downbeats?.length) {
    const fits = song.downbeats.filter((d) => d <= max + 1e-6);
    if (fits.length) return fits.reduce((b, d) => (Math.abs(d - clamped) < Math.abs(b - clamped) ? d : b), fits[0]);
  }
  return Math.round(clamped / SNAP_STEP) * SNAP_STEP > max ? max : Math.round(clamped / SNAP_STEP) * SNAP_STEP;
}

/** The previous or next bar (a downbeat; with sync off, a 4-beat step) from `start`, for the arrow keys. */
function barStep(song: Song, start: number, seconds: number, sync: boolean, dir: -1 | 1): number {
  const bar = song.bpm > 0 ? (4 * 60) / song.bpm : 2;
  if (sync && song.downbeats?.length) {
    const fits = song.downbeats.filter((d) => d <= song.length - seconds + 1e-6);
    const cur = fits.reduce((b, d, k) => (Math.abs(d - start) < Math.abs(fits[b] - start) ? k : b), 0);
    return fits[Math.min(fits.length - 1, Math.max(0, cur + dir))] ?? start;
  }
  return snapStart(song, start + dir * bar, seconds, false);
}

/** The waveform of the song with a lime window the width of the Reel: drag it to pick the part (mockup A6/B3). */
export function SectionPicker({ song, start, seconds, sync, playing, label, valueText, onChange }: Props) {
  const track = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const head = useRef<HTMLSpanElement>(null);
  const [w, setW] = useState(0);
  // While a finger is down the box follows it freely; on release it snaps and the real start is reported.
  const [drag, setDrag] = useState<number | null>(null);
  const g = useRef<{ x: number; s: number; id: number } | null>(null);
  const len = Math.max(1, song.length);
  const inner = Math.max(1, w - 2 * INSET);
  const shown = drag ?? start;
  const boxW = Math.max(24, (Math.min(seconds, len) / len) * inner);
  const boxX = INSET + Math.min(Math.max(0, shown / len) * inner, inner - boxW);

  useLayoutEffect(() => {
    const el = track.current;
    if (!el) return;
    const m = () => setW(el.clientWidth);
    m();
    const ro = new ResizeObserver(m);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // The waveform: one bar per 3 px, from the 480 peaks (mirrored about the middle).
  useEffect(() => {
    const c = cv.current;
    if (!c || !w) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const H = 56;
    c.width = Math.round(w * dpr);
    c.height = Math.round(H * dpr);
    const x = c.getContext('2d')!;
    x.scale(dpr, dpr);
    x.clearRect(0, 0, w, H);
    const pk = song.peaks;
    const n = Math.max(1, Math.floor((w - 2 * INSET) / 3));
    const col = getComputedStyle(c).getPropertyValue('--wave').trim() || '#6b6b72';
    x.fillStyle = col;
    for (let i = 0; i < n; i++) {
      const v = pk && pk.length ? pk[Math.min(pk.length - 1, Math.floor((i / n) * pk.length))] : 0.25;
      const h = Math.max(3, v * (H - 14));
      x.beginPath();
      x.roundRect(INSET + i * 3 + 0.5, (H - h) / 2, 2, h, 1);
      x.fill();
    }
  }, [song.peaks, w, song.id]);

  // The playhead: where the sound is inside the section, drawn from the audio clock.
  useEffect(() => {
    const el = head.current;
    if (!el) return;
    if (!playing) {
      el.style.opacity = '0';
      return;
    }
    let raf = 0;
    const tick = () => {
      const c = clock();
      if (c !== null) {
        const f = Math.min(1, Math.max(0, (c - start) / Math.max(0.1, seconds)));
        el.style.opacity = '1';
        el.style.transform = `translateX(${f * Math.max(0, boxW - 4)}px)`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, start, seconds, boxW]);

  const secAt = useCallback((clientX: number) => {
    const r = track.current!.getBoundingClientRect();
    return ((clientX - r.left - INSET) / inner) * len;
  }, [inner, len]);

  const down = (e: React.PointerEvent) => {
    e.stopPropagation();
    track.current?.setPointerCapture(e.pointerId);
    const s = secAt(e.clientX);
    // A tap outside the box centres it there; a press inside the box holds it where it is.
    const inside = s >= start && s <= start + seconds;
    const base = inside ? start : s - seconds / 2;
    g.current = { x: e.clientX, s: base, id: e.pointerId };
    setDrag(Math.min(Math.max(0, base), Math.max(0, len - seconds)));
  };
  const move = (e: React.PointerEvent) => {
    const k = g.current;
    if (!k) return;
    e.stopPropagation();
    const dx = e.clientX - k.x;
    setDrag(Math.min(Math.max(0, k.s + (dx / inner) * len), Math.max(0, len - seconds)));
  };
  const up = (e: React.PointerEvent) => {
    const k = g.current;
    if (!k) return;
    e.stopPropagation();
    g.current = null;
    const to = snapStart(song, drag ?? start, seconds, sync);
    setDrag(null);
    if (Math.abs(to - start) > 1e-6) (haptic(), onChange(to));
  };
  const key = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const to = barStep(song, start, seconds, sync, e.key === 'ArrowLeft' ? -1 : 1);
    if (Math.abs(to - start) > 1e-6) onChange(to);
  };

  return (
    <div className="mu-sec">
      <div
        className="mu-track"
        ref={track}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={Math.max(0, Math.round(len - seconds))}
        aria-valuenow={Math.round(shown)}
        aria-valuetext={valueText(shown)}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onKeyDown={key}
      >
        <canvas ref={cv} style={{ width: '100%', height: 56 }} aria-hidden />
        <div className={'mu-box' + (drag !== null ? ' drag' : '')} style={{ width: boxW, transform: `translateX(${boxX}px)` }} aria-hidden>
          <span className="mu-head" ref={head} />
        </div>
      </div>
    </div>
  );
}
