/*
 * "Colour from your photos · Change": a bottom sheet with ten shop colours and "From your photos". Sheet pattern of the app (scrim, page locked,
 * Back closes it). Picking sets the kit colour at once: the feed and every draft repaint (B0 seam 5).
 */
import { useState } from 'react';
import type { Lang } from '../i18n';
import { useBack } from '../platform/back';
import { useScrollLock } from '../ui/useScrollLock';
import { haptic } from '../ui/motion';
import type { Kit } from './contract';
import { autoKitColour, pickKitColour } from './kitActions';
import { hcOf, kitColourFrom } from './kitColour';
import { STRINGS_A } from './strings-a';

/** [hue, chroma, name] */
export const COLOURS: [number, number][] = [
  [8, 0.15],
  [28, 0.16],
  [50, 0.13],
  [85, 0.12],
  [122, 0.095],
  [150, 0.12],
  [195, 0.09],
  [268, 0.14],
  [300, 0.13],
  [335, 0.13],
];

const hueGap = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));

/** Which of the ten is nearest to the colour in use. */
export const colourIndex = (seed: Kit['colour']): number => {
  const { h } = hcOf(seed);
  return COLOURS.reduce((best, [c], i) => (hueGap(c, h) < hueGap(COLOURS[best]![0], h) ? i : best), 0);
};

export function ColourSheet({ kit, lang, onClose }: { kit: Kit; lang: Lang; onClose: () => void }) {
  const t = STRINGS_A[lang];
  const [closing, setClosing] = useState(false);
  const [busy, setBusy] = useState(false);
  useBack(true, () => setClosing(true));
  useScrollLock();
  const cur = hcOf(kit.colour);
  const near = (h: number) => hueGap(h, cur.h) < 6;
  const run = async (f: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(true);
    haptic();
    try {
      await f();
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className={'sheet-wrap' + (closing ? ' out' : '')} onClick={(e) => e.target === e.currentTarget && setClosing(true)}>
      <div className="sheet cr-sheet" role="dialog" aria-label={t.colourSheet} onAnimationEnd={(e) => closing && e.target === e.currentTarget && onClose()}>
        <div className="grabber" />
        <div className="sheet-head">
          <h2>{t.colourSheet}</h2>
          <button className="ghost" onClick={() => setClosing(true)} aria-label={t.done}>
            ✕
          </button>
        </div>
        <button className={'cr-auto' + (kit.colourAuto ? ' on' : '')} aria-pressed={kit.colourAuto} disabled={busy} onClick={() => void run(() => autoKitColour(kit))}>
          <i style={{ background: kit.colourAuto ? kit.colour.seed : undefined }} aria-hidden />
          {t.colourPhotos}
        </button>
        <div className="cr-swatches" role="group" aria-label={t.colourSheet}>
          {COLOURS.map(([h, c], i) => {
            const on = !kit.colourAuto && near(h);
            const hex = kitColourFrom(h, c).seed;
            return (
              <button key={h} className={'cr-sw' + (on ? ' on' : '')} aria-pressed={on} disabled={busy} aria-label={t.colourNames[i]} onClick={() => void run(() => pickKitColour(kit, h, c))}>
                <i style={{ background: hex }} />
              </button>
            );
          })}
        </div>
        <button className="primary wide" onClick={() => setClosing(true)}>
          {t.done}
        </button>
      </div>
    </div>
  );
}
