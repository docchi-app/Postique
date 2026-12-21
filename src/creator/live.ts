import { useSyncExternalStore } from 'react';
import type { Draft } from '../ui/Editor';
import type { CreatorDraw, Kit } from './contract';
import { kitStore } from './kitStore';
import { NEUTRAL_KIT } from './neutral';

/** A photo's original has this many px of width or more: bleed and garland are sharp enough (AC-B2). */
export const SHARP_PX = 1600;

/**
 * The kit a draw uses RIGHT NOW (B0 seam 5): drafts never keep a copy of the kit, so a number given later re-renders the post.
 * A deleted or not-yet-loaded kit is the neutral kit, never null, never a crash.
 */
export const liveKit = (): Kit => kitStore.peek() ?? NEUTRAL_KIT;

/** React hook: the stored kit (null = none made) and re-renders on change. */
export function useKit(): Kit | null {
  return useSyncExternalStore(kitStore.subscribe, kitStore.peek, kitStore.peek);
}

/**
 * What a Creator draft's draw gets (DrawArgs/RenderInput `creator`). undefined for every Personal draft, so each call site can pass it unconditionally.
 * `sharp` comes from the ORIGINAL size recorded at intake (`PhotoInfo.ow`), not from the stored 2048 px copy.
 */
export function creatorDraw(d: Pick<Draft, 'creator' | 'raw'>, preview = false): CreatorDraw | undefined {
  const c = d.creator;
  if (!c) return undefined;
  return { kit: liveKit(), look: c.look, fmt: c.fmt, preview, type: c.type, perFrame: c.perFrame, layout: c.layout, show: c.show, sharp: d.raw.map((i) => !!i && !i.ph && !i.sample && Math.max(i.info?.ow ?? i.w, 0) >= SHARP_PX) };
}
