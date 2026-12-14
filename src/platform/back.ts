import { useEffect, useRef } from 'react';
import { App } from '@capacitor/app';

/**
 * Back, one level at a time. Anything that opens on top of a screen (Save sheet, dialogs, expanded panels) registers a
 * close handler with `useBack`; the newest closes first. Browser back (App.tsx) and the Android back button both use it.
 */
const stack: (() => void)[] = [];

/** Closes the newest open overlay. False when there is none. */
export function closeTopOverlay(): boolean {
  const top = stack.at(-1);
  top?.();
  return !!top;
}

/** While `active`, back calls `close` before it does anything else. Closing by other means just makes `active` false. */
export function useBack(active: boolean, close: () => void) {
  const latest = useRef(close);
  latest.current = close;
  useEffect(() => {
    if (!active) return;
    const entry = () => latest.current();
    stack.push(entry);
    return () => {
      const i = stack.indexOf(entry);
      if (i >= 0) stack.splice(i, 1);
    };
  }, [active]);
}

/**
 * The Android back button (the website build gets an inert stand-in for the plugin, see capacitor-app-web.ts).
 * An overlay closes first, then `leave` (true if it handled it); on Home the app goes to the background like any Android app.
 */
export function listenNativeBack(leave: () => boolean): () => void {
  const handle = App.addListener('backButton', () => {
    if (!closeTopOverlay() && !leave()) void App.minimizeApp();
  });
  return () => void handle.then((h) => h.remove());
}
