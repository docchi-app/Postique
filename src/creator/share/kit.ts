/**
 * The one door to ShareKit for slice D (AC-N3..N5). Native builds go to builder N's wrapper (src/platform/shareKit.ts); the website, and any
 * phone without the new plugin (NATIVE_API < 4), get the stand-in below: no installed apps known, the system share sheet or a download for
 * `shareTo`, nothing pending. Everything D does with files works on both.
 */
import { isNative } from '../../platform';
import { downloadAll, shareOrDownload, type Exported } from '../../engine/export';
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
/** A photo another app shared into Postique, copied by the plugin into the app's cache. `uri` is what `fetch()` reads (convertFileSrc). */
export type Pending = { id: string; uri: string; name?: string; type?: string };

export type Kit = {
  installed(): Promise<Installed>;
  shareTo(a: ShareToArgs): Promise<ShareToResult>;
  getPending(): Promise<Pending[]>;
  ack(id: string): Promise<void>;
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
    // QA: `window.__pqPending = [{id, uri}]` (set before load or later) stands in for the plugin's list.
    const w = window as unknown as { __pqPending?: Pending[] };
    return w.__pqPending ?? [];
  },
  async ack(id) {
    const w = window as unknown as { __pqPending?: Pending[] };
    if (w.__pqPending) w.__pqPending = w.__pqPending.filter((p) => p.id !== id);
  },
};

let loaded: Promise<Kit> | null = null;
export function shareKit(): Promise<Kit> {
  if (!loaded) loaded = Promise.resolve(webKit);
  void isNative;
  return loaded;
}

/** Save to the phone (gallery in the app, downloads on the website). */
export const saveFiles = (files: Exported[], onProgress?: (p: number) => void) => downloadAll(files, onProgress);

/** "Shared" and "cancelled" are both handed to a person's own hands; only the plugin throwing is a failure. */
export const ok = (r: ShareToResult) => r !== 'failed';
