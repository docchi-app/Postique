/**
 * The one door to ShareKit for slice D (AC-N3..N5). The Android app with the plugin (NATIVE_API 4) goes to builder N's wrapper
 * (src/platform/shareKit.ts, swapped for a do-nothing file on the website); the website, and a phone without the plugin, get the
 * stand-in below: no installed apps known, the system share sheet or a download for `shareTo`, nothing pending.
 * QA hooks (pretend-installed apps, a fake pending list, a log of what was sent) exist only in the dev server (`import.meta.env.DEV`).
 */
import { shareOrDownload, type Exported } from '../../engine/export';
import * as sk from '../../platform/shareKit';
import type { Installed, SharedBatch } from '../../platform/shareKit';

export type ShareToResult = 'shared' | 'cancelled' | 'failed';
type ShareToArgs = sk.ShareToOptions & { onProgress?: (p: number) => void };

export type Kit = {
  installed(): Promise<Installed>;
  shareTo(a: ShareToArgs): Promise<ShareToResult>;
  /** Shares waiting to be taken (one batch per share, oldest first). */
  getPending(): Promise<SharedBatch[]>;
  ack(batchId: string): Promise<void>;
  /** A nudge: look at getPending() again. Returns the stop function. */
  onShared(cb: () => void): () => void;
};

export const NONE: Installed = { wa: false, wab: false, ig: false };

/** What the page can hand over by itself: the system share sheet, else a download. Cancelling the sheet is not a failure. */
async function viaPage(files: Exported[], onProgress?: (p: number) => void): Promise<ShareToResult> {
  const r = await shareOrDownload(files, onProgress);
  return r === 'failed' || r === 'cancelled' ? r : 'shared';
}

/** Dev server only (QA): `localStorage['postique.dev.installed']` = "wa,wab,ig", `window.__pqPending` = SharedBatch[], and a log of every send. */
type PqWindow = Window & { __pqPending?: SharedBatch[] };
const dev = import.meta.env.DEV;
const calls: { pkg?: string; text?: string; names: string[] }[] = [];
if (dev) (window as unknown as { __pqShareCalls: typeof calls }).__pqShareCalls = calls;
function devInstalled(): Installed | null {
  if (!dev) return null;
  try {
    const v = localStorage.getItem('postique.dev.installed');
    return v === null ? null : { wa: /(^|,)wa($|,)/.test(v), wab: /(^|,)wab($|,)/.test(v), ig: /(^|,)ig($|,)/.test(v) };
  } catch {
    return null;
  }
}

const webKit: Kit = {
  installed: async () => devInstalled() ?? NONE,
  async shareTo({ files, pkg, text, onProgress }) {
    if (dev) calls.push({ pkg, text, names: files.map((f) => f.name) });
    return viaPage(files, onProgress);
  },
  getPending: async () => (dev ? ((window as PqWindow).__pqPending ?? []) : []),
  async ack(id) {
    const w = window as PqWindow;
    if (dev && w.__pqPending) w.__pqPending = w.__pqPending.filter((p) => p.id !== id);
  },
  onShared(cb) {
    if (!dev) return () => undefined;
    window.addEventListener('postique:shared', cb);
    return () => window.removeEventListener('postique:shared', cb);
  },
};

/** The Android app with ShareKit: straight to the app, the chooser as the fallback, the real share-in list. */
const nativeKit: Kit = {
  installed: () => sk.installed(),
  async shareTo({ files, pkg, text, onProgress }) {
    try {
      await sk.shareTo({ files, pkg, text });
      return 'shared';
    } catch (e) {
      // The plugin tries the system chooser itself; this covers a plugin that threw outright.
      console.warn('[postique] shareTo failed, page share', e);
      return viaPage(files, onProgress);
    }
  },
  getPending: () => sk.getPending(),
  ack: (id) => sk.ack(id),
  onShared: (cb) => sk.onShared(cb),
};

let loaded: Promise<Kit> | null = null;
export function shareKit(): Promise<Kit> {
  loaded ??= sk.shareKitAvailable().then((yes) => (yes ? nativeKit : webKit));
  return loaded;
}
