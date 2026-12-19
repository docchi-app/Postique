/**
 * The one door to ShareKit for slice D (AC-N3..N5). Native builds go to builder N's wrapper (src/platform/shareKit.ts); the website, and any
 * phone without the new plugin (NATIVE_API < 4), get the stand-in below: no installed apps known, the system share sheet or a download for
 * `shareTo`, nothing pending. Everything D does with files works on both.
 */
import { downloadAll, shareOrDownload, type Exported } from '../../engine/export';
import * as sk from '../../platform/shareKit';
import type { SharedBatch } from '../../platform/shareKit';
import type { Installed } from './targets';

export type ShareToResult = 'shared' | 'cancelled' | 'failed';
export type ShareToArgs = {
  files: Exported[];
  /** The app to open (WhatsApp, WhatsApp Business, Instagram); empty = the system chooser. */
  pkg?: string;
  /** Instagram Story (ADD_TO_STORY) instead of the feed. */
  story?: boolean;
  /** Prefilled text (WhatsApp). Instagram ignores it: the caption goes by the clipboard only. */
  text?: string;
  onProgress?: (p: number) => void;
};

export type Kit = {
  installed(): Promise<Installed>;
  shareTo(a: ShareToArgs): Promise<ShareToResult>;
  /** Shares waiting to be taken (one batch per share, oldest first). */
  getPending(): Promise<SharedBatch[]>;
  ack(batchId: string): Promise<void>;
  /** A nudge: look at getPending() again. Returns the stop function. */
  onShared(cb: () => void): () => void;
};

const NONE: Installed = { wa: false, wab: false, ig: false };

/** QA only: `localStorage['postique.dev.installed']` = "wa,wab,ig" pretends those apps are installed (the website has no way to ask). */
function devInstalled(): Installed | null {
  try {
    const v = localStorage.getItem('postique.dev.installed');
    if (v === null) return null;
    const s = v.split(',');
    return { wa: s.includes('wa'), wab: s.includes('wab'), ig: s.includes('ig') };
  } catch {
    return null;
  }
}

/** Calls made by the stand-in, for QA (window.__pqShare). Never read by app code. */
export const calls: { pkg?: string; story?: boolean; text?: string; names: string[] }[] = [];

/** The website, and an APK without the plugin: what the page can do alone. `window.__pqPending` (a SharedBatch[]) is QA's stand-in for the plugin's list. */
const webKit: Kit = {
  async installed() {
    return devInstalled() ?? NONE;
  },
  async shareTo({ files, pkg, story, text, onProgress }) {
    calls.push({ pkg, story, text, names: files.map((f) => f.name) });
    // The dev "installed" switch is for QA of the sheet; the files still go the website's way.
    const r = await shareOrDownload(files, onProgress);
    return r === 'failed' ? 'failed' : r === 'cancelled' ? 'cancelled' : 'shared';
  },
  async getPending() {
    return (window as unknown as { __pqPending?: SharedBatch[] }).__pqPending ?? [];
  },
  async ack(id) {
    const w = window as unknown as { __pqPending?: SharedBatch[] };
    if (w.__pqPending) w.__pqPending = w.__pqPending.filter((p) => p.id !== id);
  },
  onShared(cb) {
    window.addEventListener('postique:shared', cb);
    return () => window.removeEventListener('postique:shared', cb);
  },
};

/** The Android app with ShareKit (NATIVE_API 4): straight to the app, the chooser as the fallback, the real share-in list. */
const nativeKit: Kit = {
  installed: () => sk.installed(),
  async shareTo({ files, pkg, story, text }) {
    try {
      await sk.shareTo({ files, pkg, story, text });
      return 'shared';
    } catch (e) {
      // Nothing could take it straight: the system chooser is the honest fallback (the plugin tries it first; this covers a plugin that threw).
      console.warn('[postique] shareTo failed, chooser', e);
      const r = await shareOrDownload(files);
      return r === 'failed' ? 'failed' : r === 'cancelled' ? 'cancelled' : 'shared';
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

/** Save to the phone (gallery in the app, downloads on the website). */
export const saveFiles = (files: Exported[], onProgress?: (p: number) => void) => downloadAll(files, onProgress);

/** "Shared" and "cancelled" are both handed to a person's own hands; only the plugin throwing is a failure. */
export const ok = (r: ShareToResult) => r !== 'failed';
