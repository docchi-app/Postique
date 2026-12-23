/*
 * The box round the selected words and the lines they snap to (basic-editing spec, slice 3a). While a finger drags, the place
 * lives in a small store: only this box and the picture follow it, and the draft changes once, on release.
 */
import { useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import type { Box, SnapLine } from '../engine/placed';

/** The words under the finger now: their box and snap lines, in design units. */
export type LiveWords = { box: Box; lines: SnapLine[] };

export function makeWordStore() {
  let now: LiveWords | null = null;
  const subs = new Set<() => void>();
  return {
    get: () => now,
    set: (v: LiveWords | null) => {
      now = v;
      subs.forEach((f) => f());
    },
    on: (f: () => void) => {
      subs.add(f);
      return () => void subs.delete(f);
    },
  };
}
export type WordStore = ReturnType<typeof makeWordStore>;

/** `box`: the selected words at rest (none: nothing is selected). `at`: a box in design units as a rectangle on the preview. */
export function WordBox({ store, box, at, children }: { store: WordStore; box: Box | null; at: (b: Box, pad: number) => CSSProperties; children?: ReactNode }) {
  const live = useSyncExternalStore(store.on, store.get);
  const b = live?.box ?? box;
  if (!b) return null;
  return (
    <>
      {live?.lines.map((l) => (
        <i key={l.axis} className={'v2-snap ' + l.axis} style={at(l.axis === 'x' ? { x: l.at, y: l.from, w: 0, h: l.to - l.from } : { x: l.from, y: l.at, w: l.to - l.from, h: 0 }, 0)} />
      ))}
      <div className={'v2-outline words' + (live ? ' moving' : '')} style={at(b, 4)}>
        {children}
      </div>
    </>
  );
}
