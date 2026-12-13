import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

export const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

type VTDocument = Document & { startViewTransition?: (cb: () => void) => unknown };

/** Runs a state change as an animated view transition where the browser supports it. */
export function transition(change: () => void) {
  const d = document as VTDocument;
  if (!d.startViewTransition || reducedMotion()) {
    change();
    return;
  }
  d.startViewTransition(() => flushSync(change));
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
