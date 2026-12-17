/**
 * "Get the app for music" (B-042a AC6b, D-055): a line on the website's no-music note for phones that cannot put music into a video.
 * It points at something that does not exist yet: the app only plays music on those phones after B-042b (the slow path) ships. Flip this to
 * true in the change that ships B-042b, never before.
 */
export const APP_MUSIC_SLOW_PATH = false;

/** The line shows on the website (never inside the app) for Android browsers, once the app can really do it. QA forces the flag with `window.__pqAppMusic` (dev and test builds only). */
export function showGetApp(isNative: boolean): boolean {
  const on = APP_MUSIC_SLOW_PATH || ((import.meta.env.DEV || __PQ_TEST__) && (window as { __pqAppMusic?: boolean }).__pqAppMusic === true);
  return on && !isNative && /Android/i.test(navigator.userAgent);
}
