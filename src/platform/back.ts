import { useEffect, useRef } from 'react';
import { App } from '@capacitor/app';

/**
 * Back, one level at a time. Anything that opens on top of a screen (Save sheet, dialogs, expanded panels) registers
 * a close handler with `useBack`; the newest one closes first. Only when none is open does back leave the screen.
 * The website (browser back, see App.tsx) and the Android back button (below) both go through `closeTopOverlay`.
 */
const stack: { close: () => void }[] = [];

/** Closes the newest open overlay. False when there is none. */
export function closeTopOverlay(): boolean {
  const top = stack[stack.length - 1];
  if (!top) return false;
  top.close();
  return true;
}

/** While `active`, back calls `close` (before it does anything else). Closing by other means just makes `active` false. */
export function useBack(active: boolean, close: () => void) {
  const latest = useRef(close);
  latest.current = close;
  useEffect(() => {
    if (!active) return;
    const entry = { close: () => latest.current() };
    stack.push(entry);
    return () => void stack.splice(stack.indexOf(entry), 1);
  }, [active]);
}

/**
 * The Android back button (the website build gets an inert stand-in for the plugin, see capacitor-app-web.ts).
 * An overlay closes first; then `leave` runs (it returns true if it left the
 * editor); on Home the app goes to the background like any Android app. Returns the function that stops listening.
 */
export function listenNativeBack(leave: () => boolean): () => void {
  const onBack = () => {
    if (closeTopOverlay() || leave()) return;
    void App.minimizeApp();
  };
  const handle = App.addListener('backButton', onBack);
  return () => void handle.then((h) => h.remove());
}
