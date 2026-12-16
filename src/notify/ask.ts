/**
 * The person's side of notifications: the soft-ask sheet, the switches in Settings, and whether Android lets the app notify at all.
 * One small store, shared by the sheet (App) and the Settings page.
 *  - Soft-ask: after the first draft is saved and Home is showing. "Not now" asks once more after the 3rd draft. After Android has refused its own prompt
 *    twice it never asks again (only the Settings row, which opens Android's settings). One yes switches on both kinds.
 *  - Before Android 13 there is no prompt: yes only turns the app's own switches on.
 */
import { useEffect, useState, useSyncExternalStore } from 'react';
import { available, Notify } from './native';
import type { Prefs } from './plan';
import { loadAsk, loadPrefs, saveAsk, savePrefs } from './store';

export type NotifySnap = {
  /** This APK can notify (plugin present, native API 2+). When false nothing about notifications is shown. */
  available: boolean;
  /** Android allows this app's notifications right now. */
  os: boolean;
  /** Android 13+ can still show its own prompt. */
  canPrompt: boolean;
  prefs: Prefs;
  /** Android's prompt was refused this many times (after 2 it will not show again). */
  osDenied: number;
  /** The soft-ask is due (shown once Home is up). */
  want: boolean;
};

let snap: NotifySnap = { available: false, os: false, canPrompt: false, prefs: loadPrefs(), osDenied: loadAsk().osDenied, want: false };
const subs = new Set<() => void>();
const subscribe = (f: () => void) => (subs.add(f), () => void subs.delete(f));
const set = (p: Partial<NotifySnap>) => {
  snap = { ...snap, ...p };
  subs.forEach((f) => f());
};

function due(): boolean {
  const a = loadAsk();
  if (!snap.available || a.done || a.osDenied >= 2 || snap.prefs.draft || snap.prefs.newDesigns) return false;
  return (a.asks === 0 && a.saves >= 1) || (a.asks === 1 && a.saves >= 3 && a.saves > a.askedAtSaves);
}

/** Android's switch, read again (the app just came to the front, or the person came back from Android's settings). */
export async function refreshOs(): Promise<void> {
  try {
    const r = await Notify.areEnabled();
    set({ os: r.enabled, canPrompt: r.canPrompt });
  } catch {
    // keep what we knew
  }
}

let starting: Promise<void> | undefined;
/** Finds out whether notifications exist on this phone; safe to call often. */
export function initNotify(): Promise<void> {
  starting ??= (async () => {
    if (!(await available())) return;
    set({ available: true });
    await refreshOs();
    set({ want: due() });
  })();
  return starting;
}

/** A draft was saved (the "Saved as draft" moment): counts toward the soft-ask. */
export function noteDraftSaved() {
  const a = loadAsk();
  a.saves++;
  saveAsk(a);
  set({ want: due() });
}

function setPrefs(p: Partial<Prefs>) {
  const next = { ...snap.prefs, ...p, resetAt: Date.now() };
  savePrefs(next);
  set({ prefs: next });
}

/** Asks Android (13+) for permission; counts a refusal. True when notifications are on afterwards. */
async function askOs(): Promise<boolean> {
  try {
    const r = await Notify.requestPermission();
    await refreshOs();
    if (!r.granted && r.prompted) {
      const a = loadAsk();
      a.osDenied++;
      saveAsk(a);
      set({ osDenied: a.osDenied });
    }
    return r.granted;
  } catch {
    return false;
  }
}

/** The sheet was answered: counts it, and remembers how many drafts had been saved by then. */
function answered() {
  const a = loadAsk();
  a.asks++;
  a.askedAtSaves = a.saves;
  return a;
}

/** "Turn on" on the soft-ask sheet. */
async function acceptSoftAsk(): Promise<void> {
  const ok = snap.os || (snap.canPrompt ? await askOs() : true);
  const a = answered();
  // Done once they said yes, or Android will not ask again.
  if (ok || a.osDenied >= 2) a.done = true;
  saveAsk(a);
  if (ok) setPrefs({ draft: true, newDesigns: true });
  set({ want: due() });
}

/** "Not now". */
function laterSoftAsk() {
  saveAsk(answered());
  set({ want: due() });
}

/** The sheet, once Home is showing (`active`) and a moment has passed. */
export function useSoftAsk(active: boolean) {
  const s = useSyncExternalStore(subscribe, () => snap);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!s.want || !active) return setOpen(false);
    // The "Saved as draft" toast stays 4 s (platform/toast.ts) and fades; the sheet comes after it, never on top of it.
    const t = window.setTimeout(() => setOpen(true), 4400);
    return () => clearTimeout(t);
  }, [s.want, active]);
  return { open, accept: () => void acceptSoftAsk(), later: laterSoftAsk };
}

/** What Settings › Notifications shows and does. */
export function useNotifySettings() {
  const s = useSyncExternalStore(subscribe, () => snap);
  useEffect(() => void initNotify(), []);
  return {
    available: s.available,
    /** Android blocks this app's notifications: the switches wait and a row opens Android's settings. */
    blocked: s.available && !s.os,
    prefs: s.prefs,
    set: async (key: 'draft' | 'newDesigns', on: boolean) => {
      if (!on) return setPrefs({ [key]: false });
      if (snap.os) return setPrefs({ [key]: true });
      // Android has them off: its own prompt when it can still show one, otherwise Android's settings page.
      const canAsk = snap.canPrompt && snap.osDenied < 2;
      if (canAsk && (await askOs())) return setPrefs({ [key]: true });
      if (!snap.os && !canAsk) void Notify.openAppSettings().catch(() => undefined);
    },
    openAndroidSettings: () => void Notify.openAppSettings().catch(() => undefined),
  };
}
