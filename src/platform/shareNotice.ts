/**
 * The one-line notice for a share-in that did not go cleanly. Pure (no Capacitor, no native): shareKit.ts re-exports it and the website stand-in
 * (shareKit-web.ts) uses the very same function, so callers behave the same everywhere and need no copy of their own.
 */
import type { SharedBatch } from './shareKit';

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
