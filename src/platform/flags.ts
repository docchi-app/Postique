/*
 * Smooth-preview switches, for A/B on a real phone. Each is remembered in localStorage and shown in the measurement report.
 * The website and the app share the same defaults; the app's measurement panel (and `postique.flags` in QA scripts) changes them.
 */
export type Flags = {
  /** Filtered photos are made off the main thread and kept as images (not in a canvas that lives in system memory). */
  filterBitmap: boolean;
  /** Shrunk copies of each photo are made ahead of time; a frame never makes one. */
  ladderPrefetch: boolean;
  /** The preview's pixel ratio is capped at 2. */
  maxDpr2: boolean;
  /** Screens of 90 Hz or more draw every second frame (motion speed is unchanged). */
  fps60: boolean;
  /** Home's cards hold their frame while the list scrolls and carry on a moment after it stops. */
  feedPauseOnScroll: boolean;
  /** Home's cards are drawn at a pixel ratio of at most 2 and at most 30 frames a second (they are small). */
  feedLowDpr: boolean;
};

export const FLAG_DEFAULTS: Flags = { filterBitmap: true, ladderPrefetch: true, maxDpr2: true, fps60: false, feedPauseOnScroll: true, feedLowDpr: false };
const KEY = 'postique.flags';

function load(): Flags {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || '{}');
    const out = { ...FLAG_DEFAULTS };
    for (const k of Object.keys(out) as (keyof Flags)[]) if (typeof o[k] === 'boolean') out[k] = o[k];
    return out;
  } catch {
    return { ...FLAG_DEFAULTS };
  }
}

/** Read live (not copied), so a switch takes effect for the next frame or photo. */
export const flags: Flags = load();

export function setFlag(k: keyof Flags, v: boolean) {
  flags[k] = v;
  try {
    localStorage.setItem(KEY, JSON.stringify(flags));
  } catch {
    /* storage may be blocked */
  }
}
