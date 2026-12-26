/*
 * The box round the selected words, its handles and the lines the words snap to (basic-editing spec, slices 3a and 3b). While a
 * finger drags, the place lives in a small store: only this box and the picture follow it, and the draft changes once, on release.
 */
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type PointerEvent, type ReactNode, type RefObject } from 'react';
import { turnBy, type Box, type Edit, type SnapLine } from '../engine/placed';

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
/** Two fingers on the selected words. `by`: how much further apart they are than at the start; `turn`: how many degrees they went round. */
export type WordPinch = { move: (by: number, turn: number) => void; end: (keep: boolean) => void };
/** The handles tell the picture about their fingers, so two fingers are a pinch wherever they start. `down`: true when this finger made one. */
export type HandFingers = { down: (e: PointerEvent<HTMLElement>) => boolean; up: (id: number) => void };

/** The words under the finger now: their field, box (drawn turned by `turn` degrees) and snap lines, in design units, and the edit the picture is drawn with. */
export type LiveWords = { key: string; box: Box; turn?: number; lines: SnapLine[]; edit?: Edit };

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

/** `box`: the selected words at rest (none: nothing is selected), turned by `turn` degrees. `at`: a box in design units as a rectangle on the preview. */
/** Setting capture throws for a finger that is already gone: the gesture still ends by one of its other ways. */
export const capture = (el: Element | null, id: number) => {
  try {
    el?.setPointerCapture?.(id);
  } catch {
    /* gone */
  }
};

/**
 * Calls `end` when an open gesture can no longer count on its finger's `up`: a new first finger anywhere, the app hidden or unfocused,
 * the element gone. A lost `up`, whatever lost it, then leaves nothing behind for the next touch.
 */
export function useAbandon(end: () => void) {
  const now = useRef(end);
  useLayoutEffect(() => {
    now.current = end;
  });
  useEffect(() => {
    const go = () => now.current();
    const first = (e: globalThis.PointerEvent) => e.isPrimary && go();
    const away = () => document.visibilityState === 'hidden' && go();
    // on the way down, so it runs before the new finger starts anything
    addEventListener('pointerdown', first, true);
    addEventListener('blur', go);
    document.addEventListener('visibilitychange', away);
    return () => {
      removeEventListener('pointerdown', first, true);
      removeEventListener('blur', go);
      document.removeEventListener('visibilitychange', away);
      go();
    };
  }, []);
}

export function WordBox({ store, box, turn, at, children }: { store: WordStore; box: Box | null; turn?: number; at: (b: Box, pad: number) => CSSProperties; children?: ReactNode }) {
  const live = useSyncExternalStore(store.on, store.get);
  const b = live?.box ?? box;
  if (!b) return null;
  const r = live ? live.turn : turn;
  return (
    <>
      {live?.lines.map((l) => (
        <i key={l.axis} className={'v2-snap ' + l.axis} style={at(l.axis === 'x' ? { x: l.at, y: l.from, w: 0, h: l.to - l.from } : { x: l.from, y: l.at, w: l.to - l.from, h: 0 }, 0)} />
      ))}
      <div className={'v2-outline words' + (live ? ' moving' : '')} style={r ? { ...at(b, 4), transform: `rotate(${r}deg)` } : at(b, 4)}>
        {children}
      </div>
    </>
  );
}

export type Handle = 'left' | 'right' | 'size' | 'turn';
/** What takes a finger (px), how far it stays off the ring, and the half of the dot with its dark rim. */
const GRIP = 44;
const OFF = 2;
const DOT = 8.5;
/** The turn handle's dot holds an arrow: it is larger. */
const KNOB = 11.5;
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
type Ends = { /** The size handle is at the top right. */ up: boolean; /** The turn handle is at the bottom left. */ low: boolean };
/**
 * Where the two corner handles and their dots go, from the ring's inner corner: the size one at the bottom right, the turn one at the
 * top left, each at the other end of its side when it would be cut off there. `turn`: the ring is turned by so many degrees.
 */
function cornerAt(b: Box, turn: number, seen: Seen, ends?: Ends) {
  // the ring is 4 units outside the words, its line 2 px wide
  const ring = { x: (b.x - 4) * seen.k + 2, y: (b.y - 4) * seen.k + 2, r: (b.x + b.w + 4) * seen.k - 2, b: (b.y + b.h + 4) * seen.k - 2 };
  const far = OFF + GRIP / 2;
  const [cx, cy] = [(ring.x + ring.r) / 2, (ring.y + ring.b) / 2];
  const spin = (x: number, y: number, r: number) => {
    const q = turnBy(x - cx, y - cy, r);
    return { x: cx + q.x, y: cy + q.y };
  };
  const inView = (x: number, y: number) => {
    const q = turn ? spin(x, y, turn) : { x: cx, y };
    const g = GRIP / 2;
    return (!turn || (q.x - g >= seen.x0 && q.x + g <= seen.x1)) && q.y - g >= seen.y0 && q.y + g <= seen.y1;
  };
  const [top, below] = [ring.y - far, ring.b + far];
  const { up, low } = ends ?? { up: !inView(ring.r, below) && inView(ring.r, top), low: !inView(ring.x, top) && inView(ring.x, below) };
  // kept inside what is in view, as it is seen; the ring's own turn comes on top
  const put = (x: number, y: number, half: number): CSSProperties => {
    const q = turn ? spin(x, y, turn) : { x, y };
    const to = { x: within(q.x, seen.x0 + half, seen.x1 - half), y: within(q.y, seen.y0 + half, seen.y1 - half) };
    const at = turn ? spin(to.x, to.y, -turn) : to;
    return { left: at.x - half - ring.x, top: at.y - half - ring.y };
  };
  // both on one side of narrow words: next to each other
  const left = up !== low ? Math.min(ring.x, ring.r - GRIP) : ring.x;
  return {
    ends: { up, low },
    size: { grip: put(ring.r, up ? top : below, GRIP / 2), dot: put(ring.r + 5, up ? ring.y - 5 : ring.b + 5, DOT) },
    turn: { grip: put(left, low ? below : top, GRIP / 2), dot: put(left - 6, low ? ring.b + 6 : ring.y - 6, KNOB) },
  };
}
/**
 * The handles on the ring: a corner for the size, one for the turn and, with `sides`, one on each side for the width. The parts that take a finger lie
 * outside the ring (44 px each), so the words stay free to drag however small they are. A tap goes through to what is below.
 * The corner ones are always whole: each goes to its other corner when there is no room, and stays inside what is in view.
 */
export function WordHandles({ store, box, turn = 0, sides, view, grab, onTap, hand }: { store: WordStore; /** The words at rest, in the units of `view`; `store` holds them from the same slide's corner. */ box: Box; turn?: number; hand: RefObject<HandFingers | null>; sides: boolean; /** The part of the frame the preview shows, in design units. */ view: { x: number; y: number; w: number; /** Where the slide of the words starts. */ dx: number }; /** `up`: the size handle is the top one. `at`: the finger, in the units of `view`. */ grab: (h: Handle, up: boolean, at: { x: number; y: number }) => WordDrag | null; onTap: (ux: number, uy: number) => void }) {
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
  const rest = seen && cornerAt({ ...box, x: box.x - view.x, y: box.y - view.y }, turn, seen);
  const kept = useRef<Ends>({ up: false, low: false });
  if (!live && rest) kept.current = rest.ends;
  const { up: atTop, low } = kept.current;
  const corner = live && seen ? cornerAt({ ...live.box, x: live.box.x + view.dx - view.x, y: live.box.y - view.y }, live.turn ?? 0, seen, kept.current) : rest;
  const stop = (keep: boolean) => {
    const g = at.current;
    at.current = null;
    if (!g) return;
    cancelAnimationFrame(g.raf);
    if (!g.on) return;
    try {
      if (keep) g.drag.move(g.dx, g.dy);
    } finally {
      g.drag.end(keep);
    }
  };
  useAbandon(() => {
    const id = at.current?.id;
    stop(false);
    if (id !== undefined) hand.current?.up(id);
  });
  const unit = (el: Element) => view.w / (el.closest('.preview')?.getBoundingClientRect().width || 1);
  /** The finger in the units of `view`. */
  const spot = (e: { currentTarget: Element; clientX: number; clientY: number }) => {
    const r = e.currentTarget.closest('.preview')?.getBoundingClientRect();
    const k = unit(e.currentTarget);
    return { x: view.x + (e.clientX - (r?.x ?? 0)) * k, y: view.y + (e.clientY - (r?.y ?? 0)) * k };
  };
  const down = (e: PointerEvent<HTMLElement>, h: Handle) => {
    if (e.button > 0) return;
    if (hand.current?.down(e)) {
      // the pinch has both fingers now; this one must not count as a tap
      travelled.current = true;
      return stop(false);
    }
    if (at.current) return;
    travelled.current = false;
    const drag = grab(h, atTop, spot(e));
    if (!drag) return;
    capture(e.currentTarget, e.pointerId);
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
    <div ref={root} className={[atTop && 'w-up', low && 'w-low'].filter(Boolean).join(' ') || undefined}>
      {(sides ? (['left', 'right', 'size', 'turn'] as const) : (['size', 'turn'] as const)).map((h) => (
        <div key={h} aria-hidden>
          <i className={'w-knob ' + h} style={h === 'size' || h === 'turn' ? corner?.[h].dot : undefined}>
            {h === 'turn' && (
              <svg viewBox="0 0 20 20" width="14" height="14">
                <path d="M15.5 7A6.3 6.3 0 1 0 16.3 11.4M16.2 3.2V7.4H12" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </i>
          <i
            className={'w-grip ' + h}
            style={h === 'size' || h === 'turn' ? corner?.[h].grip : undefined}
            onPointerDown={(e) => down(e, h)}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            // the finger went to a pinch on the picture
            onLostPointerCapture={(e) => at.current?.id === e.pointerId && stop(false)}
            // the text field keeps its focus, so the keyboard stays as it is
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              const at = spot(e);
              if (!travelled.current) onTap(at.x, at.y);
            }}
          />
        </div>
      ))}
    </div>
  );
}
