import { useEffect, useRef, type CSSProperties } from 'react';
import { WINDOWS, ONE_SIDED, compose, frames, washAlpha, zoomScale, type Active, type Concrete } from '../../engine/beat/transitions';
import type { TransitionId } from '../../engine/beat/types';
import { reducedMotion, haptic } from '../motion';
import type { ReelStrings } from './strings';
import { TRANSITION_ORDER } from './strings';

type Props = {
  value: TransitionId;
  onChange: (v: TransitionId) => void;
  s: ReelStrings;
};

/** The loop each tile plays, in seconds, with the cut (the beat) in the middle. */
const LOOP = 1.1;
const CUT_AT = LOOP / 2;
/** Tile canvas: 72 × 96 points (the tile), drawn at up to 2× the screen's pixel ratio. */
const TW = 72;
const TH = 96;
/** What Auto cycles through on its tile. */
const AUTO_CYCLE: Concrete[] = ['flash', 'slide', 'zoom', 'whip', 'glitch', 'fade'];

/** Two sample frames, made once: a warm one and a cool one, so every effect shows on something that has a shape. */
function sampleFrames(w: number, h: number): [HTMLCanvasElement, HTMLCanvasElement] {
  const mk = (c0: string, c1: string, shape: (g: CanvasRenderingContext2D) => void) => {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const g = cv.getContext('2d')!;
    const grad = g.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, c0);
    grad.addColorStop(1, c1);
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    shape(g);
    return cv;
  };
  return [
    mk('#ff8a5c', '#7a2e4d', (g) => {
      g.fillStyle = 'rgba(255,255,255,0.9)';
      g.beginPath();
      g.arc(w * 0.5, h * 0.42, w * 0.22, 0, Math.PI * 2);
      g.fill();
      g.fillRect(w * 0.12, h * 0.78, w * 0.76, h * 0.07);
    }),
    mk('#3cc8ff', '#16305e', (g) => {
      g.fillStyle = 'rgba(255,255,255,0.9)';
      g.beginPath();
      g.moveTo(w * 0.5, h * 0.2);
      g.lineTo(w * 0.74, h * 0.45);
      g.lineTo(w * 0.5, h * 0.7);
      g.lineTo(w * 0.26, h * 0.45);
      g.fill();
      g.fillRect(w * 0.12, h * 0.78, w * 0.4, h * 0.07);
    }),
  ];
}

/** Paints one tile at `tau` seconds into its loop. */
function paint(g: CanvasRenderingContext2D, w: number, h: number, kind: Concrete, tau: number, A: HTMLCanvasElement, B: HTMLCanvasElement, seed: number) {
  const f = tau * 30;
  const cut = CUT_AT * 30;
  const dt = f - cut;
  const win = WINDOWS[kind];
  const pre = frames(win.pre);
  const post = frames(win.post);
  const plain = dt < 0 ? A : B;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = '#000';
  g.fillRect(0, 0, w, h);
  const act: Active = { type: kind, cut: 1, at: cut, dt, pre, post };
  const inWin = kind !== 'cut' && dt >= -pre && dt < post;
  if (!inWin) {
    g.drawImage(plain, 0, 0, w, h);
  } else if (ONE_SIDED.has(kind)) {
    if (kind === 'zoom') {
      g.save();
      const z = zoomScale(act);
      g.translate(w / 2, h / 2);
      g.scale(z, z);
      g.translate(-w / 2, -h / 2);
      g.drawImage(plain, 0, 0, w, h);
      g.restore();
    } else g.drawImage(plain, 0, 0, w, h);
    const a = washAlpha(act);
    if (a > 0.001) {
      g.fillStyle = `rgba(255,255,255,${a})`;
      g.fillRect(0, 0, w, h);
    }
  } else {
    compose(g, w, h, act, A, B, seed);
  }
  // A lime dot lights on the beat and fades.
  const since = Math.max(0, tau - CUT_AT);
  const lit = tau >= CUT_AT ? Math.max(0, 1 - since / 0.3) : 0;
  g.fillStyle = `rgba(215,255,61,${0.35 + 0.65 * lit})`;
  g.beginPath();
  g.arc(w - 9, 9, 3.5 + 1.5 * lit, 0, Math.PI * 2);
  g.fill();
}

/**
 * The Transitions row of the Look panel: a sideways scroller of 8 tiles (72 × 96), each playing its effect on two sample frames in a 1.1 s
 * loop with a lime dot on the beat, a 2 px lime ring on the chosen one, and a line under the row about it.
 * One rAF loop draws all tiles, only while the row is on screen (and the page is visible); reduced motion shows each tile's peak frame.
 */
export function TransitionRow({ value, onChange, s }: Props) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(TW * dpr);
    const h = Math.round(TH * dpr);
    const [A, B] = sampleFrames(w, h);
    const cvs = [...el.querySelectorAll<HTMLCanvasElement>('canvas[data-tr]')];
    for (const c of cvs) {
      c.width = w;
      c.height = h;
    }
    const still = reducedMotion();
    let raf = 0;
    let visible = true;
    const t0 = performance.now();
    const frame = (now: number) => {
      raf = 0;
      if (!visible || document.hidden) return;
      // A frame's time can be a hair before the effect started (rAF stamps the frame start).
      const el0 = Math.max(0, (now - t0) / 1000);
      const loop = Math.floor(el0 / LOOP);
      const tau = still ? CUT_AT : el0 % LOOP;
      for (const c of cvs) {
        const id = c.dataset.tr as TransitionId;
        const kind: Concrete = id === 'auto' ? AUTO_CYCLE[loop % AUTO_CYCLE.length] : id;
        paint(c.getContext('2d')!, w, h, kind, tau, A, B, loop + 11);
      }
      if (!still) raf = requestAnimationFrame(frame);
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    // Without IntersectionObserver (an old WebView) the tiles simply keep playing while the panel is mounted.
    const io =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(
            (es) => {
              visible = es.some((e) => e.isIntersecting);
              if (visible) kick();
            },
            { threshold: 0.01 },
          );
    io?.observe(el);
    document.addEventListener('visibilitychange', kick);
    kick();
    return () => {
      cancelAnimationFrame(raf);
      io?.disconnect();
      document.removeEventListener('visibilitychange', kick);
      for (const c of cvs) c.width = c.height = 0;
    };
  }, []);
  return (
    <div className="rl-tr" ref={root}>
      <div className="rl-h">
        <b>{s.transitions}</b>
        <span>{s.transitionsNote}</span>
      </div>
      <div className="rl-tiles" role="radiogroup" aria-label={s.transitions}>
        {TRANSITION_ORDER.map((id, i) => (
          <button key={id} role="radio" aria-checked={value === id} className={'rl-tile' + (value === id ? ' on' : '')} style={{ '--i': i } as CSSProperties} onClick={() => value !== id && (haptic(), onChange(id))}>
            <span className="rl-th">
              <canvas data-tr={id} aria-hidden />
            </span>
            <span className="rl-tl">{s.tr[id]}</span>
          </button>
        ))}
      </div>
      <p className="rl-hint" aria-live="polite">
        {s.hint[value]}
      </p>
    </div>
  );
}
