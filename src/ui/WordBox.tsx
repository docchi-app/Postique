/*
 * The box round the selected words, its handles and the lines the words snap to (basic-editing spec, slices 3a and 3b). While a
 * finger drags, the place lives in a small store: only this box and the picture follow it, and the draft changes once, on release.
 */
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type PointerEvent, type ReactNode, type RefObject } from 'react';
import type { Box, Edit, SnapLine } from '../engine/placed';

/** What a finger on a word or a handle can do. Distances are in design units from where the finger went down. */
export type WordDrag = {
  /** Words that stay on their shape: a photo picked below them may be dragged instead. */
  locked: boolean;
  /** The finger has travelled: true when the words come along. */
  start: () => boolean;
  move: (dx: number, dy: number) => void;
  /** `keep` is false when the system took the finger away. */
  end: (keep: boolean) => void;
};
/** Two fingers on the selected words. `by`: how much further apart they are than at the start. */
export type WordPinch = { move: (by: number) => void; end: (keep: boolean) => void };
/** The handles tell the picture about their fingers, so two fingers are a pinch wherever they start. `down`: true when this finger made one. */
export type HandFingers = { down: (e: PointerEvent<HTMLElement>) => boolean; up: (id: number) => void };

/** The words under the finger now: their field, box and snap lines, in design units, and the edit the picture is drawn with. */
export type LiveWords = { key: string; box: Box; lines: SnapLine[]; edit?: Edit };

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

export type Handle = 'left' | 'right' | 'size';
/** What takes a finger (px), how far it stays off the ring, and the half of the dot with its dark rim. */
const GRIP = 44;
const OFF = 2;
const DOT = 8.5;
type Seen = { k: number; x0: number; y0: number; x1: number; y1: number };
/** The part of the preview that nothing cuts off, in px from its corner, and how many px a design unit is. */
function seenPart(preview: Element, unitsWide: number): Seen {
  const p = preview.getBoundingClientRect();
  const s = { k: p.width / unitsWide, x0: -p.x, y0: -p.y, x1: innerWidth - p.x, y1: innerHeight - p.y };
  for (let e: Element | null = preview; e && e !== document.body; e = e.parentElement) {
    if (getComputedStyle(e).overflowX === 'visible') continue;
    const r = e.getBoundingClientRect();
    s.x0 = Math.max(s.x0, r.x - p.x);
    s.y0 = Math.max(s.y0, r.y - p.y);
    s.x1 = Math.min(s.x1, r.right - p.x);
    s.y1 = Math.min(s.y1, r.bottom - p.y);
  }
  return s;
}
const within = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(v, hi));
/** Where the corner handle and its dot go, from the ring's inner corner. `up`: at the top right, when it would be cut off below. */
function cornerAt(b: Box, seen: Seen, up?: boolean) {
  // the ring is 4 units outside the words, its line 2 px wide
  const ring = { x: (b.x - 4) * seen.k + 2, y: (b.y - 4) * seen.k + 2, r: (b.x + b.w + 4) * seen.k - 2, b: (b.y + b.h + 4) * seen.k - 2 };
  up ??= ring.b + OFF + GRIP > seen.y1 && ring.y - OFF - GRIP >= seen.y0;
  const put = (x: number, y: number, half: number): CSSProperties => ({ left: within(x, seen.x0 + half, seen.x1 - half) - half - ring.x, top: within(y, seen.y0 + half, seen.y1 - half) - half - ring.y });
  const far = OFF + GRIP / 2;
  return { up, grip: put(ring.r, up ? ring.y - far : ring.b + far, GRIP / 2), dot: put(ring.r + 5, up ? ring.y - 5 : ring.b + 5, DOT) };
}
/**
 * The handles on the ring: a corner for the size and, with `sides`, one on each side for the width. The parts that take a finger lie
 * outside the ring (44 px each), so the words stay free to drag however small they are. A tap goes through to what is below.
 * The corner one is always whole: it goes to the top corner when there is no room below, and stays inside what is in view.
 */
export function WordHandles({ store, box, sides, view, grab, onTap, hand }: { store: WordStore; /** The words at rest, in the units of `view`; `store` holds them from the same slide's corner. */ box: Box; hand: RefObject<HandFingers | null>; sides: boolean; /** The part of the frame the preview shows, in design units. */ view: { x: number; y: number; w: number; /** Where the slide of the words starts. */ dx: number }; /** `up`: the corner handle is the top one. */ grab: (h: Handle, up: boolean) => WordDrag | null; onTap: (ux: number, uy: number) => void }) {
  const at = useRef<{ id: number; x: number; y: number; k: number; dx: number; dy: number; on: boolean; raf: number; drag: WordDrag } | null>(null);
  const travelled = useRef(false);
  const live = useSyncExternalStore(store.on, store.get);
  const root = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState<Seen | null>(null);
  useLayoutEffect(() => {
    const preview = root.current?.closest('.preview');
    if (!preview) return;
    const look = () => {
      const s = seenPart(preview, view.w);
      setSeen((o) => (o && (Object.keys(s) as (keyof Seen)[]).every((q) => Math.abs(o[q] - s[q]) < 0.01) ? o : s));
    };
    look();
    const ro = new ResizeObserver(look);
    for (let e: Element | null = preview; e && !e.classList.contains('editor'); e = e.parentElement) ro.observe(e);
    return () => ro.disconnect();
  }, [view.w, view.y]);
  // While words change the handle keeps its corner: it would jump away from the finger.
  const rest = seen && cornerAt({ ...box, x: box.x - view.x, y: box.y - view.y }, seen);
  const kept = useRef(false);
  if (!live) kept.current = !!rest?.up;
  const atTop = kept.current;
  const corner = live && seen ? cornerAt({ ...live.box, x: live.box.x + view.dx - view.x, y: live.box.y - view.y }, seen, atTop) : rest;
  const stop = (keep: boolean) => {
    const g = at.current;
    at.current = null;
    if (!g) return;
    cancelAnimationFrame(g.raf);
    if (!g.on) return;
    if (keep) g.drag.move(g.dx, g.dy);
    g.drag.end(keep);
  };
  useEffect(() => () => stop(false), []);
  const unit = (el: Element) => view.w / (el.closest('.preview')?.getBoundingClientRect().width || 1);
  const down = (e: PointerEvent<HTMLElement>, h: Handle) => {
    if (e.button > 0) return;
    if (hand.current?.down(e)) {
      // the pinch has both fingers now; this one must not count as a tap
      travelled.current = true;
      return stop(false);
    }
    if (at.current) return;
    travelled.current = false;
    const drag = grab(h, atTop);
    if (!drag) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    at.current = { id: e.pointerId, x: e.clientX, y: e.clientY, k: unit(e.currentTarget), dx: 0, dy: 0, on: false, raf: 0, drag };
  };
  const move = (e: PointerEvent) => {
    const g = at.current;
    if (g?.id !== e.pointerId) return;
    if (!g.on) {
      if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < 4) return;
      travelled.current = true;
      if (!g.drag.start()) return void (at.current = null);
      g.on = true;
    }
    g.dx = (e.clientX - g.x) * g.k;
    g.dy = (e.clientY - g.y) * g.k;
    // One update per frame, however fast the finger reports.
    g.raf ||= requestAnimationFrame(() => {
      g.raf = 0;
      if (at.current === g) g.drag.move(g.dx, g.dy);
    });
  };
  const up = (e: PointerEvent) => {
    hand.current?.up(e.pointerId);
    if (at.current?.id === e.pointerId) stop(e.type !== 'pointercancel');
  };
  return (
    <div ref={root} className={atTop ? 'w-up' : undefined}>
      {(sides ? (['left', 'right', 'size'] as const) : (['size'] as const)).map((h) => (
        <div key={h} aria-hidden>
          <i className={'w-knob ' + h} style={h === 'size' ? corner?.dot : undefined} />
          <i
            className={'w-grip ' + h}
            style={h === 'size' ? corner?.grip : undefined}
            onPointerDown={(e) => down(e, h)}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            // the finger went to a pinch on the picture
            onLostPointerCapture={(e) => at.current?.id === e.pointerId && stop(false)}
            // the text field keeps its focus, so the keyboard stays as it is
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              const r = e.currentTarget.closest('.preview')?.getBoundingClientRect();
              if (r && !travelled.current) onTap(view.x + (e.clientX - r.x) * unit(e.currentTarget), view.y + (e.clientY - r.y) * unit(e.currentTarget));
            }}
          />
        </div>
      ))}
    </div>
  );
}
