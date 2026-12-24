/*
 * Postique service worker. Small on purpose:
 *  - Pages (HTML): network first, so a deploy shows up at once; the cached copy is only for being offline.
 *  - Built files (assets/*, hashed names, never change): cache first, in a cache named after this build. A deploy
 *    is a new build, so activating its worker deletes every older shell cache.
 *  - Sample thumbnails (samples/thumb/*, named with a content hash): cache first in one long-lived cache, so a repeat
 *    visit costs nothing. Files no longer in this build are pruned when the worker activates.
 *  - Faces only designs use (fonts/design/*, a new name when a file changes): cache first, fetched when a design first draws with one.
 *  - Trending ranking (trending/v1.json, rewritten daily): network first, like pages, so a new day shows up at once.
 *  - Google Fonts (index.html and type styles): the font files cache first, the list of them network first, so the page's faces also work offline.
 *  - Everything else (full-size samples, face-finder files) goes straight to the network and the browser's own cache.
 * The build id and the thumbnail list below are filled in by the build (vite.config.ts). Under `vite dev` this file is not used.
 */
const BUILD = '__BUILD__';
const THUMBS = __THUMBS__;
const SHELL = 'postique-shell-' + BUILD;
const SAMPLES = 'postique-samples';
const FACES = 'postique-faces';
// The folder this worker lives in (`/Postique/` on GitHub Pages), so paths work at any address.
const SCOPE = new URL(self.registration.scope).pathname;

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const k of await caches.keys()) if (k.startsWith('postique-shell-') && k !== SHELL) await caches.delete(k);
      const keep = new Set(THUMBS);
      const c = await caches.open(SAMPLES);
      for (const req of await c.keys()) {
        const rel = new URL(req.url).pathname.slice(SCOPE.length);
        if (!keep.has(rel)) await c.delete(req);
      }
      await self.clients.claim();
    })(),
  );
});

async function networkFirst(req) {
  const cache = await caches.open(SHELL);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch (err) {
    // Only a page falls back to the app shell; the trending file falls back to its own last copy or fails.
    const shell = req.mode === 'navigate';
    const hit = (await cache.match(req)) || (shell && ((await cache.match(SCOPE)) || (await cache.match(SCOPE + 'index.html'))));
    if (hit) return hit;
    throw err;
  }
}

async function cacheFirst(req, name) {
  const cache = await caches.open(name);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) cache.put(req, res.clone());
  return res;
}

async function fontList(req) {
  const cache = await caches.open(FACES);
  try {
    // Asked for with CORS: the page's own <link> would give an answer that cannot be checked before it is kept.
    const res = await fetch(req.url, { mode: 'cors', credentials: 'omit' });
    if (res.ok) cache.put(req.url, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(req.url);
    if (hit) return hit;
    throw err;
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname === 'fonts.gstatic.com') return event.respondWith(cacheFirst(req, FACES));
  if (url.hostname === 'fonts.googleapis.com') return event.respondWith(fontList(req));
  if (url.origin !== self.location.origin || !url.pathname.startsWith(SCOPE)) return;
  const rel = url.pathname.slice(SCOPE.length);
  if (req.mode === 'navigate' || rel === 'trending/v1.json') event.respondWith(networkFirst(req));
  else if (rel.startsWith('samples/thumb/')) event.respondWith(cacheFirst(req, SAMPLES));
  else if (rel.startsWith('fonts/design/')) event.respondWith(cacheFirst(req, FACES));
  else if (rel.startsWith('assets/')) event.respondWith(cacheFirst(req, SHELL));
});
