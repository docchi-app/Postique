/** The app's own native facts (android/.../NativeInfoPlugin.java). One handle for everyone: a plugin may only be registered once. */
import { registerPlugin } from '@capacitor/core';

export type NativeInfo = { nativeApi: number; otaBase: string; otaTest: boolean; /** True for the page that must do the cold-start step: the first of a new app process, or the one that replaced it before it was done. */ coldStart: boolean };
/** One H.264 or AAC encoder the phone has (B-042b telemetry). The video ones say how big a picture they take. */
export type EncoderInfo = { name: string; type: string; hardware: boolean; maxWidth?: number; maxHeight?: number; portrait1080x1920?: boolean };
export type TranscodeInfo = { transcodeVersion: number; encoders: EncoderInfo[] };

export const Native = registerPlugin<{ getInfo(): Promise<NativeInfo>; getTranscodeInfo(): Promise<TranscodeInfo> }>('NativeInfo');

/**
 * On a downloaded bundle Capacitor loads the page twice at a cold start. The plugin says coldStart=true to the FIRST page only, and that page
 * may be gone before it has done anything with the answer. So a page writes down that it is starting BEFORE it asks, and wipes the note when
 * its start step is over (`coldStartDone`): a page that finds a fresh note took the place of one that never finished, and does the step itself.
 */
const STARTING_KEY = 'postique.ota.starting';
const STARTING_MS = 60_000;

function takeOver(): boolean {
  try {
    const at = Number(localStorage.getItem(STARTING_KEY));
    const fresh = at > 0 && Math.abs(Date.now() - at) < STARTING_MS;
    // Keeps the first page's time, so a chain of reloads cannot stay "cold" for longer than the limit.
    if (!fresh) localStorage.setItem(STARTING_KEY, String(Date.now()));
    return fresh;
  } catch {
    return false;
  }
}

/** The cold-start step is over, or is about to hand the page to another bundle. */
export function coldStartDone() {
  try {
    localStorage.removeItem(STARTING_KEY);
  } catch {
    /* storage may be blocked */
  }
}

let info: Promise<NativeInfo> | null = null;
/**
 * The one getInfo call of this page. The plugin answers coldStart=true only to the FIRST call of an app process, so every caller must share
 * that answer: if the share-in check asked first (chunk load order), the update code saw coldStart=false and never applied a downloaded bundle.
 */
export function nativeInfo(): Promise<NativeInfo> {
  if (!info) {
    const before = takeOver();
    info = Native.getInfo().then((i) => (before && !i.coldStart ? { ...i, coldStart: true } : i));
  }
  return info;
}
