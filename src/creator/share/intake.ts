/**
 * Share → Postique, the logic (AC-D5). The plugin copied each shared photo into the app's cache; `getPending()` is the source of truth and a nudge
 * is only a reason to look again (ids deduped here). Files are untrusted: they come from another app, so each is size-capped, checked by its first
 * bytes (a photo, nothing else) and decoded before it is trusted. A bad file is skipped (with a note), never a crash, and is acked so it cannot
 * come back every time the app opens.
 */
import { loadFile } from '../../engine/photo';
import { newDraft } from '../../ui/Editor';
import { newId } from '../../drafts/store';
import { saver } from '../../drafts/queue';
import { templateOf } from '../../drafts/codec';
import type { Img } from '../../engine/types';
import type { SharedFile } from '../../platform/shareKit';

/** At most this many photos make one post (the plugin caps at 10 too). */
export const MAX_PHOTOS = 10;
/** The plugin shrinks to 2048 px / q90 (about 1 MB); anything far above that is not from the plugin. */
const MAX_BYTES = 24 * 1024 * 1024;

export type Shared = { file: File; img: Img; ow: number; oh: number };

/** JPEG, PNG or WebP by the first bytes (HEIC/HEIF are converted by the plugin before they get here). */
export function sniff(b: Uint8Array): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return 'image/png';
  if (b.length >= 12 && String.fromCharCode(...b.slice(0, 4)) === 'RIFF' && String.fromCharCode(...b.slice(8, 12)) === 'WEBP') return 'image/webp';
  return null;
}

/**
 * The addresses the plugin hands out are the WebView's own route to app files (`<scheme>://localhost/_capacitor_file_/…`, same origin);
 * on the website only QA's blob: URLs stand in. Nothing else is fetched.
 */
export function trustedUri(uri: string, origin = location.origin): boolean {
  try {
    const u = new URL(uri, origin);
    if (u.protocol === 'blob:') return true;
    return u.origin === origin || ((u.protocol === 'https:' || u.protocol === 'http:') && u.hostname === 'localhost' && u.pathname.startsWith('/_capacitor_file_/'));
  } catch {
    return false;
  }
}

/** Reads one shared photo; null when it is not a usable photo. */
export async function readPending(f: SharedFile): Promise<Shared | null> {
  try {
    if (!trustedUri(f.src)) return null;
    const res = await fetch(f.src);
    if (!res.ok) return null;
    const blob = await res.blob();
    if (!blob.size || blob.size > MAX_BYTES) return null;
    const type = sniff(new Uint8Array(await blob.slice(0, 16).arrayBuffer()));
    if (!type) return null;
    const file = new File([blob], /^[\w .-]{1,80}$/.test(f.name) ? f.name : `shared.${type.split('/')[1]}`, { type, lastModified: Date.now() });
    const img = await loadFile(file);
    return { file, img, ow: img.info?.ow ?? img.w, oh: img.info?.oh ?? img.h };
  } catch {
    return null;
  }
}

/** A Personal post from the shared photos (the same door for a Personal-only person, or "For me" on the Creator sheet): the template with the photos in its spots. */
export async function createPersonalDraft(o: { tplId: string; photos: Shared[] }): Promise<string> {
  const tpl = templateOf(o.tplId);
  if (!tpl) throw new Error('createPersonalDraft: unknown template ' + o.tplId);
  const base = newDraft(tpl);
  const raw = base.raw.map((_, i) => o.photos[i]?.img ?? null);
  const id = newId();
  saver.save(id, { ...base, raw }, undefined, 'draft');
  if (!(await saver.flush())) throw new Error('createPersonalDraft: the draft could not be saved');
  return id;
}
