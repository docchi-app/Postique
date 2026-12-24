import { useEffect, useRef } from 'react';
import { App } from '@capacitor/app';
import { covered } from '../brand/arrive';
import { skipOpening } from '../brand/opening';

/**
 * Back, one level at a time. Anything that opens on top of a screen (Save sheet, dialogs, expanded panels) registers a
 * close handler with `useBack`; the newest closes first. Browser back (App.tsx) and the Android back button both use it.
 */
const stack: (() => void)[] = [];
let changed: (opened: boolean) => void = () => {};
/** Entries that are a whole page (Settings), not something open on top of one. */
const pages = new WeakSet<() => void>();

/** Closes the newest open overlay. False when there is none, or while a template still opens and nothing in the editor was tapped yet: its tools are under the cover then, and Back means leave. */
export function closeTopOverlay(): boolean {
  if (covered()) return false;
  const top = stack.at(-1);
  top?.();
  return !!top;
}

/** Closes the newest open sheet or dialog on top of the newest page. False when nothing is on top of it. */
export function closeSheetOnPage(): boolean {
  const top = stack.at(-1);
  return !!top && !pages.has(top) && closeTopOverlay();
}

/** While `active`, back calls `close` before it does anything else. Closing by other means just makes `active` false. */
export function useBack(active: boolean, close: () => void, page = false) {
  const latest = useRef(close);
  latest.current = close;
  useEffect(() => {
    if (!active) return;
    const entry = () => latest.current();
    if (page) pages.add(entry);
    stack.push(entry);
    changed(true);
    return () => {
      const i = stack.indexOf(entry);
      if (i >= 0) stack.splice(i, 1);
      changed(false);
    };
  }, [active]);
}

/**
 * The browser's Back on Home, Templates and Music: with nothing underneath it would leave the site, so while something is
 * open there a history entry ({guard: true}) sits on top for Back to take. Closed any other way, the entry is stepped off.
 * The editor and Settings have entries of their own (App.tsx). `pop` is true when the popstate was the guard's.
 */
export function guardOverlays(atHome: () => boolean, state: () => object) {
  let pushed = false;
  let leaving = false; // our own history.back() is on its way
  let queued = false;
  const push = () => {
    if (!history.state?.guard) history.pushState({ ...state(), guard: true }, '');
    pushed = true;
  };
  const settle = (opened: boolean) => {
    if (leaving || !atHome()) return;
    // Only an overlay that opens asks for an entry: one on its way out with the editor must not.
    if (opened && stack.length) push();
    else if (!stack.length && history.state?.guard) {
      leaving = true;
      history.back();
    }
  };
  let opened = false;
  // After the whole commit: one overlay often replaces another in the same one.
  changed = (o) => {
    // Asked now, not in the timer: the editor's own sheet does not count when the person leaves in the same moment.
    opened ||= o && atHome();
    if (queued) return;
    queued = true;
    setTimeout(() => {
      const was = opened;
      queued = opened = false;
      settle(was);
    });
  };
  return {
    pop(): boolean {
      if (leaving) {
        leaving = pushed = false;
        settle(true); // something opened while we were stepping off
        return true;
      }
      if (!pushed || history.state?.guard || !atHome()) return false;
      pushed = false;
      if (!closeTopOverlay()) return false;
      // Another one under it gets the entry back.
      setTimeout(() => stack.length && atHome() && push());
      return true;
    },
    stop: () => void (changed = () => {}),
  };
}

/**
 * The Android back button (the website build gets an inert stand-in for the plugin, see capacitor-app-web.ts).
 * The opening is cut short like a tap does (a second press leaves the app as always). Then: an overlay closes first, then `leave` (true if it handled it); on Home the app goes to the background like any Android app.
 */
export function listenNativeBack(leave: () => boolean): () => void {
  const handle = App.addListener('backButton', () => {
    if (!skipOpening() && !closeTopOverlay() && !leave()) void App.minimizeApp();
  });
  return () => void handle.then((h) => h.remove());
}
