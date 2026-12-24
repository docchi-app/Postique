/*
 * Undo and redo for one editing session (basic editing, 3b-2). A list of whole drafts: drafts are never changed in place and
 * photos are shared, so a step costs next to nothing; photos only older steps show are let go (historyPhotos.ts). The hook
 * watches the draft, so every way of editing is covered without each one saying so. Music and the watermark switch are not covered: going back keeps what is chosen now.
 */
import { useEffect, useLayoutEffect, useReducer, useRef } from 'react';
import type { Img } from '../engine/types';
import { sameEdits } from './draftEdits';
import { bringBack, DECODED_STEPS, letGo, release, swap } from './historyPhotos';
import type { Draft } from './Editor';

export const HISTORY_STEPS = 50;

/** `slide`: where the person was while this draft was on screen. `tag`: changes with the same tag are one step. */
type Step = { d: Draft; slide: number; tag: string | null };

const uncovered = (d: Draft): Draft => ({ ...d, watermark: false, reel: d.reel && { ...d.reel, music: undefined } });
const same = (a: Draft, b: Draft) => sameEdits(uncovered(a), uncovered(b));
const isTextField = (el: Element | null) => !!el && (el.tagName === 'TEXTAREA' || (el instanceof HTMLInputElement && ['text', 'search', 'number', 'color', ''].includes(el.type)));

/** The draft `to` as it should come back now: today's music and watermark, and the newest face and sharpness check of each photo. */
export function restore(to: Draft, now: Draft): Draft {
  // A photo's check arrives a moment after the photo: a step from before it must not bring the unchecked one back.
  const info = new Map<NonNullable<Img['src']>, Img['info']>();
  for (const im of [...now.raw, ...(now.spare ?? []).map((s) => s.img)]) if (im?.src && im.info) info.set(im.src, im.info);
  const fresh = (im: Img): Img => (im.src && info.has(im.src) && info.get(im.src) !== im.info ? { ...im, info: info.get(im.src) } : im);
  const reel = to.reel ?? (now.reel?.music ? now.reel : undefined);
  return {
    ...to,
    raw: to.raw.map((im) => im && fresh(im)),
    ...(to.spare ? { spare: to.spare.map((s) => ({ ...s, img: fresh(s.img) })) } : {}),
    watermark: now.watermark,
    ...(reel ? { reel: { ...reel, music: now.reel?.music } } : {}),
  };
}

export function useHistory(d: Draft, set: (fn: (d: Draft) => Draft) => void, slide: number, setSlide: (n: number) => void) {
  const h = useRef<{ past: Step[]; now: Step; next: Step[] }>({ past: [], now: { d, slide, tag: null }, next: [] });
  const [, bump] = useReducer((n: number) => n + 1, 0);
  /** The last focus of a text field and the last finger down: what tells one visit or one drag from the next. */
  const input = useRef({ visit: 0, press: 0, down: false, drag: false, x: 0, y: 0 });
  const joinAs = useRef<string | null>(null);
  const anew = useRef(false);
  const held = useRef(new Set<Img>());
  /** Undo and redo taps waiting for a step's photos to be decoded again, first one first. */
  const waiting = useRef<('past' | 'next')[]>([]);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => void (alive.current = false);
  }, []);

  const rewrite = (to: Map<Img, Img>) => {
    if (!to.size) return;
    const x = h.current;
    const on = (s: Step): Step => ({ ...s, d: swap(s.d, to) });
    x.past = x.past.map(on);
    x.next = x.next.map(on);
  };
  /** Keeps decoded photos for the current draft and a few steps each way only. */
  const prune = () => {
    const x = h.current;
    const d = (s: Step) => s.d;
    const near = [x.now, ...x.past.slice(-DECODED_STEPS), ...x.next.slice(-DECODED_STEPS)];
    rewrite(letGo(held.current, [x.now, ...x.past, ...x.next].map(d), near.map(d)));
  };

  useEffect(() => {
    const at = input.current;
    const focus = (e: FocusEvent) => void (isTextField(e.target as Element) && at.visit++);
    const down = (e: PointerEvent) => {
      // A second finger (a zoom begun with one) belongs to the same press.
      if (!e.isPrimary) return;
      at.press++;
      at.down = true;
      // A slider is one step from touch to release, even before the finger has travelled.
      at.drag = e.target instanceof HTMLInputElement && e.target.type === 'range';
      at.x = e.clientX;
      at.y = e.clientY;
    };
    const move = (e: PointerEvent) => void (at.down && Math.hypot(e.clientX - at.x, e.clientY - at.y) > 6 && (at.drag = true));
    const up = (e: PointerEvent) => void (e.isPrimary && (at.down = false));
    const on = [['focusin', focus], ['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up]] as [string, EventListener][];
    on.forEach(([k, f]) => document.addEventListener(k, f, true));
    return () => on.forEach(([k, f]) => document.removeEventListener(k, f, true));
  }, []);

  useLayoutEffect(() => {
    const x = h.current;
    if (x.now.d === d) return;
    const join = joinAs.current;
    joinAs.current = null;
    const other = x.now.d.tpl.id !== d.tpl.id;
    // Another design for the same photos is a step like any other (fromPhotos.ts); any other change of template starts over.
    if (anew.current || (other && !(x.now.d.pick && d.pick))) {
      anew.current = false;
      h.current = { past: [], now: { d, slide, tag: null }, next: [] };
      return bump();
    }
    if (same(x.now.d, d)) {
      x.now.d = d;
      return;
    }
    const at = input.current;
    const typed = same({ ...x.now.d, text: d.text }, d) && isTextField(document.activeElement);
    const tag = join ?? (other ? null : typed ? 't' + at.visit : at.drag ? 'g' + at.press : null);
    const before = x.past[x.past.length - 1];
    x.next = [];
    if (tag && tag === x.now.tag && before) {
      // Back where the visit or drag began: no step at all.
      if (same(before.d, d)) x.past.pop();
      x.now = same(before.d, d) ? { d, slide, tag: null } : { d, slide, tag };
    } else {
      x.past.push(x.now);
      if (x.past.length > HISTORY_STEPS) x.past.shift();
      x.now = { d, slide, tag };
    }
    prune();
    bump();
  }, [d]); // eslint-disable-line react-hooks/exhaustive-deps

  // After the record above on purpose: a change that also moves to another slide first keeps the slide it was made on.
  useLayoutEffect(() => {
    h.current.now.slide = slide;
  }, [slide]);

  const apply = (from: 'past' | 'next') => {
    const x = h.current;
    const to = x[from].pop()!;
    x[from === 'past' ? 'next' : 'past'].push({ ...x.now, tag: null });
    const out = restore(to.d, x.now.d);
    x.now = { d: out, slide: to.slide, tag: null };
    set(() => out);
    // A slide that no longer exists is clamped by the editor's own check.
    setSlide(to.slide);
    prune();
    bump();
  };
  /** Takes the waiting steps in turn. A step that lost its photos gets them first, with the old picture staying on screen. */
  const run = () => {
    const from = waiting.current[0];
    const x = h.current;
    const to = from && x[from][x[from].length - 1];
    if (!to) return void (waiting.current = []);
    const done = () => {
      apply(from);
      waiting.current.shift();
      run();
    };
    const coming = bringBack(to.d, x.now.d);
    if (!coming) return done();
    const at = x.now.d;
    coming.then(
      ({ to: back, made }) => {
        // Edited, or left, while the photos were read: the taps no longer mean the same steps.
        if (!alive.current || h.current !== x || !same(x.now.d, at)) {
          made.forEach(release);
          waiting.current = [];
          return;
        }
        rewrite(back);
        done();
      },
      // A file that no longer opens: stay where we are.
      () => void (waiting.current = []),
    );
  };
  const go = (from: 'past' | 'next') => {
    if (!waiting.current.length && !h.current[from].length) return false;
    if (waiting.current.push(from) === 1) run();
    return true;
  };

  return {
    canUndo: h.current.past.length > 0,
    canRedo: h.current.next.length > 0,
    undo: () => go('past'),
    redo: () => go('next'),
    /** Call right before `set`: the draft it brings is another post, so the steps begin with it. */
    startOver: () => void (anew.current = true),
    /** Call right before `set`: changes joined under one name, with nothing between them, are one step. */
    join: (name: string) => void (joinAs.current = name),
    /**
     * `join` for the second half of a change whose first half is already recorded. Edits made in between would split them:
     * `without` takes the first half out of those, and its own step is dropped, so both halves land in one step after them.
     */
    gather: (name: string, without: (d: Draft, before: Draft) => Draft) => {
      const x = h.current;
      const i = x.past.findIndex((s) => s.tag === name);
      if (i < 1) return void (joinAs.current = name);
      const before = x.past[i - 1].d;
      const strip = (s: Step): Step => ({ ...s, d: without(s.d, before), tag: null });
      x.past = [...x.past.slice(0, i), ...x.past.slice(i + 1).map(strip)];
      x.now = strip(x.now);
    },
  };
}
