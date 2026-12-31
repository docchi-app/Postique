/*
 * Opening a template or a draft (C7): the tapped picture comes forward from its card, the page's header (Back works) and tools fade in round it, the
 * light goes round it from 0.4 s, and the editor arrives underneath it. Lives outside the app's React tree, so starting it draws nothing else again.
 *   const a = arrive(ratio, inset, label, shell);  // null: no picture was tapped
 *   await a.first;                          // the picture is on screen: heavy work may start
 *   await a.veiled; mount the editor; a.land();
 * cancelArrive() (Back, a failure) drops it at any moment.
 */
import { createRoot } from 'react-dom/client';
import { createPortal, flushSync } from 'react-dom';
import type { ReactNode } from 'react';
import { BrandLoader, MIN_SHOWN, SHOW_AFTER } from './loaders';
import { hold, reducedMotion } from '../ui/motion';
import './arrive.css';

const GLIDE = 360;
const VEIL = 200;
const OUT = 240;
const EASE = 'cubic-bezier(.3,.05,.1,1)';
type Box = { x: number; y: number; w: number };
/** ... and where its tools started. */
export type Place = Box & { tools?: number };
export type Arrival = { first: Promise<void>; veiled: Promise<void>; land: () => void };

/** The picture under the last tap. Cards, rows and lists need no change for it. A tap on a button with no picture of its own passes one to arrive(). */
let tapped: { at: number; el: Element | null } = { at: -1e9, el: null };
document.addEventListener(
  'click',
  (e) => {
    tapped = { at: performance.now(), el: e.target as Element | null };
    live?.tap(e.target as Node);
  },
  true,
);
const picture = (given?: HTMLCanvasElement | null) => {
  if (!given && performance.now() - tapped.at > 500) return null;
  const button = tapped.el?.closest('button');
  // A card not painted yet (`data-blank`) gives its ready-made picture, which lies under its canvas.
  const el = given ?? button?.querySelector<HTMLCanvasElement | HTMLImageElement>('canvas:not(.ghost):not([data-blank]), img:not(.poster)') ?? button?.querySelector<HTMLImageElement>('img.poster');
  // A canvas that has let its pixels go cannot be copied.
  if (!el || (el instanceof HTMLCanvasElement && (!el.width || !el.height))) return null;
  const r = el.getBoundingClientRect();
  if (r.width <= 24 || r.height <= 24) return null;
  // Scrolled out of sight: there is nothing to glide from, the cover fades in where it lands.
  const away = !!given && (r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth);
  return { el, r, away };
};

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, Math.max(0, ms)));
// Two frames: the second one starts after the first was drawn. The timer is for a page in the background, which gets no frames.
const drawn = () => Promise.race([new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))), wait(250)]);

/** Where the editor put its picture last time, per screen size and shape: the next glide goes straight there. */
const places = new Map<string, Place>();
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

let live: { end: () => void; tap: (on: Node) => void; used: boolean } | null = null;
export const cancelArrive = () => live?.end();
export const arriving = () => !!live;
/**
 * For Back: the template still comes forward and the person has not used the editor yet, so Back leaves. The cover lets taps through from land() on,
 * while it still fades: after the first one Back closes what is open, as always.
 */
export const covered = () => !!live && !live.used;

/** `ratio`: height ÷ width of the picture. `peek`: how much of the editor's picture one slide fills (1, or less where its neighbours show).
 *  `room`: a Creator post's own place, worked out the first time only (its tools differ from job to job, so `id` keeps the jobs apart).
 *  `slide1` draws a carousel's first slide, for a card that shows another one. With reduced motion there is no cover: the page fades in, then the editor. */
export function arrive(ratio: number, peek: number, label: string, shell: ReactNode, slide1?: (c: HTMLCanvasElement) => void, room?: { id: string; at: () => Place | null }, pic?: HTMLCanvasElement | null): Arrival | null {
  cancelArrive();
  const from = picture(pic);
  if (!from) return null;
  const t0 = performance.now();
  const still = reducedMotion();
  const key = [innerWidth, innerHeight, ratio, peek, room?.id].join();
  let at: Place = places.get(key) ?? room?.at() ?? guess(ratio, peek);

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
  host.className = still ? 'arv still' : 'arv';
  const veil = document.createElement('div');
  veil.className = 'arv-veil';
  const box = document.createElement('div');
  box.className = 'arv-at';
  const page = document.createElement('div');
  page.className = 'arv-page';
  if (at.tools) page.style.setProperty('--tools', at.tools + 'px');
  host.append(veil, page, box);
  document.body.append(host);
  const root = createRoot(box);
  const put = (el: HTMLSpanElement | null) => void (el && cover.parentNode !== el && el.append(cover));
  const draw = (done: boolean) =>
    flushSync(() =>
      root.render(
        <>
          <BrandLoader state="open" cover={<span ref={put} />} width={at.w} ratio={ratio} since={t0} done={done} label={label} />
          {createPortal(shell, page)}
        </>,
      ),
    );
  const place = () => {
    box.style.left = at.x + 'px';
    box.style.top = at.y + 'px';
    box.style.width = at.w + 'px';
  };
  let gliding: Animation | undefined;
  const glide = (a: Box, ms: number) => {
    if (still) return;
    // Only the glide: the fade out runs on the same element.
    gliding?.cancel();
    gliding = box.animate?.([{ transform: `translate(${a.x - at.x}px,${a.y - at.y}px) scale(${a.w / at.w})` }, { transform: 'none' }], { duration: ms, easing: EASE, fill: 'backwards' });
  };
  place();
  draw(false);
  if (!from.away) glide(start, GLIDE);
  else box.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: still ? 160 : VEIL, easing: 'ease-out' });
  veil.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: still ? 160 : VEIL, easing: 'ease-out' });
  if (!still) src.style.visibility = 'hidden';

  const me = {
    used: false,
    tap: (on: Node) => {
      if (host.classList.contains('landed') && !host.contains(on)) me.used = true;
    },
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
  // From the tap, not from land(): the editor's first picture and its idle work ask settled() while they mount.
  hold(new Promise<void>((r) => (release = r)));
  const fit = () => {
    // A carousel's canvas shows more than its slide (the neighbours, and a rim cut off by the box): the slide is as high as the box.
    const crop = document.querySelector('.v2-prev.crop');
    const r = (crop ?? document.querySelector('.preview-canvas'))?.getBoundingClientRect();
    if (r?.width) {
      const w = crop ? r.height / ratio : r.width * peek;
      const to: Place = { x: r.x + (r.width - w) / 2, y: r.y + (r.height - w * ratio) / 2, w, tools: document.querySelector('.v2-dock')?.getBoundingClientRect().top };
      places.set(key, to);
      // Reduced motion: nothing moves, the caption neither.
      if (still) return;
      if (Math.abs(to.x - at.x) + Math.abs(to.y - at.y) + Math.abs(to.w - at.w) > 1) {
        const now = box.getBoundingClientRect();
        at = to;
        place();
        draw(false);
        glide({ x: now.x, y: now.y, w: now.width }, Math.max(140, t0 + GLIDE - performance.now()));
      }
    }
  };
  const land = async () => {
    if (live !== me) return;
    host.classList.add('landed');
    page.inert = true;
    page.setAttribute('aria-hidden', 'true');
    // The editor settles its layout one step after it mounts: measured before that, the cover would shrink and grow again.
    await drawn();
    // No cover hides that step with reduced motion.
    if (still) await drawn();
    if (live !== me) return;
    fit();
    // A very slow phone may not have drawn it yet.
    void drawn().then(() => live === me && fit());
    if (!veil.animate) return me.end();
    // From here the browser runs the way out by itself, like a screen transition: timers and frames wait behind a slow phone's work, this does not.
    // It starts with the frame that has the editor in it.
    const t = performance.now() - t0;
    const lit = t > SHOW_AFTER;
    // Once the loader shows it stays 0.3 s; before that the light must not come on any more.
    if (!lit) draw(true);
    const delay = Math.max(30, still ? 0 : t0 + GLIDE - performance.now(), lit ? SHOW_AFTER + MIN_SHOWN - t : 0, ...(box.getAnimations?.().map((x) => x.effect!.getComputedTiming().endTime as number - ((x.currentTime as number) ?? 0)) ?? []));
    // The caption is gone when the page starts to go: the editor's own words (slide numbers) come through at the same place.
    const gone = Math.min(120, delay);
    // From what it shows now, held until then: one that has not come up yet stays away, it would only flash.
    for (const x of box.querySelectorAll('.bl-under')) x.animate([{ opacity: getComputedStyle(x).opacity }, { opacity: 0 }], { duration: gone, delay: delay - gone, easing: 'ease-out', fill: 'both' });
    for (const x of [veil, page, ...box.querySelectorAll('.bl-edge')]) x.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, delay, easing: 'ease-out', fill: 'forwards' });
    // The light goes with the page; the cover stays whole over the editor's own picture until the page is there, then it is taken away.
    const out = box.animate([{ opacity: 1 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], { duration: OUT, delay, fill: 'forwards' });
    await Promise.race([out.finished.catch(() => undefined), wait(delay + 1500)]);
    me.end();
  };
  const first = drawn();
  if (slide1 && !still && src.dataset.off)
    void first.then(() => {
      if (live !== me) return;
      const over = document.createElement('canvas');
      over.width = cover.width;
      over.height = cover.height;
      try {
        slide1(over);
      } catch (e) {
        return console.error(e);
      }
      cover.after(over);
      over.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: 'ease-out' });
    });
  return { first, veiled: wait(still ? 160 : VEIL), land: () => void land() };
}
