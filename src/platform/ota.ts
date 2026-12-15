/**
 * Web updates over the air, app only (docs/team/features/ota-updates.md). Never imported by the website build (main.tsx, MeasureSheet and
 * measureReport reach it only behind `__NATIVE_BUILD__`).
 *
 * The app ships its own copy of the web build. On launch, once Home is on screen, this module reads a small manifest from the website
 * (ota/dev/v<nativeApi>/manifest.json on GitHub Pages), and if it names a newer bundle that this APK can run, downloads the zip, checks its
 * sha256 and queues it with @capgo/capacitor-updater in manual mode (no call to the plugin vendor's cloud: see capacitor.config.ts). The
 * plugin switches to the queued bundle when the app next goes to the background, never mid-session. A bundle must call `otaReady()` (Home's
 * first frame) within 10 s, or the plugin rolls back to the previous one and this module remembers the failed sha so it is not fetched again.
 *
 * Everything here sits in its own try/catch and starts before React, so a bundle whose screens fail to render can still fetch a fixed one.
 */
import { registerPlugin } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';
import { S } from './measure';

type NativeInfo = { nativeApi: number; otaBase: string; otaTest: boolean };
const Native = registerPlugin<{ getInfo(): Promise<NativeInfo> }>('NativeInfo');

export type Manifest = {
  sha: string;
  nativeApi: number;
  url: string;
  sha256: string;
  size: number;
  created?: string;
  /** When the commit was made (unix seconds). A bundle is only taken if it is newer than the one running (the APK may be newer than the website). */
  commitTime?: number;
  /** Kill switch: stop updating (bundles already installed stay). */
  disabled?: boolean;
  /** Everyone goes back to the bundle built into the APK, and stays there while this is set. */
  reset?: boolean;
};

/** The only place updates come from (release builds). The emulator test points a debug build elsewhere (NativeInfo.otaTest). */
const PAGES_BASE = 'https://docchi-app.github.io/Postique/ota/';
const CHANNEL = 'dev';
const MAX_ZIP = 60 * 1024 * 1024;
/** Home has this long to appear before the update check starts anyway (a bundle whose screens fail to render must still be able to fetch a fix). */
const HOME_WAIT_MS = 12000;
const LOG_KEY = 'postique.ota.log';
const BAD_KEY = 'postique.ota.bad';
const PENDING_KEY = 'postique.ota.pending';
const UPDATED_KEY = 'postique.ota.updated';
const SEEN_KEY = 'postique.ota.seen';

/** The short commit this bundle was built from (`__APP_BUILD__` is `<package version>+<sha>`). */
const MY_SHA = __APP_BUILD__.split('+')[1] ?? '';
const MY_TIME = typeof __COMMIT_TIME__ === 'number' ? __COMMIT_TIME__ : 0;
/** A healthy bundle that has painted something but not Home's label by now still says it is ready (the plugin's own deadline is 10 s). */
const READY_FALLBACK_MS = 7000;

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

const infoReady = Native.getInfo();

// ---- Ready signal ---------------------------------------------------------------------------------------------------------------------
let readyDone = false;
let readyResolve: () => void = () => {};
const homeReady = new Promise<void>((r) => (readyResolve = r));
window.addEventListener('pq-home-ready', () => void otaReady());
if (S.homeReadyMs) void otaReady();
window.setTimeout(() => {
  if (!readyDone && document.getElementById('root')?.childElementCount) void otaReady();
}, READY_FALLBACK_MS);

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
    typeof x.size === 'number'
  );
}

async function check(i: NativeInfo) {
  // The address is pinned: the website's ota folder, or (debug build for the emulator test only) the test server it was built with.
  if (i.otaBase !== PAGES_BASE && !i.otaTest) return log(`refusing update address ${i.otaBase}`);
  const manifestUrl = `${i.otaBase}${CHANNEL}/v${i.nativeApi}/manifest.json`;
  const ctl = new AbortController();
  const timer = window.setTimeout(() => ctl.abort(), 10000);
  let m: unknown;
  try {
    const res = await fetch(`${manifestUrl}?t=${Date.now()}`, { cache: 'no-store', signal: ctl.signal });
    if (res.status === 404) return log('no update channel published yet');
    if (!res.ok) return log(`manifest: http ${res.status}`);
    m = await res.json();
  } catch (e) {
    return log(`manifest not reachable (${msgOf(e)}); staying on ${MY_SHA}`);
  } finally {
    clearTimeout(timer);
  }
  if (!validManifest(m)) return log('manifest is not valid; ignored');

  save(SEEN_KEY, m.sha);
  const cur = (await CapacitorUpdater.current()).bundle;
  if (m.reset) {
    // Queued like any update: the plugin switches when the app goes to the background, never under the user's hands.
    if (cur.version !== 'builtin' && (await CapacitorUpdater.getNextBundle())?.id !== 'builtin') {
      log('manifest says reset: back to the built-in bundle when the app is next left');
      await CapacitorUpdater.next({ id: 'builtin' });
    }
    return;
  }
  if (m.disabled) return log('updates are switched off in the manifest');
  if (m.nativeApi > i.nativeApi) return log(`bundle ${m.sha} needs native API ${m.nativeApi}, this app has ${i.nativeApi}: not downloading`);
  if (m.sha === MY_SHA) return;
  if (m.commitTime && m.commitTime <= MY_TIME) return log(`bundle ${m.sha} is not newer than the running one (${MY_SHA}): ignored`);
  if (load<string[]>(BAD_KEY, []).includes(m.sha)) return log(`bundle ${m.sha} failed here before: skipped`);
  const next = await CapacitorUpdater.getNextBundle();
  if (next?.version === m.sha) return;

  // The zip must sit in the same folder tree as the manifest (host and path pinned), and be https unless this is the test build.
  const zip = new URL(m.url, manifestUrl);
  if (!zip.href.startsWith(i.otaBase) || (!i.otaTest && zip.protocol !== 'https:')) return log(`bundle address ${zip.href} is outside ${i.otaBase}: refused`);
  if (m.size > MAX_ZIP) return log(`bundle is ${m.size} bytes: refused`);

  log(`downloading ${m.sha} (${(m.size / 1048576).toFixed(1)} MB)`);
  let b;
  try {
    // The plugin checks the sha256 while it unpacks and throws on a mismatch.
    b = await CapacitorUpdater.download({ url: zip.href, version: m.sha, checksum: m.sha256 });
  } catch (e) {
    return log(`download of ${m.sha} failed (${msgOf(e)}); discarded`);
  }
  if (b.checksum && b.checksum.toLowerCase() !== m.sha256) {
    await CapacitorUpdater.delete({ id: b.id }).catch(() => {});
    return log(`checksum of ${m.sha} does not match the manifest; discarded`);
  }
  await CapacitorUpdater.next({ id: b.id });
  save(PENDING_KEY, { sha: m.sha, from: MY_SHA });
  log(`downloaded ${m.sha}; it starts the next time the app is reopened`);
}

/** Called once from main.tsx before React renders. Never throws. */
export async function startOta() {
  try {
    const i = await infoReady;
    log(`start: running ${MY_SHA}, native API ${i.nativeApi}`);
    // A plugin call that never answers must not keep the update check from running.
    await Promise.race([reconcile(), new Promise((r) => window.setTimeout(r, 8000))]);
    log('startup bookkeeping done');
    await Promise.race([homeReady, new Promise((r) => window.setTimeout(r, HOME_WAIT_MS))]);
    log('checking for an update');
    await check(i);
  } catch (e) {
    log(`error: ${msgOf(e)}`);
  }
}

// ---- For the measurement panel --------------------------------------------------------------------------------------------------------
export type OtaState = { running: string; plugin: string; nativeApi: number; pending: string; updated: string; log: string[] };

export async function otaState(): Promise<OtaState> {
  const i = await infoReady;
  const cur = (await CapacitorUpdater.current()).bundle;
  const next = await CapacitorUpdater.getNextBundle();
  const u = load<{ sha: string; from: string } | null>(UPDATED_KEY, null);
  return {
    running: MY_SHA,
    plugin: cur.version === 'builtin' ? `builtin+${MY_SHA}` : cur.version,
    nativeApi: i.nativeApi,
    pending: next?.version ?? '',
    updated: u && u.sha === MY_SHA ? `Updated to ${u.sha} (from ${u.from})` : '',
    log: load<string[]>(LOG_KEY, []),
  };
}

/** The panel's "Reset to built-in" button: the app reloads on the bundle that came in the APK. */
export async function resetToBuiltin() {
  log('reset to built-in by hand');
  save(UPDATED_KEY, null);
  save(PENDING_KEY, null);
  // Stay on the built-in bundle: the newest bundle the website offers, and the one just left, are not fetched again (a newer one is).
  const onBuiltin = (await CapacitorUpdater.current()).bundle.version === 'builtin';
  const skip = [load<string>(SEEN_KEY, ''), onBuiltin ? '' : MY_SHA].filter(Boolean);
  save(BAD_KEY, [...new Set([...load<string[]>(BAD_KEY, []), ...skip])].slice(-20));
  await CapacitorUpdater.reset();
}
