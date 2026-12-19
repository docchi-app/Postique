/*
 * What setup and Settings do to the kit (AC-A1..A3, A7): make it from a name, give it photos (the colour follows them until the person picks
 * one), edit it, delete it. Kit changes go through `kitStore.put`, so every draft reads the new kit at its next draw (B0 seam 5).
 */
import type { Kit, KitKind } from './contract';
import { hasDevanagari } from './kindGuess';
import { KIND_COLOUR as KIND_HC } from './colourCore';
import { colourFromBlobs } from './kitPhotos';
import { hcOf, kitColourFrom } from './kitColour';
import { KIND_SIGNATURE } from './neutral';
import { deleteKitPhotos, kitStore } from './kitStore';

const colourOfKind = (kind: KitKind) => kitColourFrom(KIND_HC[kind].h, KIND_HC[kind].c);

/** A kit with just a name: the kind's own colour, no photos yet. */
export function newKit(name: string, kind: KitKind): Kit {
  return {
    v: 1,
    name,
    kind,
    lang: hasDevanagari(name) ? 'hi' : 'en',
    colour: colourOfKind(kind),
    colourAuto: true,
    signature: KIND_SIGNATURE[kind],
    priceLists: [],
    photoIds: [],
  };
}

/** The colour the photos give (or the kind's own when they give none), for a kit whose colour follows them. */
export async function autoColour(kit: Kit): Promise<Kit['colour']> {
  const blobs = (await Promise.all(kit.photoIds.map((id) => kitStore.photo(id)))).filter((b): b is Blob => !!b);
  const p = await colourFromBlobs(blobs, kit.kind);
  return kitColourFrom(p.h, p.c);
}

/** Does this kit's colour come from its photos (and not from the kind's palette or a pick)? Decides the "Colour from your photos" line. */
export function colourFromPhotos(kit: Kit): boolean {
  if (!kit.colourAuto || !kit.photoIds.length) return false;
  const a = hcOf(kit.colour);
  const b = hcOf(colourOfKind(kit.kind));
  return Math.abs(a.h - b.h) > 1.5 || Math.abs(a.c - b.c) > 0.004;
}

/** The kit as it is NOW: a change made while a slow step (decode, colour, storage) ran must not be written over by an older copy. */
const latest = (kit: Kit): Kit => kitStore.peek() ?? kit;

/** Name or kind changed: the kit follows (language from the name, signature from the kind unless it was changed, colour if it is automatic). */
export async function editKit(kit: Kit, p: { name?: string; kind?: KitKind }): Promise<Kit> {
  const next: Kit = { ...latest(kit), ...(p.name !== undefined ? { name: p.name, lang: hasDevanagari(p.name) ? 'hi' : kit.lang === 'hi' ? 'en' : kit.lang } : {}), ...(p.kind ? { kind: p.kind } : {}) };
  if (p.kind && p.kind !== kit.kind) {
    if (kit.signature === KIND_SIGNATURE[kit.kind]) next.signature = KIND_SIGNATURE[p.kind];
    if (kit.colourAuto) next.colour = await autoColour(next);
  }
  const out: Kit = { ...latest(kit), name: next.name, lang: next.lang, kind: next.kind, signature: next.signature, colour: next.colour };
  await kitStore.put(out);
  return out;
}

/** Stores the picked photos in the kit (max 3 kept as the kit's own), recolours when the colour is automatic. Returns the kit and how many photos opened. */
export async function addKitPhotos(kit: Kit, files: Blob[]): Promise<{ kit: Kit; added: number }> {
  const ids = await kitStore.addPhotos(files.slice(0, 3), 'creator');
  if (!ids.length) return { kit, added: 0 };
  const base = latest(kit);
  const next: Kit = { ...base, photoIds: [...base.photoIds, ...ids].slice(-3) };
  if (next.colourAuto) next.colour = await autoColour(next);
  const out: Kit = { ...latest(kit), photoIds: next.photoIds, colour: next.colour };
  await kitStore.put(out);
  return { kit: out, added: ids.length };
}

/** Removes a kit photo: out of the kit first (the feed repaints), then out of storage. */
export async function removeKitPhoto(kit: Kit, id: string): Promise<void> {
  const next: Kit = { ...latest(kit), photoIds: latest(kit).photoIds.filter((x) => x !== id) };
  if (next.colourAuto) next.colour = await autoColour(next);
  await kitStore.put({ ...latest(kit), photoIds: next.photoIds, colour: next.colour });
  await deleteKitPhotos([id]);
}

/** The first letter of the shop's name, for its avatar. */
export const kitInitial = (kit: Kit): string => [...kit.name.replace(/^@/, '')][0]?.toUpperCase() ?? '';

/** The person picked a colour (hue and chroma): it stays until they ask for the photos' colour again. */
export async function pickKitColour(kit: Kit, h: number, c: number): Promise<Kit> {
  const next: Kit = { ...kit, colour: kitColourFrom(h, c), colourAuto: false };
  await kitStore.put(next);
  return next;
}
export async function autoKitColour(kit: Kit): Promise<Kit> {
  const next: Kit = { ...kit, colourAuto: true };
  next.colour = await autoColour(next);
  await kitStore.put(next);
  return next;
}

/** The number WhatsApp orders go to (digits only, 10); empty removes it. */
export async function setKitNumber(kit: Kit, digits: string): Promise<Kit> {
  const d = digits.replace(/\D/g, '').slice(-10);
  const { wa: _drop, ...rest } = kit;
  void _drop;
  const next: Kit = d.length === 10 ? { ...rest, wa: { number: d, app: kit.wa?.app ?? 'wa' } } : rest;
  await kitStore.put(next);
  return next;
}
