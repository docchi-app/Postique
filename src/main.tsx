import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles.css';
import { isNative } from './platform';
import { startSampling } from './platform/measure';
import { creatorR1 } from './ui/shellFlags';
import { startOpening } from './brand/opening';
import { fontCss } from './engine/fonts';

if (isNative) {
  startSampling();
  // Web updates over the air: its own module, started before React so a bundle whose screens fail still checks for a fixed one.
  if (__NATIVE_BUILD__) void import('./platform/ota').then((m) => m.startOta());
  // Notifications (drafts and new designs): the tap listener starts here too, before React, so a tap that started the app is never missed.
  if (__NATIVE_BUILD__) void import('./notify/boot').then((m) => m.startNotify());
  // Share -> Postique: the share sheet entry follows the Creator flag (flag off = Postique is in no share sheet, as before).
  if (__NATIVE_BUILD__) void import('./platform/shareKit').then((m) => m.syncShareIn(creatorR1()));
  // Leftovers of earlier exports (share files, a cut-off save) older than an hour.
  void import('./platform/nativeSave').then((m) => m.cleanOldBatches());
  // CI only: a hook that saves and shares test files (see platform/testHook.ts). Not in any other build.
  if (__PQ_TEST__) void import('./platform/testHook');
}

// The opening plays over the app while it starts (src/brand/opening.ts); nothing below waits for it.
startOpening();

// Words on the page wait for the font stylesheet, so they do not jump from one font to another, but not longer than this: a font host that hangs must not keep the app away.
void Promise.race([fontCss(), new Promise((r) => setTimeout(r, 600))]).then(() =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  ),
);

// Offline and repeat visits: a small service worker (public/sw.js) keeps the app and the sample thumbnails.
// Not in the app: everything is already on the phone, and a worker would only cache over a build the store replaces.
if ('serviceWorker' in navigator && import.meta.env.PROD && !isNative) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(new URL('sw.js', document.baseURI).href).catch(() => {});
  });
}
