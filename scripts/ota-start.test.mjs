// node --test scripts/ota-start.test.mjs
// The update module (src/platform/ota.ts) against a pretend phone: what the first seconds of a start do when Capacitor loads the page twice,
// and when the website answers late. The real thing runs on an emulator (android/ci/ota.sh); these are the cases it only meets by luck.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { build } from 'esbuild';

const SPEED = 200; // timers run this much faster
const fakes = {
  '@capacitor/core': 'export const registerPlugin = () => globalThis.__native;',
  '@capgo/capacitor-updater': 'export const CapacitorUpdater = globalThis.__updater;',
  './measure': 'export const S = {};',
  './site': "export const SITE_BASE = 'https://site.test/';",
};
const code = (
  await build({
    stdin: { contents: "import { startOta } from './ota'; globalThis.__done = startOta();", resolveDir: new URL('../src/platform', import.meta.url).pathname, loader: 'ts' },
    bundle: true,
    write: false,
    format: 'iife',
    plugins: [
      {
        name: 'fakes',
        setup(b) {
          b.onResolve({ filter: /.*/ }, (a) => (a.path in fakes ? { path: a.path, namespace: 'fake' } : undefined));
          b.onLoad({ filter: /.*/, namespace: 'fake' }, (a) => ({ contents: fakes[a.path] }));
        },
      },
    ],
  })
).outputFiles[0].text;

const BUILTIN = { id: 'builtin', version: '0.1.0+aaaaaaa', status: 'success', downloaded: '1970', checksum: '' };
const NEW = { id: 'x1', version: 'bbbbbbb', status: 'pending', downloaded: '2026', checksum: '' };
const OLD = { id: 'x0', version: 'ccccccc', status: 'success', downloaded: '2025', checksum: '' };

/** A phone: what survives a page (storage, the plugin's bundles) and what survives only inside one app process (the cold-start answer). */
function phone({ running = BUILTIN, bundles = [], manifest = null, answers = [] } = {}) {
  const store = new Map();
  const p = { store, running, bundles: [...bundles], asked: false, calls: [], log: [], fetches: 0 };
  p.newProcess = () => (p.asked = false);
  /** Loads the page. `dieAt`: the page is replaced at this point, so nothing it does afterwards counts. */
  p.page = (dieAt) => {
    let dead = false;
    const never = new Promise(() => {});
    const reach = (at) => (dieAt === at && (dead = true), dead);
    const native = (at, f) => async (...a) => {
      if (dead) return never;
      const r = f(...a);
      return reach(at) ? never : r;
    };
    const w = {
      console: { log: (m) => dead || p.log.push(m.replace('[postique] ota: ', '')) },
      localStorage: {
        getItem: (k) => store.get(k) ?? null,
        setItem: (k, v) => dead || store.set(k, String(v)),
        removeItem: (k) => dead || store.delete(k),
      },
      setTimeout: (f, ms) => setTimeout(f, ms / SPEED),
      clearTimeout,
      addEventListener() {},
      AbortController,
      URL,
      Date,
      __APP_BUILD__: `0.1.0+${p.running.id === 'builtin' ? 'aaaaaaa' : p.running.version}`,
      __COMMIT_TIME__: 1,
      __NATIVE_API__: 5,
      __native: {
        getInfo: native('info', () => {
          const coldStart = !p.asked;
          p.asked = true;
          return { nativeApi: 5, otaBase: 'https://site.test/ota/', otaTest: false, coldStart };
        }),
      },
      __updater: {
        list: native('list', () => ({ bundles: p.bundles })),
        current: native('current', () => ({ bundle: p.running })),
        getFailedUpdate: native('failed', () => null),
        delete: native('delete', ({ id }) => void (p.bundles = p.bundles.filter((b) => b.id !== id))),
        set: native('set', ({ id }) => ((p.running = p.bundles.find((b) => b.id === id)), p.calls.push(`set ${p.running.version}`))),
        reset: native('reset', () => ((p.running = BUILTIN), p.calls.push('reset'))),
        download: native('download', ({ version }) => (p.calls.push(`download ${version}`), { id: 'dl', version, checksum: '' })),
      },
      fetch: async (url, { signal }) => {
        p.fetches++;
        const how = answers.shift() ?? 'ok';
        if (how === 'slow') await new Promise((_, no) => signal.addEventListener('abort', () => no(new Error('The user aborted a request.'))));
        if (how === 'offline' || !manifest) throw new Error('Failed to fetch');
        return { ok: true, status: 200, json: async () => manifest };
      },
    };
    w.window = w.globalThis = w;
    vm.runInNewContext(code, w);
    return Promise.race([w.__done, new Promise((r) => setTimeout(r, 600))]);
  };
  return p;
}
const manifest = (o = {}) => ({ sha: 'bbbbbbb', nativeApi: 5, url: 'b.zip', sha256: '0'.repeat(64), size: 9, commitTime: 9, ...o });

for (const at of ['info', 'list', 'current'])
  test(`a page replaced at "${at}" leaves the waiting update to the page after it`, async () => {
    const p = phone({ running: OLD, bundles: [OLD, NEW], manifest: manifest() });
    await p.page(at);
    assert.deepEqual(p.calls, []);
    await p.page();
    assert.deepEqual(p.calls, ['set bbbbbbb']);
  });

for (const at of ['info', 'current'])
  test(`a page replaced at "${at}" does not lose an emergency reset`, async () => {
    const p = phone({ running: OLD, bundles: [OLD], manifest: manifest({ reset: true }) });
    p.store.set('postique.ota.reset', 'true');
    await p.page(at);
    await p.page();
    assert.deepEqual(p.calls, ['reset']);
  });

test('after a reset the built-in bundle stays quiet: no second reset at the next starts', async () => {
  const p = phone({ running: OLD, bundles: [OLD], manifest: manifest({ reset: true }) });
  await p.page();
  await p.page();
  assert.deepEqual(p.calls, []); // seen while running: never under the user's hands
  for (let k = 0; k < 4; k++) {
    p.newProcess();
    await p.page();
    await p.page();
  }
  assert.deepEqual(p.calls, ['reset']);
});

test('a page loaded again later in the same process switches nothing', async () => {
  const p = phone({ running: OLD, bundles: [OLD], manifest: manifest() });
  await p.page();
  p.bundles.push(NEW);
  await p.page();
  assert.ok(!p.calls.includes('set bbbbbbb'), p.calls.join());
});

test('a note left by a start that was killed long ago does not make a later page cold', async () => {
  const p = phone({ running: OLD, bundles: [OLD, NEW], manifest: manifest() });
  p.asked = true;
  p.store.set('postique.ota.starting', String(Date.now() - 3600_000));
  await p.page();
  assert.deepEqual(p.calls, []);
});

test('the website answers too late once: asked again in the same start', async () => {
  const p = phone({ manifest: manifest(), answers: ['slow'] });
  await p.page();
  assert.deepEqual(p.calls, ['download bbbbbbb']);
  assert.equal(p.fetches, 2);
});

test('offline: two tries, then it lets go', async () => {
  const p = phone({ answers: ['offline', 'offline', 'offline'] });
  await p.page();
  assert.equal(p.fetches, 2);
  assert.equal(p.log.at(-1), 'check done');
});
