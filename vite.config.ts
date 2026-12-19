import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import pkg from './package.json' with { type: 'json' };
import nativeApi from './native-api.json' with { type: 'json' };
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

/**
 * The Android/iOS app build (`vite build --mode native`, output in dist-native/). Bundled in it (fonts still come from Google Fonts for now):
 *  - no service worker (the files are already on the phone);
 *  - the face finder's wasm runtime copied from node_modules (the website fetches it from jsDelivr);
 *  - no `viewport-fit=cover`, so the WebView sits below the status bar (edge to edge comes with the polish pass).
 */
function nativeApp(): Plugin {
  const out = 'dist-native';
  return {
    name: 'postique-native',
    apply: 'build',
    transformIndexHtml(html) {
      const out = html.replace(', viewport-fit=cover', '');
      if (out === html) throw new Error('index.html no longer has ", viewport-fit=cover": update nativeApp() in vite.config.ts');
      return out;
    },
    closeBundle() {
      rmSync(join(out, 'sw.js'), { force: true });
      const from = join('node_modules', '@mediapipe', 'tasks-vision', 'wasm');
      const to = join(out, 'vendor', 'mediapipe', 'wasm');
      mkdirSync(to, { recursive: true });
      for (const f of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) copyFileSync(join(from, f), join(to, f));
    },
  };
}

/** When HEAD was committed (unix seconds), or PQ_COMMIT_TIME (the emulator test fakes it); 0 when git is not there. Lets the app tell a newer web update from an older one. */
function commitTime(native: boolean): number {
  if (process.env.PQ_COMMIT_TIME) return Number(process.env.PQ_COMMIT_TIME);
  try {
    const t = Number(execSync('git show -s --format=%ct HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()) || 0;
    if (t) return t;
  } catch {
    /* no git */
  }
  // An app build without a commit time could never tell a newer web update from an older one: stop rather than ship that.
  if (native) throw new Error('npm run build:native needs git (or PQ_COMMIT_TIME) to know the commit time');
  return 0;
}

export default defineConfig(({ mode }) => {
  const native = mode === 'native';
  // Package version plus the short commit (set by CI), shown in the app and in the measurement report.
  // PQ_SHA is for the emulator test of web updates (android/ci/ota.sh), which needs bundles with different commits.
  const sha = (process.env.PQ_SHA ?? process.env.GITHUB_SHA ?? 'dev').slice(0, 7);
  return {
    // Relative paths, so the built site works at any address, such as
    // https://<user>.github.io/<repo>/ on GitHub Pages.
    base: './',
    plugins: [react(), native ? nativeApp() : serviceWorker()],
    resolve: {
      alias: native
        ? []
        : [
            { find: '@capacitor/core', replacement: fileURLToPath(new URL('./src/platform/capacitor-web.ts', import.meta.url)) },
            { find: '@capacitor/app', replacement: fileURLToPath(new URL('./src/platform/capacitor-app-web.ts', import.meta.url)) },
            // The updater module is imported only as './ota' (inside platform/) or './platform/ota' (main.tsx): keep it that way, or widen this.
            { find: /^\.\/(platform\/)?ota$/, replacement: fileURLToPath(new URL('./src/platform/ota-web.ts', import.meta.url)) },
            // Notifications are app-only: every import of the notify folder's public files (api, boot, cancel) becomes the empty stand-in, so the site ships none of it.
            // Keep outside imports to those three, written as './notify/<name>' or '../notify/<name>' (the files inside the folder import each other as './x').
            { find: /^(\.{1,2}\/)+notify\/(api|boot|cancel)$/, replacement: fileURLToPath(new URL('./src/notify/web.ts', import.meta.url)) },
            // ShareKit (Share -> Postique and send-to-app) is app-only: './shareKit', '../platform/shareKit' or './platform/shareKit' become the do-nothing stand-in.
            { find: /^(\.{1,2}\/)+(platform\/)?shareKit$/, replacement: fileURLToPath(new URL('./src/platform/shareKit-web.ts', import.meta.url)) },
            { find: /^@capacitor\/(filesystem|share)$/, replacement: fileURLToPath(new URL('./src/platform/capacitor-plugins-web.ts', import.meta.url)) },
          ],
    },
    define: {
      __APP_BUILD__: JSON.stringify(`${pkg.version}+${sha}`),
      __NATIVE_BUILD__: native,
      __NATIVE_API__: nativeApi.nativeApi,
      __COMMIT_TIME__: commitTime(native),
      // CI-only test hook for the native save (platform/testHook.ts). Off unless PQ_TEST=1, so a normal app build does not contain it.
      __PQ_TEST__: native && process.env.PQ_TEST === '1',
      // Two console lines the notification tests read (draft opened / draft gone). On for PQ_TEST builds, or PQ_LOG=1 (qa/notify-ui.mjs); off in the shipped app.
      __PQ_LOG__: native && (process.env.PQ_TEST === '1' || process.env.PQ_LOG === '1'),
    },
    build: { outDir: native ? 'dist-native' : 'dist' },
    server: { port: 5173 },
  };
});
