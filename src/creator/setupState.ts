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

let choice: Choice | null = ((v) => (v === 'personal' || v === 'creator' ? v : null))(read(CHOICE));
let later = read(LATER) === '1';
const subs = new Set<() => void>();
const sub = (f: () => void) => (subs.add(f), () => void subs.delete(f));
const emit = () => subs.forEach((f) => f());

export const useChoice = (): Choice | null => useSyncExternalStore(sub, () => choice);
export const useLater = (): boolean => useSyncExternalStore(sub, () => later);

export function setChoice(v: Choice | null) {
  choice = v;
  write(CHOICE, v);
  emit();
}
export function setLater(v: boolean) {
  later = v;
  write(LATER, v ? '1' : null);
  emit();
}
