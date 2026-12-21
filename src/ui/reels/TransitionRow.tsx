import { useEffect, useRef, type CSSProperties } from 'react';
import { ONE_SIDED, compose, washAlpha, zoomScale, type Active, type Concrete } from '../../engine/beat/transitions';
import { lengthOf } from '../../engine/trans/length';
import type { Strength } from '../../engine/trans/types';
import { cover } from '../../engine/draw';
import type { Img } from '../../engine/types';
import type { TransitionId } from '../../engine/beat/types';
import { reducedMotion, haptic } from '../motion';
import type { ReelStrings } from './strings';
import { TRANSITION_ORDER } from './strings';

type Props = {
  value: TransitionId;
  onChange: (v: TransitionId) => void;
  s: ReelStrings;
  /** The draft's photos in order (samples until the person adds some): the first two are what the tiles play on. */
  photos: Img[];
  /** The Motion row's choice: the tiles play with that strength's window lengths (a 120 BPM beat), so a tile shows what the Reel will do. */
  motion?: Strength;
};

/** The loop each tile plays, in seconds, with the cut (the beat) in the middle. */
const LOOP = 1.1;
const CUT_AT = LOOP / 2;
/** Tile canvas: 72 × 96 points (the tile), drawn at up to 2× the screen's pixel ratio. */
const TW = 72;
const TH = 96;
/** The beat a tile pretends to have, in frames (120 BPM). The window lengths come from the same table as the Reel's (engine/trans/length.ts). */
const TILE_BEAT = 15;
/** What Auto cycles through on its tile, per strength (the Reel's Auto pools, shortened). */
const AUTO_CYCLE: Record<Strength, Concrete[]> = {
  calm: ['fade', 'slide', 'fade', 'slide'],
  lively: ['slide', 'zoom', 'fade', 'whip', 'zoom'],
  bold: ['whip', 'zoom', 'glitch', 'flash', 'whip', 'zoom'],
};

/**
 * The two photos every tile plays on, made once per photo pair at tile size: the draft's own first two (a lone photo is mirrored for the second),
 * or, with none yet, a warm and a cool gradient. Cached bitmaps: a tile never touches a template render.
 */
function tileFrames(photos: Img[], w: number, h: number): [HTMLCanvasElement, HTMLCanvasElement] {
  const mk = (draw: (g: CanvasRenderingContext2D) => void) => {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const g = cv.getContext('2d')!;
    g.fillStyle = '#000';
    g.fillRect(0, 0, w, h);
    draw(g);
    return cv;
  };
  const grad = (c0: string, c1: string) => (g: CanvasRenderingContext2D) => {
    const gr = g.createLinearGradient(0, 0, w, h);
    gr.addColorStop(0, c0);
    gr.addColorStop(1, c1);
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  };
  const [p0, p1] = photos;
  if (!p0) return [mk(grad('#ff8a5c', '#7a2e4d')), mk(grad('#3cc8ff', '#16305e'))];
  const A = mk((g) => cover(g, p0, 0, 0, w, h, 1.05));
  const B = p1
    ? mk((g) => cover(g, p1, 0, 0, w, h, 1.05))
    : mk((g) => {
        g.translate(w, 0);
        g.scale(-1, 1);
        g.drawImage(A, 0, 0);
      });
  return [A, B];
}

/** Paints one tile at `tau` seconds into its loop. */
function paint(g: CanvasRenderingContext2D, w: number, h: number, kind: Concrete, tau: number, A: HTMLCanvasElement, B: HTMLCanvasElement, seed: number, strength: Strength) {
  // A is the photo going out, B the one coming in.
  const f = tau * 30;
  const cut = CUT_AT * 30;
  const dt = f - cut;
  const { len: pre, tail: post } = lengthOf(kind, strength, TILE_BEAT);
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
  // The beat dot, as in the mockup: lime for a moment around the cut, a quiet white otherwise.
  const on = Math.abs(dt) < 0.06 * 30;
  const k = w / 60;
  g.fillStyle = on ? '#d7ff3d' : 'rgba(255,255,255,0.55)';
  g.beginPath();
  g.arc(w / 2, h - 7 * k, (on ? 3.2 : 2.2) * k, 0, Math.PI * 2);
  g.fill();
}

/**
 * The Transitions row of the Look panel: a sideways scroller of 8 tiles (72 × 96), each playing its effect on two sample frames in a 1.1 s
 * loop with a lime dot on the beat, a 2 px lime ring on the chosen one, and a line under the row about it.
 * One rAF loop draws all tiles, only while the row is on screen (and the page is visible); reduced motion shows each tile's peak frame.
 */
export function TransitionRow({ value, onChange, s, photos, motion = 'lively' }: Props) {
  const root = useRef<HTMLDivElement>(null);
  // The first two photos that are there (not an empty spot); the effect below re-makes the tile frames only when these change.
  const pa = photos[0];
  const pb = photos[1];
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(TW * dpr);
    const h = Math.round(TH * dpr);
    const [A, B] = tileFrames([pa, pb].filter(Boolean), w, h);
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
        const cyc = AUTO_CYCLE[motion];
        const kind: Concrete = id === 'auto' ? cyc[loop % cyc.length] : id;
        // Each loop swaps the two photos, so the cut is never a jump back to the first one.
        const odd = loop % 2 === 1;
        paint(c.getContext('2d')!, w, h, kind, tau, odd ? B : A, odd ? A : B, loop + 11, motion);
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
  }, [pa?.el, pb?.el, motion]); // eslint-disable-line react-hooks/exhaustive-deps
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
