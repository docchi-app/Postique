import { useLayoutEffect } from 'react';

/*
 * One lock for every overlay (sheets, dialogs, menus, full-screen pages). While at least one overlay holds it, the page behind cannot scroll:
 * no scroll chaining from an inner scroller, no rubber-banding of the page, no drag on the dimmed backdrop moving it.
 *
 * How: the body becomes `position: fixed` at `top: -scrollY` (the page looks exactly as it did), which works in Chrome / Android WebView and iOS Safari
 * (plain `overflow: hidden` on body is ignored by older iOS Safari). When the last overlay closes, the styles go back and the scroll position is restored.
 * Held by a counter, so nested overlays (Settings over the editor, a Confirm over Settings) lock once and unlock once.
 *
 * It is a layout effect on purpose: when a screen swaps (the editor closes and Home is drawn again), the unlock runs in the commit before App's own
 * "come back to where you were" scroll, which therefore has the last word.
 */
let holders = 0;
let saved: { y: number; style: Record<string, string> } | null = null;
const PROPS = ['position', 'top', 'left', 'right', 'width', 'overflow', 'paddingRight'] as const;

function lock() {
  if (holders++) return;
  const b = document.body;
  const root = document.documentElement;
  const y = window.scrollY;
  // A desktop scrollbar would vanish with the lock and shift the layout: keep its track while the page is held.
  const bar = window.innerWidth - root.clientWidth;
  saved = { y, style: Object.fromEntries(PROPS.map((p) => [p, b.style[p]])) };
  Object.assign(b.style, { position: 'fixed', top: `-${y}px`, left: '0', right: '0', width: '100%', overflow: 'hidden' });
  if (bar > 0) b.style.paddingRight = `${bar}px`;
}

function unlock() {
  if (--holders > 0 || !saved) return;
  const { y, style } = saved;
  saved = null;
  Object.assign(document.body.style, style);
  if (y > 0) window.scrollTo(0, y);
}

/** While `active`, the page behind this overlay is held still. */
export function useScrollLock(active = true) {
  useLayoutEffect(() => {
    if (!active) return;
    lock();
    return unlock;
  }, [active]);
}
