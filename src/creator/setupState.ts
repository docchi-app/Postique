/*
 * First-run choices kept on the device (not part of the kit): "Who's this for?" and "Later" on the photos step. A tiny store so Home and Settings
 * (set up the shop later, delete it) see each other's changes.
 */
import { useSyncExternalStore } from 'react';

const CHOICE = 'postique.creator.choice';
const LATER = 'postique.creator.later';

export type Choice = 'personal' | 'creator';

const read = (k: string): string | null => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k: string, v: string | null) => {
  try {
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, v);
  } catch {
    // Asked again next time; nothing else depends on it.
  }
};

let choice: Choice | null = null;
let later = false;
let loaded = false;
/** Read from the device on first use (only ever reached with Creator on). */
const load = () => {
  if (loaded) return;
  loaded = true;
  const v = read(CHOICE);
  choice = v === 'personal' || v === 'creator' ? v : null;
  later = read(LATER) === '1';
};
const subs = new Set<() => void>();
const sub = (f: () => void) => (subs.add(f), () => void subs.delete(f));
const emit = () => subs.forEach((f) => f());

/** `on` = Creator is on; off, nothing is read from the device. */
export const useChoice = (on: boolean): Choice | null => useSyncExternalStore(sub, () => (on ? (load(), choice) : null));
export const useLater = (on: boolean): boolean => useSyncExternalStore(sub, () => (on ? (load(), later) : false));

export function setChoice(v: Choice | null) {
  load();
  choice = v;
  write(CHOICE, v);
  emit();
}
export function setLater(v: boolean) {
  load();
  later = v;
  write(LATER, v ? '1' : null);
  emit();
}
