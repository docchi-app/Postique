import type { CSSProperties } from 'react';
import type { ReelLen } from '../../engine/beat/types';
import { haptic } from '../motion';

type Props = {
  value: ReelLen;
  /** The lengths the template offers; one it does not offer is not shown. */
  options: ReelLen[];
  labels: Record<ReelLen, string>;
  /** The second line of each button, from the compiled plan: "9.6 s" (W3 adds "· 16 beats"). */
  subs: Record<ReelLen, string>;
  label: string;
  /** Lengths that cannot be chosen (a song too short for Long): shown dimmed, a tap does nothing. */
  disabled?: ReelLen[];
  onChange: (v: ReelLen) => void;
};

/** The Short | Long two-way split (the mockup's `.split.tall`): a pill slides under the chosen one. Standalone, so W3 can move it into its music bar. */
export function LengthSplit({ value, options, labels, subs, label, disabled = [], onChange }: Props) {
  const at = Math.max(0, options.indexOf(value));
  return (
    <div className="rl-split" role="radiogroup" aria-label={label} style={{ '--n': options.length, '--i': at } as CSSProperties}>
      <i className="rl-pill" aria-hidden />
      {options.map((o) => (
        <button
          key={o}
          role="radio"
          aria-checked={value === o}
          aria-disabled={disabled.includes(o) || undefined}
          className={(value === o ? 'on' : '') + (disabled.includes(o) ? ' off' : '')}
          onClick={() => value !== o && !disabled.includes(o) && (haptic(), onChange(o))}
        >
          <b>{labels[o]}</b>
          <small>{subs[o]}</small>
        </button>
      ))}
    </div>
  );
}
