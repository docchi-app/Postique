/*
 * Opening a template or a draft (C7): the tapped picture comes forward from its card, the light goes round it from 0.4 s, and the editor arrives
 * underneath it. Lives outside the app's React tree, so starting it draws nothing else again.
 *   const a = arrive(ratio, inset, label);  // null: no picture was tapped
 *   await a.first;                          // the picture is on screen: heavy work may start
 *   await a.veiled; mount the editor; a.land();
 * cancelArrive() (Back, a failure) drops it at any moment.
 */
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { BrandLoader, MIN_SHOWN, SHOW_AFTER } from './loaders';
import { hold, reducedMotion } from '../ui/motion';
import './arrive.css';

const GLIDE = 360;
const VEIL = 200;
const EASE = 'cubic-bezier(.3,.05,.1,1)';
type Box = { x: number; y: number; w: number };
export type Arrival = { first: Promise<void>; veiled: Promise<void>; land: () => void };

/** The picture under the last tap. Cards, rows and lists need no change for it. */
let tapped: { at: number; el: Element | null } = { at: -1e9, el: null };
document.addEventListener('click', (e) => (tapped = { at: performance.now(), el: e.target as Element | null }), true);
const picture = () => {
  if (performance.now() - tapped.at > 500) return null;
  const el = tapped.el?.closest('button')?.querySelector<HTMLCanvasElement | HTMLImageElement>('canvas:not(.ghost), img');
  const r = el?.getBoundingClientRect();
  return el && r && r.width > 24 && r.height > 24 ? { el, r } : null;
};

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, Math.max(0, ms)));
// Two frames: the second one starts after the first was drawn. The timer is for a page in the background, which gets no frames.
const drawn = () => Promise.race([new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))), wait(250)]);

/** Where the editor put its picture last time, per screen size and shape: the next glide goes straight there. */
const places = new Map<string, Box>();
/** The first time: worked out from the editor's own rows (header, tools). The rest is made good while it glides. */
const guess = (ratio: number, peek: number): Box => {
  const room = innerHeight * 0.81;
  if (peek < 1) {
    const all = Math.min(innerWidth, (room - 242) / 1.077);
    const w = all * peek;
    return { x: (innerWidth - w) / 2, y: 51 + (all * 1.077 - w * ratio) / 2, w };
  }
  const w = Math.min(innerWidth - 24, (room - 272) / ratio);
  return { x: (innerWidth - w) / 2, y: 64, w };
};

let live: { end: () => void } | null = null;
export const cancelArrive = () => live?.end();
export const arriving = () => !!live;

/** `ratio`: height ÷ width of the picture. `peek`: how much of the editor's picture one slide fills (1, or less where its neighbours show). */
export function arrive(ratio: number, peek: number, label: string): Arrival | null {
  cancelArrive();
  const from = picture();
  if (!from) return null;
  const t0 = performance.now();
  const still = reducedMotion();
  const key = [innerWidth, innerHeight, ratio, peek].join();
  let at = places.get(key) ?? guess(ratio, peek);

  const cover = document.createElement('canvas');
  const src = from.el;
  const sw = src instanceof HTMLImageElement ? src.naturalWidth : src.width;
  const sh = src instanceof HTMLImageElement ? src.naturalHeight : src.height;
  // The middle of the card's picture in the shape it lands in.
  const cw = Math.min(sw, sh / ratio);
  cover.width = Math.max(1, Math.round(cw));
  cover.height = Math.max(1, Math.round(cw * ratio));
  cover.getContext('2d')?.drawImage(src, (sw - cw) / 2, (sh - cw * ratio) / 2, cw, cw * ratio, 0, 0, cover.width, cover.height);
  const fw = Math.min(from.r.width, from.r.height / ratio);
  const start: Box = { x: from.r.x + (from.r.width - fw) / 2, y: from.r.y + (from.r.height - fw * ratio) / 2, w: fw };

  const host = document.createElement('div');
  host.className = 'arv';
  const veil = document.createElement('div');
  veil.className = 'arv-veil';
  const box = document.createElement('div');
  box.className = 'arv-at';
  host.append(veil, box);
  document.body.append(host);
  const root = createRoot(box);
  const put = (el: HTMLSpanElement | null) => void (el && cover.parentNode !== el && el.append(cover));
  const draw = (done: boolean) =>
    flushSync(() => root.render(<BrandLoader state="open" cover={<span ref={put} />} width={at.w} ratio={ratio} since={t0} done={done} label={label} />));
  const place = () => {
    box.style.left = at.x + 'px';
    box.style.top = at.y + 'px';
    box.style.width = at.w + 'px';
  };
  const glide = (a: Box, ms: number) => {
    if (still) return;
    box.getAnimations?.().forEach((x) => x.cancel());
    box.animate?.([{ transform: `translate(${a.x - at.x}px,${a.y - at.y}px) scale(${a.w / at.w})` }, { transform: 'none' }], { duration: ms, easing: EASE, fill: 'backwards' });
  };
  place();
  draw(false);
  glide(start, GLIDE);
  veil.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: still ? 160 : VEIL, easing: 'ease-out' });
  if (still) box.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 160 });
  else src.style.visibility = 'hidden';

  const me = {
    end: () => {
      if (live !== me) return;
      live = null;
      src.style.visibility = '';
      root.unmount();
      host.remove();
      release();
    },
  };
  live = me;
  let release = () => {};
  const land = async () => {
    if (live !== me) return;
    host.classList.add('landed');
    // The editor's first picture waits for the cover to go, as it does for a screen transition.
    hold(new Promise<void>((r) => (release = r)));
    const r = document.querySelector('.preview-canvas')?.getBoundingClientRect();
    if (r?.width) {
      const w = r.width * peek;
      const to = { x: r.x + (r.width - w) / 2, y: r.y + (r.height - w * ratio) / 2, w };
      places.set(key, to);
      if (Math.abs(to.x - at.x) + Math.abs(to.y - at.y) + Math.abs(to.w - at.w) > 1) {
        const now = box.getBoundingClientRect();
        at = to;
        place();
        draw(false);
        glide({ x: now.x, y: now.y, w: now.width }, Math.max(180, t0 + GLIDE - performance.now()));
      }
    }
    await drawn();
    const t = performance.now() - t0;
    const lit = t > SHOW_AFTER;
    // Once the loader shows it stays 0.3 s.
    await wait(lit ? SHOW_AFTER + MIN_SHOWN - t : 0);
    if (live !== me) return;
    draw(true);
    veil.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease-out', fill: 'forwards' });
    await Promise.all([wait(t0 + GLIDE - performance.now()), wait(lit ? 400 : 60), ...(box.getAnimations?.().map((a) => a.finished.catch(() => undefined)) ?? [])]);
    if (live !== me) return;
    if (!veil.animate) return me.end();
    box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' });
    await wait(160);
    me.end();
  };
  return { first: drawn(), veiled: wait(still ? 160 : VEIL), land: () => void land() };
}
