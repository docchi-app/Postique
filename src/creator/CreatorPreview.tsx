/*
 * A hidden switch for the test build (owner testing Creator on the phone): 7 quick taps on "About Postique" in Settings open this sheet with one row,
 * "Creator preview: On / Off". It writes localStorage 'postique.dev.creator' ('1' / '0') and reloads, so every `creatorR1()` reader (and the native
 * share-in alias, which follows it at start) takes the new value. Nothing shows for anyone who does not tap 7 times.
 */
import { useRef, useState } from 'react';
import type { Lang } from '../i18n';
import { useBack } from '../platform/back';
import { useScrollLock } from '../ui/useScrollLock';
import { creatorR1 } from '../ui/shellFlags';
import { STRINGS_A } from './strings-a';

const TAPS = 7;
const WITHIN_MS = 4000;

/** Counts taps; calls `onOpen` on the 7th within 4 s. */
export function useSevenTaps(onOpen: () => void) {
  const taps = useRef<number[]>([]);
  return () => {
    const now = Date.now();
    taps.current = [...taps.current.filter((t) => now - t < WITHIN_MS), now];
    if (taps.current.length >= TAPS) {
      taps.current = [];
      onOpen();
    }
  };
}

export function CreatorPreviewSheet({ lang, onClose }: { lang: Lang; onClose: () => void }) {
  const t = STRINGS_A[lang];
  const [closing, setClosing] = useState(false);
  useBack(true, () => setClosing(true));
  useScrollLock();
  const on = creatorR1();
  const flip = () => {
    try {
      localStorage.setItem('postique.dev.creator', on ? '0' : '1');
    } catch {
      return setClosing(true);
    }
    location.reload();
  };
  return (
    <div className={'sheet-wrap' + (closing ? ' out' : '')} onClick={(e) => e.target === e.currentTarget && setClosing(true)}>
      <div className="sheet cr-sheet" role="dialog" aria-label={t.previewTitle} onAnimationEnd={(e) => closing && e.target === e.currentTarget && onClose()}>
        <div className="grabber" />
        <div className="sheet-head">
          <h2>{t.previewTitle}</h2>
          <button className="ghost" onClick={() => setClosing(true)} aria-label={t.done}>
            ✕
          </button>
        </div>
        <button className="cr-auto cr-preview-row" role="switch" aria-checked={on} onClick={flip}>
          <span>{t.previewTitle}: <b>{on ? t.previewOn : t.previewOff}</b></span>
          <span className={'cr-switch' + (on ? ' on' : '')} aria-hidden />
        </button>
        <p className="cr-note">{t.previewNote}</p>
      </div>
    </div>
  );
}
