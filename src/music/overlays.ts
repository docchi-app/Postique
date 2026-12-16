import { useEffect, useRef } from 'react';

/**
 * The sheets and dialogs of the Music screens, by themselves (the song sheet, Add music, a My song's menu and remove dialog). The browser's Back
 * while one is open closes it and keeps the Music entry (App.tsx): it must not touch an overlay of the editor that is still on its way out.
 * (They also register with platform/back.ts, which is what the Android button uses.)
 */
const stack: (() => void)[] = [];

/** Closes the newest Music overlay. False when there is none. */
export function closeMusicOverlay(): boolean {
  const top = stack.at(-1);
  top?.();
  return !!top;
}

export function useMusicOverlay(active: boolean, close: () => void) {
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
