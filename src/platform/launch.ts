/** The app's launch frame (LaunchPlugin.java) lies over the page until the page's first frame is on screen. */
declare global {
  interface Window {
    /** Only in the app. `mode` came with the launch frame that always says when it is gone. */
    PQLaunch?: { mode?: () => string };
    /** Set by index.html on "pq-launch-gone": it can come before this module runs. */
    __pqLaunchGone?: boolean;
  }
}

/**
 * Resolves once the launch frame is gone; at once where there is none (website, older app). Long work on the main thread waits for this: the page's first
 * frame cannot be handed over while it runs, so the launch frame would stay on top of a page that is there. Not longer than 1.5 s (as index.html).
 */
export const launchGone = () =>
  new Promise<void>((done) => {
    if (!window.PQLaunch?.mode || window.__pqLaunchGone) return done();
    setTimeout(done, 1500);
    // A frame later: the opening, which starts on the same event, gets its first frame out before the long work.
    addEventListener('pq-launch-gone', () => requestAnimationFrame(() => setTimeout(done)), { once: true });
  });
