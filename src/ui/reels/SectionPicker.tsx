import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { clock, state as playerState } from '../../music/player';
import type { Song } from '../../music/types';
import { lastAtOrBefore } from '../../engine/beat/clock';
import { endFills } from '../../engine/beat/plan';
import { FPS } from '../../engine/beat/types';
import { rollList } from '../../engine/trans/schedule';
import { MIN_CONF } from '../../music/hits';
import { haptic, reducedMotion } from '../motion';

type Props = {
  song: Song;
  /** Section start in the song, seconds. */
  start: number;
  /** How long the section is (the plan's seconds): the width of the window box. */
  seconds: number;
  sync: boolean;
  /** The Reel is playing with sound: the playhead shows where it is inside the box. */
  playing: boolean;
  /** The fill strips: drawn, dimmed (Calm ignores rolls) or not at all (a Creator clip has no rolls). */
  fills?: 'on' | 'dim' | 'off';
  label: string;
  valueText: (s: number) => string;
  onChange: (start: number) => void;
};

const INSET = 2;
const SNAP_STEP = 0.1;
const PULSE_S = 0.12;
const H = 56;

/** The nearest start where the whole section fits: a downbeat with sync on, else a multiple of 0.1 s. */
export function snapStart(song: Song, want: number, seconds: number, sync: boolean): number {
  const max = Math.max(0, song.length - seconds);
  const clamped = Math.min(Math.max(0, want), max);
  if (sync && song.downbeats?.length) {
    const fits = song.downbeats.filter((d) => d <= max + 1e-6);
    if (fits.length) return fits.reduce((b, d) => (Math.abs(d - clamped) < Math.abs(b - clamped) ? d : b), fits[0]);
  }
  return Math.min(max, Math.round(clamped / SNAP_STEP) * SNAP_STEP);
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
export function SectionPicker({ song, start, seconds, sync, playing, fills = 'on', label, valueText, onChange }: Props) {
  const track = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const head = useRef<HTMLSpanElement>(null);
  const pulse = useRef<HTMLSpanElement>(null);
  const [w, setW] = useState(0);
  // While a finger is down the box follows it freely; on release it snaps and the real start is reported.
  const [drag, setDrag] = useState<number | null>(null);
  const g = useRef<{ x: number; s: number } | null>(null);
  const len = Math.max(1, song.length);
  const inner = Math.max(1, w - 2 * INSET);
  // Fill strips (D-091): where the changes really speed up: the roll spans of the whole song, plus a fill span only when it sits in the last 1.5 s of the picked section with 3+ hits (D-089, the plan's own rule).
  const strips = useMemo(() => {
    const hits = song.hits;
    const clear = !!song.beats?.length && song.bpm > 0 && !(typeof song.conf === 'number' && song.conf < MIN_CONF);
    if (fills === 'off' || !clear || !hits?.length) return [];
    const ends = endFills(hits, 0, (start + seconds) * FPS);
    const list = [...hits.filter((h) => h.kind === 'roll'), ...ends].map((h) => ({ t: h.t, kind: 'roll' }));
    return rollList(list, 60 / song.bpm).map((r) => ({ from: r.from, to: r.to }));
  }, [song.hits, song.beats, song.bpm, song.conf, fills, start, seconds]);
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

  // The three theme colours, read once per width / song (not on every drag move: getComputedStyle after the box transform forces a style recalc).
  const cols = useRef({ wave: '#6e6e76', tick: 'rgba(255,255,255,0.5)', on: '#d7ff3d' });
  useEffect(() => {
    const c = cv.current;
    if (!c) return;
    const cs = getComputedStyle(c);
    const css = (k: string, d: string) => cs.getPropertyValue(k).trim() || d;
    cols.current = { wave: css('--wave', '#6b6b72'), tick: css('--tick', 'rgba(255,255,255,0.5)'), on: css('--tick-on', '#d7ff3d') };
  }, [w, song.id]);

  // The waveform (one bar per 3 px, from the 480 peaks) and the beat ticks. Redrawn when the box moves (a few hundred rects at most).
  // The whole song: a small tick at every beat, a tall one at every downbeat. Inside the box lime, outside a neutral white.
  useEffect(() => {
    const c = cv.current;
    if (!c || !w) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(H * dpr)) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(H * dpr);
    }
    const x = c.getContext('2d')!;
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.clearRect(0, 0, w, H);
    const pk = song.peaks;
    const n = Math.max(1, Math.floor((w - 2 * INSET) / 3));
    const col = cols.current;
    x.fillStyle = col.wave;
    x.beginPath();
    for (let i = 0; i < n; i++) {
      const v = pk && pk.length ? pk[Math.min(pk.length - 1, Math.floor((i / n) * pk.length))] : 0.25;
      const h = Math.max(3, v * (H - 14));
      x.roundRect(INSET + i * 3 + 0.5, (H - h) / 2, 2, h, 1);
    }
    x.fill();
    const bt = song.beats;
    const db = song.downbeats;
    if (!bt?.length) return;
    const px = inner / len; // pixels per second
    const at = (t: number) => Math.round(INSET + t * px) + 0.5;
    const bars = db ?? [];
    // The box's 2 px border: outside ticks keep a pixel clear of it, lime ticks live strictly inside it (a tick on the first pixels is drawn just inside, rounding never lets one poke out).
    const bl = Math.floor(boxX);
    const br = Math.ceil(boxX + boxW);
    const L = Math.ceil(boxX) + INSET;
    const R = Math.floor(boxX + boxW) - INSET;
    // Thinning: ticks never closer than 2 px. Off-beat small ticks go first (all of them), then downbeats by powers of two; downbeats are never dropped before the small ticks.
    const beatGap = bt.length > 1 ? (bt[bt.length - 1] - bt[0]) / (bt.length - 1) : 0;
    const showSmall = beatGap * px >= 2;
    const barGap = bars.length > 1 ? (bars[bars.length - 1] - bars[0]) / (bars.length - 1) : 0;
    let k = 1;
    while (barGap > 0 && barGap * px * k < 2 && k < 256) k *= 2;
    const bset = new Set(bars.map((d) => Math.round(d * 100)));
    const mark = (t: number, tall: boolean) => {
      const x0 = at(t) - 0.5;
      const w1 = tall ? 1.5 : 1;
      const inBox = x0 >= bl && x0 + w1 <= br;
      if (inBox) {
        const xi = Math.max(x0, L);
        if (xi + w1 > R) return;
        x.fillStyle = col.on;
        x.fillRect(xi, tall ? H - 14 : H - 8, w1, tall ? 10 : 4);
      } else {
        if (x0 + w1 > bl - 1 && x0 < br + 1) return; // never on or against the border
        x.fillStyle = col.tick;
        x.fillRect(x0, tall ? H - 14 : H - 8, w1, tall ? 10 : 4);
      }
    };
    if (showSmall) for (const b of bt) if (!bset.has(Math.round(b * 100))) mark(b, false);
    bars.forEach((d, i) => {
      if (i % k === 0) mark(d, true);
    });
  }, [song.peaks, song.beats, song.downbeats, w, song.id, boxX, boxW, inner, len]);

  // The playhead: where the sound is inside the section, drawn from the audio clock.
  useEffect(() => {
    const el = head.current;
    const pu = pulse.current;
    if (!el) return;
    if (pu) pu.style.opacity = '0';
    if (!playing) {
      el.style.opacity = '0';
      return;
    }
    const bt = song.beats ?? [];
    const db = song.downbeats ?? [];
    const calm = reducedMotion();
    let raf = 0;
    let last = '';
    const tick = () => {
      // Only while this song is what plays on the stage (the clock is global).
      const c = playerState().id === song.id ? clock() : null;
      if (c === null) {
        el.style.opacity = '0';
        if (pu) (pu.style.opacity = last = '0');
      } else {
        const f = Math.min(1, Math.max(0, (c - start) / Math.max(0.1, seconds)));
        el.style.opacity = '1';
        el.style.transform = `translateX(${f * Math.max(0, boxW - 4)}px)`;
        if (pu) {
          // A flash on every beat (downbeat stronger), from the audio clock; with reduced motion the same flash, without the fade.
          const i = lastAtOrBefore(bt, c);
          let o = 0;
          if (i >= 0 && c - bt[i] < PULSE_S) {
            const j = lastAtOrBefore(db, bt[i] + 0.02);
            const strong = j >= 0 && Math.abs(db[j] - bt[i]) < 0.02;
            o = (strong ? 1 : 0.5) * (calm ? 1 : 1 - (c - bt[i]) / PULSE_S);
          }
          const v = String(o);
          if (v !== last) (pu.style.opacity = last = v);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, start, seconds, boxW, song.id, song.beats, song.downbeats]);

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
    g.current = { x: e.clientX, s: base };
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
        <canvas ref={cv} style={{ width: '100%', height: H }} aria-hidden />
        {strips.map((r, i) => {
          const px = inner / len;
          const wd = Math.max(2, (r.to - r.from) * px);
          const x0 = INSET + r.from * px - (wd - (r.to - r.from) * px) / 2;
          return <i key={i} className={'mu-fill' + (fills === 'dim' ? ' dim' : '')} data-from={r.from.toFixed(3)} data-to={r.to.toFixed(3)} style={{ left: x0, width: wd }} aria-hidden />;
        })}
        <div className={'mu-box' + (drag !== null ? ' drag' : '')} style={{ width: boxW, transform: `translateX(${boxX}px)` }} aria-hidden>
          <span className="mu-pulse" ref={pulse} />
          <span className="mu-head" ref={head} />
        </div>
      </div>
    </div>
  );
}
