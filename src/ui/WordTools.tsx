/*
 * What can be done to the selected words, under their box in the Words sheet (basic-editing spec, slice 3b): size, line up, remove
 * and put back. The same things as the handles on the picture, for thumbs, keyboards and screen readers.
 */
import { useRef, type CSSProperties } from 'react';
import { rowsOf, type WordAlign, type WordBox } from '../engine/placed';

export type SizeRange = { min: number; max: number };
const SIDES: WordAlign[] = ['left', 'center', 'right'];

/** Where the rows of a block line up as the template draws it, or null when they do not. */
export function rowSide(b: WordBox): WordAlign | null {
  const rows = rowsOf(b).map((r) => [Math.min(...r.map((q) => q.x)), Math.max(...r.map((q) => q.x + q.w))]);
  const even = (at: (r: number[]) => number) => Math.max(...rows.map(at)) - Math.min(...rows.map(at)) < 1.5;
  return even(([a, b]) => a + b) ? 'center' : even(([a]) => a) ? 'left' : even(([, b]) => b) ? 'right' : null;
}

type Props = {
  s: Record<'wordsSize' | 'wordsSmaller' | 'wordsBigger' | 'wordsLineUp' | 'wordsLeft' | 'wordsMiddle' | 'wordsRight' | 'wordsRemove' | 'wordsAllBack', string>;
  /** Null: this field has no size to change (no words, or words that stay on their shape). */
  size: { now: number; range: SizeRange } | null;
  /** The slider was touched: sizes asked for until it is let go start from the words as they are now. */
  onHold: (on: boolean) => void;
  onSize: (s: number) => void;
  /** Null: fewer than two rows. */
  side: { now: WordAlign | null } | null;
  onSide: (al: WordAlign) => void;
  onRemove?: () => void;
  onAllBack?: () => void;
};

export function WordTools({ s, size, onHold, onSize, side, onSide, onRemove, onAllBack }: Props) {
  // even steps for the eye: each one makes the letters bigger by the same share
  const span = size ? Math.log(size.range.max / size.range.min) || 1 : 1;
  const at = size ? Math.min(100, Math.max(0, (Math.log(size.now / size.range.min) / span) * 100)) : 0;
  const held = useRef(false);
  const hold = (on: boolean) => (held.current !== on ? ((held.current = on), onHold(on)) : undefined);
  const step = (by: number) => size && onSize(Math.max(size.now, size.range.min) * by);
  if (!size && !side && !onRemove && !onAllBack) return null;
  return (
    <div className="w-tools">
      {size && (
        <div className="w-size">
          <button type="button" className="w-step" aria-label={s.wordsSmaller} disabled={at <= 0} onClick={() => step(1 / 1.06)}>
            −
          </button>
          <input
            type="range"
            min={0}
            max={100}
            step={0.5}
            value={at}
            aria-label={s.wordsSize}
            aria-valuetext={`${Math.round(at)}%`}
            style={{ '--p': `${at}%` } as CSSProperties}
            onPointerDown={() => hold(true)}
            onPointerUp={() => hold(false)}
            onPointerCancel={() => hold(false)}
            onChange={(e) => onSize(size.range.min * Math.exp((Number(e.target.value) / 100) * span))}
          />
          <button type="button" className="w-step" aria-label={s.wordsBigger} disabled={at >= 100} onClick={() => step(1.06)}>
            +
          </button>
        </div>
      )}
      {(side || onRemove || onAllBack) && (
        <div className="w-acts">
          {side && (
            <div className="w-side" role="group" aria-label={s.wordsLineUp}>
              {SIDES.map((al, i) => (
                <button key={al} type="button" className={side.now === al ? 'on' : ''} aria-pressed={side.now === al} aria-label={[s.wordsLeft, s.wordsMiddle, s.wordsRight][i]} onClick={() => onSide(al)}>
                  <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden>
                    <path d={`M3 5h14M${[3, 5.5, 8][i]} 10h9M3 15h14`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </button>
              ))}
            </div>
          )}
          {onRemove && (
            <button type="button" className="chip danger" onClick={onRemove}>
              {s.wordsRemove}
            </button>
          )}
          {onAllBack && (
            <button type="button" className="chip" onClick={onAllBack}>
              {s.wordsAllBack}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
