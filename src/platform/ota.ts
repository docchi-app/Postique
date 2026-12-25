/**
 * Web updates over the air, app only (docs/team/features/ota-updates.md). Never imported by the website build (main.tsx, MeasureSheet and
 * measureReport reach it only behind `__NATIVE_BUILD__`).
 *
 * The app ships its own copy of the web build. On launch, once Home is on screen, this module reads a small manifest from the website
 * (ota/dev/v<nativeApi>/manifest.json on GitHub Pages), and if it names a newer bundle that this APK can run, downloads the zip, checks its
 * sha256 and leaves it downloaded (status 'pending') with @capgo/capacitor-updater in manual mode (no call to the plugin vendor's cloud: see
 * capacitor.config.ts). It is never queued with the plugin's `next()`: the plugin would switch to it whenever the app goes to the background,
 * and on Android 14+ a photo picker or the share sheet counts as that. Instead, the first thing a COLD START (a new app process, told by the
 * NativeInfo plugin) does is `set()` the newest downloaded bundle. A bundle must call `otaReady()` (Home's first frame) within 10 s, or the
 * plugin rolls back to the previous one and this module remembers the failed sha so it is not fetched again.
 *
 * Everything here sits in its own try/catch and starts before React, so a bundle whose screens fail to render can still fetch a fixed one.
 */
import { coldStartDone, nativeInfo, type NativeInfo } from './nativeInfo';
import { SITE_BASE } from './site';
import { CapacitorUpdater } from '@capgo/capacitor-updater';
import { S } from './measure';


export type Manifest = {
  sha: string;
  nativeApi: number;
  url: string;
  sha256: string;
  size: number;
  created?: string;
  /** When the commit was made (unix seconds). A bundle is only taken if it is not older than the one running (the APK may be newer than the website). */
  commitTime: number;
  /** Kill switch: stop updating (bundles already installed stay). */
  disabled?: boolean;
  /** Everyone goes back to the bundle built into the APK, and stays there while this is set. */
  reset?: boolean;
};

/** The only place updates come from (release builds). The emulator test points a debug build elsewhere (NativeInfo.otaTest). */
const PAGES_BASE = SITE_BASE + 'ota/';
const CHANNEL = 'dev';
const MAX_ZIP = 60 * 1024 * 1024;
/** Home has this long to appear before the update check starts anyway (a bundle whose screens fail to render must still be able to fetch a fix). */
const HOME_WAIT_MS = 12000;
/** The pause before the second and last try when the website did not answer. */
const RETRY_MS = 5000;
const LOG_KEY = 'postique.ota.log';
const BAD_KEY = 'postique.ota.bad';
const PENDING_KEY = 'postique.ota.pending';
const UPDATED_KEY = 'postique.ota.updated';
const SEEN_KEY = 'postique.ota.seen';
/** Set when the manifest asks for a reset; done at the next cold start. */
const RESET_KEY = 'postique.ota.reset';
/** Download failures per sha: after 3, the sha is left alone (a download is ~14 MB, maybe on mobile data). */
const FAILS_KEY = 'postique.ota.fails';
const MAX_FAILS = 3;
const RESET_BY_HAND_KEY = 'postique.ota.resetbyhand';
/** 'disabled' or 'reset' once the manifest has said so: a bundle downloaded earlier must not start at a cold start while a switch is on. Cleared when the manifest no longer says it. */
const SWITCH_KEY = 'postique.ota.switch';

/** The short commit this bundle was built from (`__APP_BUILD__` is `<package version>+<sha>`). */
const MY_SHA = __APP_BUILD__.split('+')[1] ?? '';
const MY_TIME = typeof __COMMIT_TIME__ === 'number' ? __COMMIT_TIME__ : 0;

function load<T>(key: string, empty: T): T {
  try {
    return (JSON.parse(localStorage.getItem(key) || 'null') as T) ?? empty;
  } catch {
    return empty;
  }
}
function save(key: string, v: unknown) {
  try {
    if (v == null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* storage may be blocked */
  }
}

/** One line in the panel's update log and in logcat (the emulator test reads these). */
function log(msg: string) {
  console.log(`[postique] ota: ${msg}`);
  const lines = load<string[]>(LOG_KEY, []);
  lines.push(`${new Date().toISOString().slice(5, 19).replace('T', ' ')} ${msg}`);
  save(LOG_KEY, lines.slice(-30));
}

const infoReady = nativeInfo();

/** The bundle inside the APK. The plugin gives it the id 'builtin'; its version is the app's own ("0.1.0+<sha>"). */
const isBuiltin = (b: { id: string; version: string }) => b.id === 'builtin' || b.version === 'builtin';

// ---- Ready signal ---------------------------------------------------------------------------------------------------------------------
let readyDone = false;
let readyResolve: () => void = () => {};
const homeReady = new Promise<void>((r) => (readyResolve = r));
window.addEventListener('pq-home-ready', () => void otaReady());
if (S.homeReadyMs) void otaReady();

/**
 * Home's first frame is up: tell the plugin this bundle works (without this it rolls back). Called through the `pq-home-ready` event
 * (measure.ts markHomeReady), never earlier than that.
 */
async function otaReady() {
  if (readyDone) return;
  readyDone = true;
  readyResolve();
  try {
    const i = await infoReady;
    // A bundle that needs more native code than this APK has must not stay (the check below never installs one; this is the second lock).
    if (typeof __NATIVE_API__ === 'number' && __NATIVE_API__ > i.nativeApi) {
      log(`this bundle needs native API ${__NATIVE_API__}, the app has ${i.nativeApi}: back to the built-in one`);
      await CapacitorUpdater.reset();
      return;
    }
    await CapacitorUpdater.notifyAppReady();
    const cur = (await CapacitorUpdater.current()).bundle;
    log(`ready, running ${MY_SHA} (plugin says ${cur.version})`);
    const pending = load<{ sha: string; from: string } | null>(PENDING_KEY, null);
    if (pending && pending.sha === MY_SHA) {
      save(UPDATED_KEY, pending);
      save(PENDING_KEY, null);
      log(`updated to ${MY_SHA} (from ${pending.from})`);
    }
  } catch (e) {
    log(`notifyAppReady failed: ${msgOf(e)}`);
  }
}

const msgOf = (e: unknown) => (e instanceof Error ? e.message : String(e));

// ---- At start: what happened since the last launch ------------------------------------------------------------------------------------
/** Failed bundles the plugin keeps (autoDeleteFailed is off, see capacitor.config.ts): their record lives in the plugin, not only in localStorage, so a kill right after the rollback cannot lose it. */
const KEEP_FAILED = 3;

async function reconcile() {
  const failed = await CapacitorUpdater.getFailedUpdate();
  if (failed?.bundle) {
    const sha = failed.bundle.version;
    const bad = load<string[]>(BAD_KEY, []);
    if (!bad.includes(sha)) save(BAD_KEY, [...bad, sha].slice(-20));
    log(`bundle ${sha} did not start and was rolled back; not fetching it again`);
    const pending = load<{ sha: string } | null>(PENDING_KEY, null);
    if (pending?.sha === sha) save(PENDING_KEY, null);
  }
  // Every failed bundle still on the phone is a sha not to fetch again. Keep the newest few (their zips are ~12 MB each), delete the rest.
  const errors = (await CapacitorUpdater.list()).bundles.filter((b) => b.status === 'error').sort((a, b) => b.downloaded.localeCompare(a.downloaded));
  if (errors.length) save(BAD_KEY, [...new Set([...load<string[]>(BAD_KEY, []), ...errors.map((b) => b.version)])].slice(-20));
  for (const b of errors.slice(KEEP_FAILED)) await CapacitorUpdater.delete({ id: b.id }).catch(() => {});
}

// ---- The check ------------------------------------------------------------------------------------------------------------------------
function validManifest(m: unknown): m is Manifest {
  const x = m as Manifest;
  return (
    !!x &&
    typeof x.sha === 'string' &&
    /^[0-9a-f]{7,40}$/.test(x.sha) &&
    Number.isInteger(x.nativeApi) &&
    typeof x.url === 'string' &&
    typeof x.sha256 === 'string' &&
    /^[0-9a-f]{64}$/.test(x.sha256) &&
    typeof x.size === 'number' &&
    typeof x.commitTime === 'number'
  );
}

type Fetched = { m: Manifest } | { why: string; /** No answer at all: worth another try. */ again?: boolean };

/** Reads and checks the manifest. `why` says what went wrong (for the log). */
async function fetchManifest(i: NativeInfo, ms: number): Promise<Fetched> {
  // The address is pinned: the website's ota folder, or (debug build for the emulator test only) the test server it was built with.
  if (i.otaBase !== PAGES_BASE && !i.otaTest) return { why: `refusing update address ${i.otaBase}` };
  const ctl = new AbortController();
  const timer = window.setTimeout(() => ctl.abort(), ms);
  try {
    const res = await fetch(`${i.otaBase}${CHANNEL}/v${i.nativeApi}/manifest.json?t=${Date.now()}`, { cache: 'no-store', signal: ctl.signal });
    if (res.status === 404) return { why: 'no update channel published yet' };
    if (!res.ok) return { why: `manifest: http ${res.status}` };
    const m: unknown = await res.json();
    return validManifest(m) ? { m } : { why: 'manifest is not valid; ignored' };
  } catch (e) {
    return { why: `manifest not reachable (${msgOf(e)}); staying on ${MY_SHA}`, again: true };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * What the manifest's kill switches mean for this phone: remembered (the cold start reads it before it can ask), and everything downloaded
 * before the switch was set is thrown away. A reset is carried out at the next cold start, never under the user's hands.
 */
async function noteSwitch(m: Manifest) {
  if (m.reset || m.disabled) {
    save(SWITCH_KEY, m.reset ? 'reset' : 'disabled');
    save(PENDING_KEY, null);
    const { bundles } = await CapacitorUpdater.list();
    for (const b of bundles) if (b.status === 'pending') await CapacitorUpdater.delete({ id: b.id }).catch(() => {});
  } else save(SWITCH_KEY, null);
  if (m.reset && !isBuiltin((await CapacitorUpdater.current()).bundle) && !load<boolean>(RESET_KEY, false)) {
    log('manifest says reset: back to the built-in bundle at the next cold start');
    save(RESET_KEY, true);
  }
}

async function check(i: NativeInfo) {
  const manifestUrl = `${i.otaBase}${CHANNEL}/v${i.nativeApi}/manifest.json`;
  let r = await fetchManifest(i, 10000);
  if ('why' in r && r.again) {
    // Asked once per start, so one slow answer (a phone still busy opening Home, a weak network) would cost the whole start: ask once more.
    log(r.why);
    await new Promise((ok) => window.setTimeout(ok, RETRY_MS));
    r = await fetchManifest(i, 20000);
  }
  if ('why' in r) return log(r.why);
  const m = r.m;
  save(SEEN_KEY, m.sha);
  await noteSwitch(m);
  if (m.reset) return;
  if (m.disabled) return log('updates are switched off in the manifest');
  if (m.nativeApi > i.nativeApi) return log(`bundle ${m.sha} needs native API ${m.nativeApi}, this app has ${i.nativeApi}: not downloading`);
  if (m.sha === MY_SHA) return;
  if (m.commitTime < MY_TIME) return log(`bundle ${m.sha} is older than the running one (${MY_SHA}): ignored`);
  if (load<string[]>(BAD_KEY, []).includes(m.sha)) return log(`bundle ${m.sha} failed here before: skipped`);

  // The zip must sit in the same folder tree as the manifest (host and path pinned), and be https unless this is the test build.
  const zip = new URL(m.url, manifestUrl);
  if (!zip.href.startsWith(i.otaBase) || (!i.otaTest && zip.protocol !== 'https:')) return log(`bundle address ${zip.href} is outside ${i.otaBase}: refused`);
  if (m.size > MAX_ZIP) return log(`bundle is ${m.size} bytes: refused`);

  // Already downloaded and waiting for a cold start (or a failed bundle's record): nothing to fetch.
  const have = (await CapacitorUpdater.list()).bundles.find((x) => x.version === m.sha && x.status === 'pending');
  if (have) return;
  const fails = load<Record<string, number>>(FAILS_KEY, {});
  if ((fails[m.sha] ?? 0) >= MAX_FAILS) return log(`bundle ${m.sha} failed to download ${MAX_FAILS} times: given up`);
  const failed = (why: string) => {
    save(FAILS_KEY, { ...fails, [m.sha]: (fails[m.sha] ?? 0) + 1 });
    log(why);
  };

  log(`downloading ${m.sha} (${(m.size / 1048576).toFixed(1)} MB)`);
  let b;
  try {
    // The plugin checks the sha256 while it unpacks and throws on a mismatch.
    b = await CapacitorUpdater.download({ url: zip.href, version: m.sha, checksum: m.sha256 });
  } catch (e) {
    return failed(`download of ${m.sha} failed (${msgOf(e)}); discarded`);
  }
  if (b.checksum && b.checksum.toLowerCase() !== m.sha256) {
    await CapacitorUpdater.delete({ id: b.id }).catch(() => {});
    return failed(`checksum of ${m.sha} does not match the manifest; discarded`);
  }
  save(PENDING_KEY, { sha: m.sha, from: MY_SHA });
  save(RESET_BY_HAND_KEY, null);
  log(`downloaded ${m.sha}; it starts the next time the app is opened from cold (closed, then opened)`);
}

/**
 * Keeps the newest downloaded bundle and the running one; deletes older downloads that were superseded. Failed ones are kept (reconcile).
 * Not while the running bundle is still on probation (the plugin may need to roll back to the previous one).
 */
async function prune() {
  if (!readyDone) return;
  const { bundles } = await CapacitorUpdater.list();
  const cur = (await CapacitorUpdater.current()).bundle;
  const newest = bundles.filter((b) => b.status === 'pending').sort((a, b) => b.downloaded.localeCompare(a.downloaded))[0];
  for (const b of bundles) {
    if (b.id === cur.id || b.id === newest?.id || b.status === 'error' || b.status === 'downloading') continue;
    await CapacitorUpdater.delete({ id: b.id }).catch(() => {});
  }
}

/** The first thing a cold start does: go to the manifest's reset, or the newest downloaded bundle. Resolves only if nothing was applied (the page reloads otherwise). */
async function applyAtColdStart(i: NativeInfo) {
  // Something is waiting to be applied: ask the website first (briefly), so a kill switch set since the download is honoured before it is too late.
  const waiting = (await CapacitorUpdater.list()).bundles.some((b) => b.status === 'pending');
  if (waiting || load<boolean>(RESET_KEY, false)) {
    const r = await fetchManifest(i, 4000);
    if ('m' in r) await noteSwitch(r.m);
  }
  if (load<boolean>(RESET_KEY, false)) {
    // The wish is forgotten only once the built-in bundle really runs: a page that is replaced half way must not lose an emergency reset.
    if (!isBuiltin((await CapacitorUpdater.current()).bundle)) {
      log('cold start: reset to the built-in bundle');
      coldStartDone();
      try {
        await CapacitorUpdater.reset();
        return;
      } catch (e) {
        return log(`reset failed (${msgOf(e)}); tried again at the next cold start`);
      }
    }
    save(RESET_KEY, null);
  }
  if (load<string | null>(SWITCH_KEY, null)) return log(`cold start: updates are switched off (${load<string>(SWITCH_KEY, '')}); not switching bundles`);
  const bad = load<string[]>(BAD_KEY, []);
  const { bundles } = await CapacitorUpdater.list();
  const cur = (await CapacitorUpdater.current()).bundle;
  const staged = bundles
    .filter((b) => b.status === 'pending' && b.id !== cur.id && !bad.includes(b.version))
    .sort((a, b) => b.downloaded.localeCompare(a.downloaded))[0];
  if (!staged) return;
  log(`cold start: switching to ${staged.version}`);
  coldStartDone();
  try {
    await CapacitorUpdater.set({ id: staged.id });
  } catch (e) {
    log(`switching to ${staged.version} failed (${msgOf(e)}); discarded`);
    await CapacitorUpdater.delete({ id: staged.id }).catch(() => {});
  }
}

/** Called once from main.tsx before React renders. Never throws. */
export async function startOta() {
  try {
    const i = await infoReady;
    log(`start: running ${MY_SHA}, native API ${i.nativeApi}${i.coldStart ? ' (cold start)' : ''}`);
    try {
      if (i.coldStart) await applyAtColdStart(i);
    } finally {
      coldStartDone();
    }
    // A plugin call that never answers must not keep the update check from running.
    await Promise.race([reconcile(), new Promise((r) => window.setTimeout(r, 8000))]);
    log('startup bookkeeping done');
    await Promise.race([homeReady, new Promise((r) => window.setTimeout(r, HOME_WAIT_MS))]);
    log('checking for an update');
    try {
      await check(i);
      await prune();
    } finally {
      // The emulator test waits for this before it changes what the server says.
      log('check done');
    }
  } catch (e) {
    log(`error: ${msgOf(e)}`);
  }
}

// ---- For the measurement panel --------------------------------------------------------------------------------------------------------
export type OtaState = { running: string; plugin: string; nativeApi: number; pending: string; updated: string; log: string[]; resetByHand: boolean };

export async function otaState(): Promise<OtaState> {
  const i = await infoReady;
  const cur = (await CapacitorUpdater.current()).bundle;
  const next = (await CapacitorUpdater.list()).bundles.filter((b) => b.status === 'pending').sort((a, b) => b.downloaded.localeCompare(a.downloaded))[0];
  const u = load<{ sha: string; from: string } | null>(UPDATED_KEY, null);
  return {
    running: MY_SHA,
    plugin: isBuiltin(cur) ? `builtin+${MY_SHA}` : cur.version,
    nativeApi: i.nativeApi,
    pending: next?.version ?? '',
    updated: u && u.sha === MY_SHA ? `Updated to ${u.sha} (from ${u.from})` : '',
    log: load<string[]>(LOG_KEY, []),
    resetByHand: load<boolean>(RESET_BY_HAND_KEY, false),
  };
}

/** The panel's "Reset to built-in" button: the app reloads on the bundle that came in the APK. */
export async function resetToBuiltin() {
  log('reset to built-in by hand');
  save(RESET_BY_HAND_KEY, true);
  save(UPDATED_KEY, null);
  save(PENDING_KEY, null);
  // Stay on the built-in bundle: the newest bundle the website offers, and the one just left, are not fetched again (a newer one is).
  save(RESET_KEY, null);
  const onBuiltin = isBuiltin((await CapacitorUpdater.current()).bundle);
  const skip = [load<string>(SEEN_KEY, ''), onBuiltin ? '' : MY_SHA].filter(Boolean);
  save(BAD_KEY, [...new Set([...load<string[]>(BAD_KEY, []), ...skip])].slice(-20));
  await CapacitorUpdater.reset();
}
