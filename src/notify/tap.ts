/** A tap on a notification, as the app routes it. The listener is registered before React starts (boot.ts); until the app is ready to act, taps wait here. */
import type { TapEvent } from './native';

export type TapRoute = { kind: 'draft'; draftId: string } | { kind: 'new'; ids: string[] } | { kind: 'home' };

/** Anything this build does not understand (a newer version, a kind it has never heard of, a missing id) goes to Home. */
export function routeOf(e: TapEvent): TapRoute {
  if (e && e.v === 1) {
    if (e.kind === 'draft' && typeof e.draftId === 'string' && e.draftId) return { kind: 'draft', draftId: e.draftId };
    if (e.kind === 'new') return { kind: 'new', ids: Array.isArray(e.ids) ? e.ids.filter((x) => typeof x === 'string') : [] };
  }
  return { kind: 'home' };
}

let handler: ((r: TapRoute) => void) | undefined;
const waiting: TapRoute[] = [];

const safely = (h: (r: TapRoute) => void, r: TapRoute) => {
  try {
    h(r);
  } catch {
    // A tap must never break the app.
  }
};

export function pushTap(r: TapRoute) {
  if (handler) safely(handler, r);
  else waiting.push(r);
}

/** The app registers once it is ready (Home is showing); taps that came earlier are handed over now. Returns the way to stop. */
export function onNotifyTap(h: (r: TapRoute) => void): () => void {
  handler = h;
  waiting.splice(0).forEach((r) => safely(h, r));
  return () => {
    if (handler === h) handler = undefined;
  };
}
