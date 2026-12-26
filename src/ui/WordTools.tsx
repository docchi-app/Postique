/*
 * What can be done to the selected words, above their box in the Words sheet (basic-editing spec, slice 3b): size, turn, line up
 * and remove. The same things as the handles on the picture, for thumbs, keyboards and screen readers.
 */
import { useRef, type CSSProperties } from 'react';
import { useAbandon } from './WordBox';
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
  s: Record<'wordsSize' | 'wordsSmaller' | 'wordsBigger' | 'wordsLineUp' | 'wordsLeft' | 'wordsMiddle' | 'wordsRight' | 'wordsTurn' | 'wordsStraight' | 'wordsRemove', string>;
  /** Null: this field has no size to change (no words, or words that stay on their shape). */
  size: { now: number; range: SizeRange } | null;
  /** The slider was touched: sizes asked for until it is let go start from the words as they are now. */
  onHold: (on: boolean) => void;
  onSize: (s: number) => void;
  /** Degrees, clockwise. Null: these words stay as they are. */
  turn: { now: number } | null;
  onTurn: (r: number) => void;
  /** Null: fewer than two rows. */
  side: { now: WordAlign | null } | null;
  onSide: (al: WordAlign) => void;
  onRemove?: () => void;
};

export function WordTools({ s, size, onHold, onSize, turn, onTurn, side, onSide, onRemove }: Props) {
  // even steps for the eye: each one makes the letters bigger by the same share
  const span = size ? Math.log(size.range.max / size.range.min) || 1 : 1;
  const at = size ? Math.min(100, Math.max(0, (Math.log(size.now / size.range.min) / span) * 100)) : 0;
  const held = useRef(false);
  const hold = (on: boolean) => (held.current !== on ? ((held.current = on), onHold(on)) : undefined);
  useAbandon(() => hold(false));
  const step = (by: number) => size && onSize(Math.max(size.now, size.range.min) * by);
  // under a finger the slider stops at straight and upright; keys go degree by degree
  const stop = (n: number) => (held.current ? [0, -90, 90].find((q) => Math.abs(n - q) <= 4) : undefined) ?? n;
  if (!size && !turn && !side && !onRemove) return null;
  return (
    <div className="w-tools">
      {size && (
        <div className="w-size">
          <button type="button" className="w-step" aria-label={s.wordsSmaller} disabled={at <= 0} onClick={() => step(1 / 1.06)}>
            −
          </button>
          <div className="w-range">
            <span aria-hidden>{s.wordsSize}</span>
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
              onLostPointerCapture={() => hold(false)}
              onChange={(e) => onSize(size.range.min * Math.exp((Number(e.target.value) / 100) * span))}
            />
          </div>
          <button type="button" className="w-step" aria-label={s.wordsBigger} disabled={at >= 100} onClick={() => step(1.06)}>
            +
          </button>
        </div>
      )}
      {turn && (
        <div className="w-range w-turn">
          <span aria-hidden>{s.wordsTurn}</span>
          <input
            type="range"
            min={-179}
            max={180}
            step={1}
            value={turn.now}
            aria-label={s.wordsTurn}
            aria-valuetext={`${turn.now}°`}
            style={{ '--p': `${((turn.now + 179) / 359) * 100}%` } as CSSProperties}
            onPointerDown={() => hold(true)}
            onPointerUp={() => hold(false)}
            onPointerCancel={() => hold(false)}
            onLostPointerCapture={() => hold(false)}
            onChange={(e) => onTurn(stop(Number(e.target.value)))}
          />
          <button type="button" className="chip" disabled={!turn.now} onClick={() => onTurn(0)}>
            {s.wordsStraight}
          </button>
        </div>
      )}
      {(side || onRemove) && (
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
        </div>
      )}
    </div>
  );
}
