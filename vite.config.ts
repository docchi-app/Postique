import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Fills in the service worker (public/sw.js) once the site is built: a build id taken from the built page, so every
 * deploy gets a new shell cache and old ones are deleted, and the list of sample thumbnails, so stale ones are pruned.
 */
function serviceWorker(): Plugin {
  let out = 'dist';
  return {
    name: 'postique-sw',
    apply: 'build',
    configResolved(c) {
      out = c.build.outDir;
    },
    closeBundle() {
      const file = join(out, 'sw.js');
      if (!existsSync(file)) return;
      const dir = join(out, 'samples', 'thumb');
      const thumbs = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.webp') || f.endsWith('.jpg')).map((f) => 'samples/thumb/' + f) : [];
      const id = createHash('sha1').update(readFileSync(join(out, 'index.html'))).update(thumbs.join()).digest('hex').slice(0, 10);
      const src = readFileSync(file, 'utf8');
      const filled = src.replace("const BUILD = '__BUILD__';", () => `const BUILD = '${id}';`).replace('const THUMBS = __THUMBS__;', () => `const THUMBS = ${JSON.stringify(thumbs)};`);
      // A worker that was not filled in would fail to start, and nothing would say why: stop the build instead.
      if (filled.includes('__BUILD__') || filled.includes('__THUMBS__')) throw new Error('sw.js placeholders were not filled in');
      writeFileSync(file, filled);
    },
  };
}

export default defineConfig({
  // Relative paths, so the built site works at any address, such as
  // https://<user>.github.io/<repo>/ on GitHub Pages.
  base: './',
  plugins: [react(), serviceWorker()],
  server: { port: 5173 },
});
