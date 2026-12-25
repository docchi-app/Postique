/*
 * Music W3a, M1: the library + the player + the hosting (AC-A1, AC-A2, AC-A3). Against a built site:
 *   npm run build && npx vite preview --port 4173 &  node qa/music-lib.mjs
 * The network under /music/v1/ is mocked from the committed music/v1 folder (counted, can be cut or changed), so nothing leaves the machine.
 * Reads the library and the player through window.__pqMusic (on with localStorage['postique.dev.hooks'] = '1').
 */
import './shell-on.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { launch, makeChecker, URL_, tmpProfile } from './drafts-lib.mjs';

const FIX = path.resolve(import.meta.dirname, '../music/v1');
const { st, check } = makeChecker();
const index = JSON.parse(fs.readFileSync(path.join(FIX, 'index.json'), 'utf8'));
const ID = index.tracks[0].id;

/** A browser whose /music/v1/ is served from the fixtures. `net` can be changed by the test: online, offline, or another index. */
async function boot(opts = {}) {
  const b = await launch({ ...opts, init: "try{localStorage.setItem('postique.dev.hooks', '1');" + (opts.extra ?? '') + '}catch(e){}' });
  const net = { on: !opts.offline, index: null, hits: {} };
  await b.ctx.route('**/music/v1/**', async (route) => {
    const name = route.request().url().split('/music/v1/')[1].split('?')[0];
    net.hits[name] = (net.hits[name] || 0) + 1;
    if (!net.on) return route.abort('internetdisconnected');
    if (name === 'index.json') return route.fulfill({ status: 200, contentType: 'application/json', body: net.index ?? fs.readFileSync(path.join(FIX, name)) });
    const f = path.join(FIX, name);
    if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: 'no' });
    return route.fulfill({ status: 200, contentType: name.endsWith('.m4a') ? 'audio/mp4' : 'application/json', body: fs.readFileSync(f) });
  });
  await b.page.goto(URL_);
  await b.page.waitForSelector('.grid .card');
  await b.page.mouse.click(5, 5); // a gesture, so audio may start
  await b.page.waitForFunction(() => !!window.__pqMusic, null, { timeout: 8000 });
  return { ...b, net };
}
const songs = (net) => Object.keys(net.hits).filter((k) => k.endsWith('.m4a')).length;
const maps = (net) => Object.keys(net.hits).filter((k) => /\.[0-9a-f]{8}\.json$/.test(k)).length;
const lib = (page, fn, arg) => page.evaluate(`(async () => { const L = window.__pqMusic.library, P = window.__pqMusic.player; return (${fn.toString()})(L, P, ${JSON.stringify(arg ?? null)}); })()`);

/* ---------- AC-A1: hosting ---------- */
try {
  execSync('node scripts/music-index.mjs --check --dir music/v1', { stdio: 'pipe' });
  check('A1 --check passes on music/v1', true);
} catch (e) {
  check('A1 --check passes on music/v1', false, String(e.stdout || e));
}
{
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pq-mv1-'));
  const t = path.join(tmp, 'v1');
  fs.cpSync(FIX, t, { recursive: true });
  const run = () => {
    try {
      execSync(`node scripts/music-index.mjs --check --dir ${t}`, { stdio: 'pipe' });
      return true;
    } catch {
      return false;
    }
  };
  const f = path.join(t, index.tracks[0].file);
  const orig = fs.readFileSync(f);
  const bad = Buffer.from(orig);
  bad[100] ^= 1;
  fs.writeFileSync(f, bad);
  check('A1 --check fails when a fixture byte changes', !run());
  fs.writeFileSync(f, orig);
  check('A1 --check passes again when restored', run());
  fs.rmSync(path.join(t, index.tracks[1].map));
  check('A1 --check fails when a referenced file is deleted', !run());
  fs.rmSync(tmp, { recursive: true, force: true });
}
{
  // The Pages steps run locally: the folder is copied next to the site, and the app build never holds it.
  const root = path.resolve(import.meta.dirname, '..');
  const dist = path.join(root, 'dist');
  const hadIndex = fs.existsSync(path.join(dist, 'index.html'));
  check('A1 dist/ is a built site (npm run build ran)', hadIndex);
  const probe = fs.mkdtempSync(path.join(os.tmpdir(), 'pq-pages-'));
  fs.mkdirSync(path.join(probe, 'music'), { recursive: true });
  fs.cpSync(FIX, path.join(probe, 'music', 'v1'), { recursive: true });
  let ok = false;
  try {
    execSync(`node scripts/music-index.mjs --check --dir ${path.join(probe, 'music/v1')}`, { stdio: 'pipe' });
    ok = fs.existsSync(path.join(probe, 'music/v1/index.json'));
  } catch {
    /* ok stays false */
  }
  check('A1 after the pages steps dist/music/v1/index.json exists and checks', ok);
  fs.rmSync(probe, { recursive: true, force: true });
  const yml = fs.readFileSync(path.join(root, '.github/workflows/pages.yml'), 'utf8');
  check('A1 pages.yml copies music/v1 and runs --check', /cp -r music\/v1 dist\/music\/v1/.test(yml) && /music-index\.mjs --check --dir dist\/music\/v1/.test(yml));
  const grepNative = (dir) => {
    if (!fs.existsSync(dir)) return null;
    const hits = [];
    const walk = (d) => {
      for (const n of fs.readdirSync(d, { withFileTypes: true })) {
        const p = path.join(d, n.name);
        if (n.isDirectory()) {
          if (n.name === 'music') hits.push(p);
          walk(p);
        } else if (n.name.endsWith('.m4a')) hits.push(p);
      }
    };
    walk(dir);
    return hits;
  };
  check('A1 dist/ (built site, before the pages steps) has no m4a or music/ path', (grepNative(dist) ?? []).length === 0);
  try {
    execSync('npm run build:native', { cwd: root, stdio: 'pipe' });
    const hits = grepNative(path.join(root, 'dist-native'));
    check('A1 dist-native has no m4a and no music/ path', hits && hits.length === 0, (hits || []).join(','));
    const out = fs.mkdtempSync(path.join(os.tmpdir(), 'pq-ota-'));
    execSync(`node scripts/ota-pack.mjs --dir dist-native --out ${out} --sha abc1234 --live ""`, { cwd: root, stdio: 'pipe' });
    const zips = [];
    const find = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((n) => (n.isDirectory() ? find(path.join(d, n.name)) : n.name.endsWith('.zip') && zips.push(path.join(d, n.name))));
    find(out);
    const listing = zips.map((z) => execSync(`unzip -Z1 "${z}"`).toString()).join('\n');
    check('A1 the OTA zip exists and holds no m4a and no music/ path', zips.length > 0 && !/\.m4a|(^|\/)music\//m.test(listing), `${zips.length} zip(s)`);
    fs.rmSync(out, { recursive: true, force: true });
  } catch (e) {
    check('A1 native build + OTA pack ran', false, String(e.stderr || e).slice(0, 300));
  }
}

/* ---------- AC-A2: library ---------- */
{
  const b = await boot({ dir: tmpProfile('lib1') });
  const { page, net } = b;
  const n = await lib(page, async (L) => (await L.loadIndex()).length);
  check('A2 the index loads', n === index.tracks.length, n);
  check('A2 the first open fetched the index once', net.hits['index.json'] === 1, net.hits['index.json']);
  await lib(page, (L) => L.loadIndex());
  check('A2 a second open within 6 h fetched nothing', net.hits['index.json'] === 1, net.hits['index.json']);
  const s1 = await lib(page, (L) => L.fetchOwnSong(L.ownSongs()[0].id).then((s) => ({ id: s.id, beats: s.beats?.length, peaks: s.peaks?.length, status: s.status })));
  check('A2 a first play downloads exactly 1 m4a + 1 json', songs(net) === 1 && maps(net) === 1, `${songs(net)} m4a, ${maps(net)} json`);
  check('A2 the song is ready with beats and 480 peaks', s1.status === 'ready' && s1.beats > 30 && s1.peaks === 480, JSON.stringify(s1));
  await lib(page, (L, P, id) => L.trackBytes(id), s1.id);
  await lib(page, (L, P, id) => L.trackMap(id), s1.id);
  check('A2 a second play downloads nothing', songs(net) === 1 && maps(net) === 1);
  const dbs = await page.evaluate(() => indexedDB.databases());
  const dv = dbs.find((d) => d.name === 'postique-drafts');
  check('A2 postique-music exists and postique-drafts is still version 1 (or not yet created)', dbs.some((d) => d.name === 'postique-music') && (!dv || dv.version === 1), JSON.stringify(dbs));
  await b.page.reload();
  await page.waitForFunction(() => !!window.__pqMusic, null, { timeout: 8000 });
  // offline after one download: index + the cached track come from the phone, an uncached track is refused
  net.on = false;
  const off = await lib(page, async (L, P) => {
    const list = await L.loadIndex(true);
    const have = await L.isCached(L.ownSongs()[0].id);
    const song = L.ownSongs()[0];
    let other = 'played';
    try {
      await L.fetchOwnSong(L.ownSongs()[1].id);
    } catch {
      other = 'refused';
    }
    await P.play(await L.fetchOwnSong(song.id), { tag: 'prev', from: song.hook, to: Math.min(song.hook + 30, song.length) });
    return { n: list.length, have, other, st: L.indexState(), playing: P.state().playing, statuses: L.ownSongs().map((s) => s.status) };
  });
  check('A2 offline: the index comes from the cache', off.n === index.tracks.length && off.st === 'ready', JSON.stringify(off));
  check('A2 offline: the cached track plays', off.have && off.playing, JSON.stringify(off));
  check('A2 offline: an uncached track is refused and listed remote', off.other === 'refused' && off.statuses.filter((s) => s === 'remote').length === index.tracks.length - 1, JSON.stringify(off));
  // schema 2 -> last good index, no error
  net.on = true;
  net.index = JSON.stringify({ schema: 2, rev: 9, updated: '2030-01-01', tracks: [] });
  const sch = await lib(page, async (L) => ({ n: (await L.loadIndex(true)).length, st: L.indexState() }));
  check('A2 schema 2: the last good index is used, no error', sch.n === index.tracks.length && sch.st === 'ready', JSON.stringify(sch));
  // a bad entry is skipped, a hidden one is not listed but resolves
  const mod = JSON.parse(JSON.stringify(index));
  mod.tracks[1].hidden = true;
  mod.tracks.push({ id: 'broken', title: 'x' });
  mod.tracks[0].unknownField = 1;
  net.index = JSON.stringify(mod);
  const hid = await lib(page, async (L, P, ids) => {
    const list = await L.loadIndex(true);
    const g = await L.getOwnSong(ids.hidden, false);
    return { n: list.length, listedHidden: list.some((t) => t.id === ids.hidden), got: g && g.id, broken: list.some((t) => t.id === 'broken') };
  }, { hidden: mod.tracks[1].id });
  check('A2 a hidden track is not listed but getSong resolves it; a bad entry is skipped', hid.n === index.tracks.length - 1 && !hid.listedHidden && hid.got === mod.tracks[1].id && !hid.broken, JSON.stringify(hid));
  await b.close();
}
{
  const b = await boot({ offline: true });
  const r = await lib(b.page, async (L) => ({ n: (await L.loadIndex()).length, st: L.indexState() }));
  check('A2 offline with an empty DB: no index, state offline', r.n === 0 && r.st === 'offline', JSON.stringify(r));
  await b.close();
}
{
  // LRU at a 2 MB cap; a song a draft uses is never evicted
  const b = await boot({ extra: "localStorage.setItem('postique.dev.musiccap', '2000000');" });
  const { page } = b;
  await lib(page, (L) => L.loadIndex());
  const ids = index.tracks.map((t) => t.id);
  // a draft that uses ids[0]
  await page.evaluate(
    (id) =>
      new Promise((res, rej) => {
        const r = indexedDB.open('postique-drafts', 1);
        r.onupgradeneeded = () => {
          const d = r.result;
          if (!d.objectStoreNames.contains('drafts')) d.createObjectStore('drafts', { keyPath: 'id' });
          if (!d.objectStoreNames.contains('photos')) d.createObjectStore('photos', { keyPath: 'id' }).createIndex('draft', 'draftId');
        };
        r.onsuccess = () => {
          const t = r.result.transaction('drafts', 'readwrite');
          t.objectStore('drafts').put({ id: 'qa-pin', v: 1, tplId: 'w2-beatdump', status: 'draft', bytes: 1, updated: 1, photoIds: [], json: JSON.stringify({ reel: { music: { src: 'own', id, start: 0, sync: true, vol: 0.8 } } }) });
          t.oncomplete = () => (r.result.close(), res(true));
          t.onerror = () => rej(t.error);
        };
      }),
    ids[0],
  );
  for (const id of ids.slice(0, 5)) {
    await lib(page, (L, P, i) => L.trackBytes(i), id);
    await page.waitForTimeout(30);
  }
  const kept = await lib(page, (L) => L.cachedInfo().map((x) => x.id));
  const total = await lib(page, (L) => L.cachedInfo().reduce((n, x) => n + x.size, 0));
  const inDb = await page.evaluate(
    () =>
      new Promise((res) => {
        const r = indexedDB.open('postique-music');
        r.onsuccess = () => {
          const q = r.result.transaction('tracks').objectStore('tracks').getAllKeys();
          q.onsuccess = () => (r.result.close(), res(q.result));
        };
      }),
  );
  check('A2 LRU: the pinned song stays', kept.includes(ids[0]) && inDb.includes(ids[0]), kept.join());
  check('A2 LRU: the oldest unpinned song was evicted, the newest kept', !kept.includes(ids[1]) && kept.includes(ids[4]), kept.join());
  check('A2 LRU: the cache fits the cap (2 MB) and the DB agrees', total <= 2_000_000 && kept.length === inDb.length, `${total} bytes, ${kept.length}/${inDb.length}`);
  await b.close();
}

/* ---------- AC-A3: player ---------- */
{
  const b = await boot({});
  const { page } = b;
  await lib(page, (L) => L.loadIndex());
  const [a, c] = index.tracks;
  const one = await lib(page, async (L, P, ids) => {
    const sa = await L.fetchOwnSong(ids[0]);
    const sb = await L.fetchOwnSong(ids[1]);
    await P.play(sa, { tag: 'prev', from: 0, to: 20 });
    const first = P.state();
    await P.play(sb, { tag: 'prev', from: 0, to: 20 });
    const second = P.state();
    return { first: first.id + ':' + first.playing, second: second.id + ':' + second.playing };
  }, [a.id, c.id]);
  check('A3 starting B stops A (one source at a time)', one.first === a.id + ':true' && one.second === c.id + ':true', JSON.stringify(one));
  // clock vs the audio clock over a 30 s loop
  const loopSec = 30;
  const samples = await lib(page, async (L, P, ids) => {
    const s = await L.fetchOwnSong(ids[0]);
    const to = Math.min(ids[1] + 2, s.length);
    const from = 2;
    await P.play(s, { tag: 'reel', from, to, loop: true });
    const ctx = window.__pqMusic.ctx();
    const out = [];
    const t = performance.now();
    while (performance.now() - t < 31500) {
      await new Promise((r) => setTimeout(r, 250));
      out.push([ctx.currentTime, P.clock(), ctx.outputLatency || ctx.baseLatency || 0]);
    }
    P.stop();
    return { out, from, to };
  }, [a.id, loopSec]);
  const span = samples.to - samples.from;
  const lat = samples.out[0][2];
  // song time = from + ((currentTime - latency - t0) mod span): the offset (currentTime - clock) is constant mod span
  const off = (s) => (((s[0] - lat - (s[1] - samples.from)) % span) + span) % span;
  const o0 = off(samples.out[0]);
  const worst = Math.max(...samples.out.map((s) => Math.min(Math.abs(off(s) - o0), span - Math.abs(off(s) - o0))));
  const wrapped = samples.out.some((s, i) => i > 0 && s[1] < samples.out[i - 1][1]);
  check('A3 clock() tracks currentTime - latency within 1 frame over a loop', worst < 1 / 30, `${(worst * 1000).toFixed(1)} ms, ${samples.out.length} samples, wrapped=${wrapped}`);
  check('A3 the loop wrapped inside its range', samples.out.every((s) => s[1] >= samples.from - 0.001 && s[1] <= samples.to + 0.001) && wrapped);
  // visibility hidden -> paused
  const vis = await lib(page, async (L, P, ids) => {
    const s = await L.fetchOwnSong(ids[0]);
    await P.play(s, { tag: 'prev', from: 0, to: 20 });
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
    const r = P.state().playing;
    delete document.visibilityState;
    return r;
  }, [a.id]);
  check('A3 visibilitychange hidden pauses', vis === false);
  await b.close();
}
// B-048: a song on the phone whose index entry now names another map (the same audio) gets the new map, and the song is not downloaded again.
{
  const old = fs.readdirSync(FIX).filter((f) => f.startsWith(ID + '.') && f.endsWith('.json') && f !== index.tracks[0].map && !JSON.parse(fs.readFileSync(path.join(FIX, f), 'utf8')).hits);
  check('B048 fixture: the folder still holds the map this track had before hits', old.length === 1, old.join());
  const oldIndex = JSON.parse(JSON.stringify(index));
  oldIndex.tracks[0].map = old[0];
  const b = await boot({ dir: tmpProfile('lib-b048') });
  const { page, net } = b;
  net.index = JSON.stringify(oldIndex);
  await lib(page, (L) => L.loadIndex(true));
  const first = await lib(page, async (L, P, id) => { const s = await L.fetchOwnSong(id); return { hits: s.hits?.length ?? 0, beats: s.beats.length }; }, ID);
  check('B048 downloaded with the old map: no hits', first.hits === 0 && first.beats > 0 && songs(net) === 1, JSON.stringify(first));
  // An older app's record has no mapHash: drop it from the stored record, as a phone that cached the song before this change has it.
  await page.evaluate(() => new Promise((res, rej) => {
    const r = indexedDB.open('postique-music');
    r.onsuccess = () => {
      const t = r.result.transaction('tracks', 'readwrite');
      const st = t.objectStore('tracks');
      st.openCursor().onsuccess = (e) => { const c = e.target.result; if (c) { const v = c.value; delete v.mapHash; c.update(v); c.continue(); } };
      t.oncomplete = () => res();
      t.onerror = () => rej(t.error);
    };
    r.onerror = () => rej(r.error);
  }));
  await page.reload();
  await page.waitForFunction(() => !!window.__pqMusic, null, { timeout: 8000 });
  net.index = null; // the real (current) index, whose map has hits
  await lib(page, async (L) => { await L.loadIndex(); await L.loadIndex(true); }); // the app's own start-up load may still be in flight
  const mapsBefore = maps(net);
  const refreshed = await lib(page, async (L, P, id) => { const s = await L.fetchOwnSong(id); return { hits: s.hits?.length ?? 0, kinds: [...new Set((s.hits ?? []).map((h) => h.kind))].sort() }; }, ID);
  check('B048 a cached song gets the new map (hits) when the index names another map hash', refreshed.hits > 0 && refreshed.kinds.includes('drop'), JSON.stringify(refreshed));
  check('B048 the audio is not downloaded again', songs(net) === 1, JSON.stringify(Object.keys(net.hits)));
  check('B048 the new map was fetched once', maps(net) === mapsBefore + 1 && net.hits[index.tracks[0].map] === 1, JSON.stringify(net.hits));
  // It is stored: a new session needs no map request.
  await page.reload();
  await page.waitForFunction(() => !!window.__pqMusic, null, { timeout: 8000 });
  await lib(page, async (L) => { await L.loadIndex(); await L.loadIndex(true); });
  const again = await lib(page, async (L, P, id) => (await L.fetchOwnSong(id)).hits?.length ?? 0, ID);
  check('B048 the refreshed map is kept: hits after a reload, no second map request', again === refreshed.hits && net.hits[index.tracks[0].map] === 1 && songs(net) === 1, `${again} ${JSON.stringify(net.hits)}`);
  await b.close();
}
console.log(st.bad ? `\n${st.bad} of ${st.n} FAILED` : `\nall ${st.n} passed`);
process.exit(st.bad ? 1 : 0);
