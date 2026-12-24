import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

export const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

type VTDocument = Document & { startViewTransition?: (cb: () => void) => { finished: Promise<unknown>; ready: Promise<unknown>; updateCallbackDone: Promise<unknown> } };

let running: Promise<unknown> | null = null;

/** Resolves when no screen transition is running (at once if none is). A preview waits on this before its intro plays. */
export const settled = (): Promise<void> => (running ?? Promise.resolve()).then(() => undefined);

/** A move that is not a view transition (a template's cover coming forward) holds the preview's intro back the same way. */
export function hold(p: Promise<void>) {
  running = p;
  void p.then(() => {
    if (running === p) running = null;
  });
}

/** Runs a state change as an animated view transition where the browser supports it. */
export function transition(change: () => void) {
  const d = document as VTDocument;
  if (!d.startViewTransition || reducedMotion()) {
    change();
    return;
  }
  const vt = d.startViewTransition(() => flushSync(change));
  // A newer transition skips the running one: its promises reject with AbortError, which is fine (the change itself still ran).
  vt.ready.catch(() => undefined);
  vt.updateCallbackDone.catch(() => undefined);
  const done = vt.finished.catch(() => undefined);
  running = done;
  void done.then(() => {
    if (running === done) running = null;
  });
}

/** A tiny tap feel on Android phones. */
export function haptic() {
  try {
    navigator.vibrate?.(8);
  } catch {
    /* not supported */
  }
}

/** Follows a target number smoothly (ease-out), for progress bars that never jump. */
export function useEased(target: number, speed = 7) {
  const [v, setV] = useState(target);
  const cur = useRef(target);
  useEffect(() => {
    let raf = 0;
    let last = -1;
    const tick = (now: number) => {
      // Frame times can be slightly older than when this effect started, so never go backwards.
      const dt = last < 0 ? 1 / 60 : Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      cur.current += (target - cur.current) * (1 - Math.exp(-dt * speed));
      if (Math.abs(target - cur.current) < 0.001) cur.current = target;
      setV(cur.current);
      if (cur.current !== target) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, speed]);
  return v;
}
