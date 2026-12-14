/* The frame-time strip: one bar per frame along the bottom edge, for screen recordings. Green on time, amber late, red a stall. */
import { getRefresh, setStripHook } from './jank';

let strip: HTMLCanvasElement | null = null;
let bars: number[] = [];

export function show(on: boolean) {
  if (on && !strip) {
    strip = document.createElement('canvas');
    const dpr = window.devicePixelRatio || 1;
    strip.width = Math.round(window.innerWidth * dpr);
    strip.height = Math.round(28 * dpr);
    Object.assign(strip.style, { position: 'fixed', left: '0', bottom: '0', width: '100%', height: '28px', zIndex: '99999', pointerEvents: 'none', background: 'rgba(0,0,0,.55)' });
    document.body.appendChild(strip);
    bars = [];
    setStripHook(draw);
  } else if (!on && strip) {
    strip.remove();
    strip = null;
    setStripHook(null);
  }
}

function draw(dt: number) {
  const s = strip;
  const g = s?.getContext('2d');
  if (!s || !g) return;
  const dpr = window.devicePixelRatio || 1;
  const w = 3 * dpr;
  bars.push(dt);
  const n = Math.floor(s.width / w);
  if (bars.length > n) bars.splice(0, bars.length - n);
  g.clearRect(0, 0, s.width, s.height);
  const late = 1.5 * getRefresh();
  // Full height is 100 ms.
  bars.forEach((d, i) => {
    g.fillStyle = d > 50 ? '#ff4d4d' : d > late ? '#ffb020' : '#3ddc84';
    const h = Math.max(2 * dpr, Math.min(1, d / 100) * s.height);
    g.fillRect(i * w, s.height - h, w - dpr, h);
  });
}
