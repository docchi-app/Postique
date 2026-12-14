import { startSampling } from './measure';

/** Runs once at start-up in the app only (see main.tsx). */
export function initNative() {
  startSampling();
  document.documentElement.classList.add('native');
  console.log('[postique] app started');
}
