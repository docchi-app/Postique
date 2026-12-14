import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles.css';
import { isNative } from './platform';
import { startSampling } from './platform/measure';

if (isNative) startSampling();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Offline and repeat visits: a small service worker (public/sw.js) keeps the app and the sample thumbnails.
// Not in the app: everything is already on the phone, and a worker would only cache over a build the store replaces.
if ('serviceWorker' in navigator && import.meta.env.PROD && !isNative) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(new URL('sw.js', document.baseURI).href).catch(() => {});
  });
}
