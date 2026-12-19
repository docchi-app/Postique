/**
 * ShareKit, the web side of android/.../ShareKitPlugin.java (NATIVE_API 4). Creator R1's one door to the share sheet, in both directions.
 *
 * IN  "Share -> Postique" from another app. Native copies the photos at once (HEIC decoded, upright, 2048 px, JPEG q90, at most 10) and keeps them in a
 *     list until acknowledged. `getPending()` is the source of truth; `onShared()` is only a nudge to look again. Read a photo with `readShared()`,
 *     make the draft, then `ack(id)`. A bundle swap, a reload or a process death in between loses nothing and never repeats.
 *     The share sheet entry itself is switched with the Creator flag (`syncShareIn`): flag off, Postique is in no share sheet.
 * OUT `installed()` says which of WhatsApp / WhatsApp Business / Instagram are there; `shareTo()` sends files straight to one, with the chooser as the fallback.
 *
 * Android app only. The website build swaps this file for shareKit-web.ts (vite.config.ts), which does nothing; keep the two in step (types, below).
 * Photos and words never leave the phone through this file (D-042): it only talks to the phone's own share sheet.
 */
import { Capacitor, registerPlugin } from '@capacitor/core';
import type { Exported } from '../engine/export';
import { isNative } from './index';
import { Native } from './nativeInfo';

export type SharedFile = {
  name: string;
  /** Absolute path in the app's cache (cache/in/<uuid>.jpg). */
  path: string;
  /** What `fetch` takes (the WebView's own route to app files): `readShared()` uses it. */
  src: string;
  w: number;
  h: number;
  bytes: number;
};
/** `copying` = native is still getting the photos ("Getting your photo..."); `failed` = nothing usable (see videos / failed for the notice). */
export type SharedBatch = { id: string; at: number; state: 'copying' | 'ready' | 'failed'; files: SharedFile[]; videos: number; over: number; failed: number };
export type Installed = { wa: boolean; wab: boolean; ig: boolean };
/** How a send was started: straight to the app, Instagram's Story composer, or the system chooser. */
export type SendVia = 'package' | 'story' | 'chooser';
export type ShareToOptions = { files: Exported[]; /** An app's package name: WhatsApp, WhatsApp Business, Instagram. Omitted = the system chooser. */ pkg?: string; text?: string; story?: boolean };

export const PKG = { wa: 'com.whatsapp', wab: 'com.whatsapp.w4b', ig: 'com.instagram.android' } as const;
/** The first native API that has ShareKit. */
export const SHAREKIT_API = 4;

type RawBatch = Omit<SharedBatch, 'files'> & { files: Omit<SharedFile, 'src'>[] };
type ShareKitPlugin = {
  getPending(): Promise<{ items: RawBatch[] }>;
  ack(o: { ids: string[] }): Promise<void>;
  setShareIn(o: { enabled: boolean }): Promise<void>;
  installed(): Promise<Installed>;
  shareTo(o: { files: string[]; pkg?: string; text?: string; story?: boolean }): Promise<{ via: SendVia }>;
  addListener(event: 'shared', cb: (e: { id: string; state: string }) => void): Promise<{ remove(): Promise<void> }>;
};
const Kit = registerPlugin<ShareKitPlugin>('ShareKit');

let usable: Promise<boolean> | null = null;
/** True in an APK that has the plugin (native API 4 or newer); false on the website and in an older APK, where every call below is a quiet no-op. */
export function shareKitAvailable(): Promise<boolean> {
  usable ??= isNative
    ? Native.getInfo().then((i) => i.nativeApi >= SHAREKIT_API, () => false)
    : Promise.resolve(false);
  return usable;
}

/** Runs a plugin call only where ShareKit exists; any failure is logged and answered with `fallback` (the website and old APKs get it too). */
async function guard<T>(fallback: T, call: () => Promise<T>): Promise<T> {
  if (!(await shareKitAvailable())) return fallback;
  try {
    return await call();
  } catch (e) {
    console.warn('[postique] ShareKit call failed', e);
    return fallback;
  }
}

/**
 * Makes the share sheet entry match the Creator flag (`on` = creatorR1(), passed by main.tsx). Called once at app start. Off keeps it disabled (the
 * manifest default), so the app is in no share sheet exactly as before; on lists Postique for photos.
 */
export const syncShareIn = (on: boolean): Promise<void> => guard(undefined, () => Kit.setShareIn({ enabled: on }));

/** Every share waiting to be taken, oldest first. Empty when there is nothing or no ShareKit. */
export const getPending = (): Promise<SharedBatch[]> =>
  guard([], async () =>
    (await Kit.getPending()).items.map((b) => ({ ...b, files: b.files.map((f) => ({ ...f, src: Capacitor.convertFileSrc('file://' + f.path) })) })),
  );

/** The photo as a Blob (image/jpeg), through the WebView's file route: nothing crosses the bridge as base64. */
export async function readShared(f: SharedFile): Promise<Blob> {
  const r = await fetch(f.src);
  if (!r.ok) throw new Error(`Could not read ${f.name} (${r.status})`);
  return (await r.blob()).slice(0, undefined, 'image/jpeg');
}

/** The draft exists (or the person gave up): native drops the record and its photos. Acknowledging twice is fine. */
export const ack = (ids: string | string[]): Promise<void> => guard(undefined, () => Kit.ack({ ids: Array.isArray(ids) ? ids : [ids] }));

/** A nudge, not data: something was shared, or a copy finished. Call `getPending()` and de-duplicate by id. Returns the stop function. */
export function onShared(cb: () => void): () => void {
  let stopped = false;
  let handle: { remove(): Promise<void> } | null = null;
  void shareKitAvailable().then(async (ok) => {
    if (!ok || stopped) return;
    try {
      const h = await Kit.addListener('shared', () => {
        if (!stopped) cb();
      });
      if (stopped) void h.remove();
      else handle = h;
    } catch (e) {
      console.warn('[postique] share-in listener failed', e);
    }
  });
  return () => {
    stopped = true;
    if (handle) void handle.remove();
  };
}

/** Which of the three apps are on the phone. All false on the website and in an old APK. */
export const installed = (): Promise<Installed> => guard({ wa: false, wab: false, ig: false }, () => Kit.installed());

/**
 * Sends the files (Blobs from the export) to an app, or to the system chooser. Stages them in cache/out/ like Share does (same hour-old cleanup).
 * Resolves when the other app's screen is started, not when the person finishes there: never claim "posted". Rejects when nothing could take the files.
 */
export async function shareTo(o: ShareToOptions): Promise<SendVia> {
  if (!(await shareKitAvailable())) throw new Error('ShareKit is not available');
  const { newBatch, stage, removeBatch } = await import('./nativeSave');
  const batch = newBatch();
  try {
    const files = await stage(o.files, batch, () => {});
    return (await Kit.shareTo({ files, pkg: o.pkg, text: o.text, story: o.story })).via;
  } catch (e) {
    await removeBatch(batch);
    throw e;
  }
}

const NOTICE = {
  en: {
    videos: "Videos aren't supported yet. Photos only.",
    over: 'Only the first 10 photos were taken.',
    failed: "Couldn't get the photo. Try again.",
  },
  hi: {
    videos: 'वीडियो अभी नहीं चलेंगे, सिर्फ़ फ़ोटो।',
    over: 'सिर्फ़ पहली 10 फ़ोटो ली गईं।',
    failed: 'फ़ोटो नहीं मिल पाई। फिर से कोशिश करें।',
  },
} as const;

/** The one-line notice for a batch (a shared video, more than 10 photos, a photo that could not be read), or null when the share was clean or is still copying. For `toast()`. */
export function sharedNotice(b: SharedBatch, lang: 'en' | 'hi'): string | null {
  if (b.state === 'copying') return null;
  const t = NOTICE[lang];
  if (b.files.length === 0) return b.videos > 0 ? t.videos : t.failed;
  // Some photos came through: say what was left out (a video, more than 10, one that could not be read).
  if (b.videos > 0) return t.videos;
  if (b.over > 0) return t.over;
  if (b.failed > 0) return t.failed;
  return null;
}
