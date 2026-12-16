/*
 * A fake Android shell for the notification QA (qa/notify-ui.mjs, qa/notify-shots.mjs): lets the APP build (`PQ_COMMIT_TIME=1 npm run build:native`) run in
 * plain desktop Chromium and believe it is the Android app with the Notify plugin (native API 2). Nothing here is the app's code: it only plays the part of
 * android/.../NotifyPlugin.java (and the plugins the app touches at start-up), so the real web layer (src/notify, Home, Settings) can be driven end to end.
 *
 * How it works: Capacitor decides "I am on Android" when `window.androidBridge` exists, and learns which plugins the phone has from
 * `window.Capacitor.PluginHeaders`. Both are set BEFORE the page's scripts run (addInitScript). Then Capacitor's own native-bridge.js (the file the real
 * Android WebView injects, read from node_modules) is run, so calls, callbacks and listeners go through the genuine JS bridge; only the Java end is ours:
 * `androidBridge.postMessage(json)` answers each call through `Capacitor.fromNative`, the way the phone does.
 *
 * The fake phone's state (OS permission, what is scheduled, what was delivered, a tap waiting for the app to start) is kept in localStorage under
 * `__pqMock`, because on a real phone it lives outside the page and survives a reload. The log of calls is per page load, so a test can ask
 * "what did THIS load call".
 *
 * Page-side object: `window.__pqMock` (see the helpers at the bottom of this file for the node-side way to use it).
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { launch } from './drafts-lib.mjs';

const root = path.resolve(import.meta.dirname, '..');
const require = createRequire(import.meta.url);
/** The bridge script the real Android WebView injects before any page script. */
const BRIDGE_JS = fs.readFileSync(require.resolve('@capacitor/android/capacitor/src/main/assets/native-bridge.js', { paths: [root] }), 'utf8');

/** What the page sees as installed natively. `cb` = the method hands results to a callback (listeners); everything else is a promise. */
const HEADERS = (withNotify) => {
  const std = ['addListener', 'removeListener', 'removeAllListeners'];
  const h = (name, methods) => ({ name, methods: [...methods.map((m) => ({ name: m, rtype: 'promise' })), { name: 'addListener', rtype: 'callback' }, ...std.slice(1).map((m) => ({ name: m, rtype: 'promise' }))] });
  const list = [
    h('NativeInfo', ['getInfo']),
    h('App', ['getInfo', 'getState', 'getLaunchUrl', 'exitApp', 'minimizeApp']),
    h('CapacitorUpdater', ['notifyAppReady', 'current', 'list', 'getFailedUpdate', 'download', 'set', 'delete', 'reset', 'next', 'getLatest', 'setChannel', 'getBuiltinVersion', 'getDeviceId']),
    h('SplashScreen', ['show', 'hide']),
    h('SystemBars', ['show', 'hide', 'setStyle', 'setAnimation']),
    h('Filesystem', ['readFile', 'writeFile', 'appendFile', 'deleteFile', 'mkdir', 'rmdir', 'readdir', 'getUri', 'stat', 'rename', 'copy', 'checkPermissions', 'requestPermissions']),
    h('Share', ['canShare', 'share']),
    h('GallerySaver', ['save', 'delete']),
  ];
  if (withNotify) list.push(h('Notify', ['getInfo', 'areEnabled', 'requestPermission', 'openAppSettings', 'schedule', 'cancel', 'cancelForDrafts', 'cancelAll', 'getPending', 'ackDelivered']));
  return list;
};

/**
 * Runs in the page, before everything else. `o`: { notify (plugin installed), nativeApi, sdk, enabled, canPrompt, answer } = the phone's starting state, used only the
 * first time (the state is kept in localStorage after that).
 */
function installFakePhone(o, headers) {
  const KEY = '__pqMock';
  let st;
  try {
    st = JSON.parse(localStorage.getItem(KEY) || 'null');
  } catch {
    st = null;
  }
  // os.answer: what Android's own prompt does when shown ('allow' | 'deny'). After two refusals Android stops showing it (canPrompt false), as on a real phone.
  st ??= { os: { enabled: o.enabled, canPrompt: o.canPrompt, answer: o.answer, denied: 0 }, items: [], delivered: [], retained: [], settingsOpened: 0 };
  const persist = () => localStorage.setItem(KEY, JSON.stringify(st));
  /** callbackIds of listeners the page registered: "Plugin.event" -> [callbackId] */
  const listeners = {};
  const calls = [];

  const reply = (m, data) => {
    if (m.callbackId === '-1') return;
    // A real phone answers a moment later, never inside the call.
    setTimeout(() => window.Capacitor.fromNative({ callbackId: m.callbackId, pluginId: m.pluginId, methodName: m.methodName, data: data ?? {}, success: true }), 5);
  };
  const emit = (plugin, event, data) => {
    for (const id of listeners[plugin + '.' + event] || []) window.Capacitor.fromNative({ callbackId: id, pluginId: plugin, methodName: 'addListener', data, success: true, save: true });
  };

  const notify = {
    getInfo: () => ({ nativeApi: o.nativeApi, sdk: o.sdk }),
    areEnabled: () => ({ enabled: st.os.enabled, canPrompt: st.os.canPrompt }),
    requestPermission: () => {
      if (st.os.enabled) return { granted: true, prompted: false };
      if (!st.os.canPrompt) return { granted: false, prompted: false };
      if (st.os.answer === 'allow') {
        st.os.enabled = true;
        persist();
        return { granted: true, prompted: true };
      }
      if (++st.os.denied >= 2) st.os.canPrompt = false;
      persist();
      return { granted: false, prompted: true };
    },
    openAppSettings: () => {
      st.settingsOpened++;
      persist();
      return {};
    },
    // The whole list replaces what was waiting (the web layer sends everything it wants every time).
    schedule: ({ items }) => {
      st.items = (items || []).map((x) => ({ ...x }));
      persist();
      return { scheduled: st.items.length };
    },
    cancel: ({ ids }) => {
      st.items = st.items.filter((x) => !(ids || []).includes(x.id));
      persist();
      return {};
    },
    cancelForDrafts: ({ draftIds }) => {
      st.items = st.items.filter((x) => !(x.draftId && (draftIds || []).includes(x.draftId)));
      persist();
      return {};
    },
    cancelAll: () => {
      st.items = [];
      persist();
      return {};
    },
    getPending: () => ({ pending: st.items.map((x) => ({ id: x.id, at: x.at })), delivered: st.delivered.map((d) => ({ ...d })) }),
    ackDelivered: ({ ids }) => {
      st.delivered = st.delivered.filter((d) => !(ids || []).includes(d.id));
      persist();
      return {};
    },
  };
  const other = {
    NativeInfo: { getInfo: () => ({ nativeApi: o.nativeApi, otaBase: 'http://127.0.0.1:1/', otaTest: false, coldStart: false }) },
    // The updater says "nothing downloaded, running the built-in bundle".
    CapacitorUpdater: {
      current: () => ({ bundle: { id: 'builtin', version: 'builtin', status: 'success', downloaded: '' }, native: '1.0.0' }),
      list: () => ({ bundles: [] }),
      getFailedUpdate: () => ({}),
    },
  };

  window.androidBridge = {
    postMessage(json) {
      const m = JSON.parse(json);
      calls.push({ plugin: m.pluginId, method: m.methodName, options: m.options, at: Date.now() });
      if (m.methodName === 'addListener') {
        // Capacitor "retained" events: one that came before any listener is handed over right after the first listener is added.
        const k = m.pluginId + '.' + m.options.eventName;
        (listeners[k] ||= []).push(m.callbackId);
        const keep = st.retained.filter((r) => r.plugin === m.pluginId && r.event === m.options.eventName);
        if (keep.length) {
          st.retained = st.retained.filter((r) => !keep.includes(r));
          persist();
          setTimeout(() => keep.forEach((r) => emit(r.plugin, r.event, r.data)), 20);
        }
        return; // the phone does not answer addListener: the callback stays registered
      }
      if (m.methodName === 'removeListener' || m.methodName === 'removeAllListeners') return;
      const impl = m.pluginId === 'Notify' ? notify : other[m.pluginId];
      const fn = impl && impl[m.methodName];
      try {
        reply(m, fn ? fn(m.options || {}) : {});
      } catch (e) {
        setTimeout(() => window.Capacitor.fromNative({ callbackId: m.callbackId, pluginId: m.pluginId, methodName: m.methodName, error: { message: String(e) }, success: false }), 5);
      }
    },
  };
  window.Capacitor = { PluginHeaders: headers };

  window.__pqMock = {
    calls,
    get state() {
      return JSON.parse(JSON.stringify(st));
    },
    /** Change the fake OS (enabled, canPrompt, answer, denied). */
    setOs(p) {
      Object.assign(st.os, p);
      persist();
    },
    /** A tap on a notification while the app listens (warm). */
    fireTap(data) {
      emit('Notify', 'tap', data);
    },
    /** A tap that came BEFORE the app was listening (cold start): handed over the moment `Notify.addListener('tap')` runs. Reload the page to see it. */
    retainTap(data) {
      st.retained.push({ plugin: 'Notify', event: 'tap', data });
      persist();
    },
    /** The alarm for `id` rang while the app was away: it moves from waiting to the delivered log (posted = the phone really showed it). */
    deliver(id, posted = true) {
      const it = st.items.find((x) => x.id === id);
      if (!it) return false;
      st.items = st.items.filter((x) => x !== it);
      st.delivered.push({ id, at: it.at, posted });
      persist();
      return true;
    },
    /** Forget this phone (as "clear data" would). */
    reset() {
      localStorage.removeItem(KEY);
    },
    listeners: () => Object.fromEntries(Object.entries(listeners).map(([k, v]) => [k, v.length])),
  };
}

/**
 * Opens a phone-sized page that is the "Android app". `opts`: { dir (persistent profile), lang, dpr, notify (default true: the plugin is installed),
 * nativeApi (2), sdk (34), enabled (false: Android has the app's notifications off), canPrompt (true), answer ('allow') }.
 * Same shape as drafts-lib's launch(): { ctx, page, errors, hosts, close }.
 */
export async function launchApp(opts = {}) {
  const o = { notify: opts.notify !== false, nativeApi: opts.nativeApi ?? 2, sdk: opts.sdk ?? 34, enabled: opts.enabled ?? false, canPrompt: opts.canPrompt ?? true, answer: opts.answer ?? 'allow' };
  const content = `(${installFakePhone.toString()})(${JSON.stringify(o)}, ${JSON.stringify(HEADERS(o.notify))});\n${BRIDGE_JS}`;
  return launch({ dir: opts.dir, lang: opts.lang, dpr: opts.dpr, reduce: opts.reduce, init: { content } });
}

/* ------------------------------------------------------------------ node-side helpers */

export const calls = (page, method, plugin = 'Notify') => page.evaluate(([p, m]) => window.__pqMock.calls.filter((c) => c.plugin === p && (!m || c.method === m)), [plugin, method]);
export const phone = (page) => page.evaluate(() => window.__pqMock.state);
export const setOs = (page, patch) => page.evaluate((p) => window.__pqMock.setOs(p), patch);
export const fireTap = (page, data) => page.evaluate((d) => window.__pqMock.fireTap(d), data);
export const retainTap = (page, data) => page.evaluate((d) => window.__pqMock.retainTap(d), data);
export const deliver = (page, id, posted = true) => page.evaluate(([i, p]) => window.__pqMock.deliver(i, p), [id, posted]);
export const resetPhone = (page) => page.evaluate(() => window.__pqMock.reset());
/** Forgets this load's call log (state stays). */
export const clearCalls = (page) => page.evaluate(() => (window.__pqMock.calls.length = 0));

/** The app goes to the background / comes back, as the WebView reports it (document.visibilityState + visibilitychange). */
export const setVisibility = (page, hidden) =>
  page.evaluate((hide) => {
    Object.defineProperty(document, 'visibilityState', { value: hide ? 'hidden' : 'visible', configurable: true });
    Object.defineProperty(document, 'hidden', { value: hide, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);
export const leaveApp = (page) => setVisibility(page, true);
export const returnToApp = (page) => setVisibility(page, false);

/* ------------------------------------------------------------------ servers */

const up = (url) => fetch(url).then((r) => r.ok, () => false);

/**
 * Makes sure a built folder is served (vite preview) at `port`; starts it when nothing answers. Returns { url, stop }.
 * `dir`: 'dist' (website build, `npm run build`) or 'dist-native' (app build, `PQ_COMMIT_TIME=1 npm run build:native`).
 */
export async function serve(dir, port) {
  const url = `http://localhost:${port}`;
  if (await up(url)) return { url, stop: () => undefined };
  if (!fs.existsSync(path.join(root, dir, 'index.html'))) throw new Error(`${dir}/ is not built: ${dir === 'dist' ? 'npm run build' : 'PQ_COMMIT_TIME=1 npm run build:native'}`);
  const p = spawn('npx', ['vite', 'preview', '--outDir', dir, '--port', String(port), '--strictPort'], { cwd: root, stdio: 'ignore' });
  for (let i = 0; i < 60 && !(await up(url)); i++) await new Promise((r) => setTimeout(r, 500));
  if (!(await up(url))) {
    p.kill();
    throw new Error(`vite preview for ${dir} did not come up on ${port}`);
  }
  return { url, stop: () => p.kill() };
}

/* ------------------------------------------------------------------ small UI drivers (shared by notify-ui.mjs and notify-shots.mjs) */

/** Home with cards showing, then the page settles. `url` = where the app build is served. */
export async function appHome(page, url) {
  await page.goto(url);
  await page.waitForSelector('.grid .card');
  await page.waitForTimeout(700);
}

/** The gear on Home -> Settings; the "Notifications" row -> its page. Returns false when the row is not there. */
export async function openNotifyPage(page) {
  await page.locator('.gb').click();
  await page.waitForSelector('.settings');
  await page.waitForTimeout(450);
  const row = page.locator('.settings .setrow', { hasText: 'Notifications' }).first();
  if (!(await row.count())) return false;
  await row.click();
  await page.waitForSelector('.st-body .setlist');
  await page.waitForTimeout(350);
  return true;
}

/** The two switches on Settings › Notifications, as [draftReminders, newDesigns] (true = on). */
export const switches = (page) => page.locator('.st-body button[role=switch]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-checked') === 'true'));
