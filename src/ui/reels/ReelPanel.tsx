import './reels.css';
import { lengthsOf } from '../../engine/beat/plan';
import type { ReelLen, TransitionId } from '../../engine/beat/types';
import type { Img, Template } from '../../engine/types';
import type { CSSProperties } from 'react';
import { haptic } from '../motion';
import type { Motion } from '../../music/types';
import { LengthSplit } from './LengthSplit';
import { TransitionRow } from './TransitionRow';
import { DEFAULT_REEL, lengthSeconds, type ReelChoice } from './reel';
import { LENGTH_ORDER, REEL_STRINGS } from './strings';

type Props = {
  tpl: Template;
  reel: ReelChoice | undefined;
  lang: 'en' | 'hi';
  /** The draft's photos, in order: the Transitions tiles play on the first two. */
  photos: Img[];
  onChange: (patch: Partial<ReelChoice>) => void;
  /** The Short | Long split lives in the Music tool once a Reel has one (W3b); the Look panel keeps the transitions. Default true. */
  withLength?: boolean;
  /** The song's M2 motion tag: what the Motion row shows while the person has not chosen (else Lively). */
  songMotion?: Motion;
  /** The output is a video (Reel / Status video). The Transitions row is hidden for posts, carousels and stills. Default true: a beat template is a Reel. */
  video?: boolean;
};

const MOTION_ORDER: Motion[] = ['calm', 'lively', 'bold'];

/** Calm | Lively | Bold: how fast and how hard the changes land. Writes `reel.motion`; the default is the song's tag, else Lively. */
function MotionRow({ value, onChange, s }: { value: Motion; onChange: (m: Motion) => void; s: (typeof REEL_STRINGS)['en'] }) {
  const at = MOTION_ORDER.indexOf(value);
  return (
    <div className="rl-mo">
      <div className="rl-h">
        <b>{s.motion}</b>
        <span>{s.motionNote}</span>
      </div>
      <div className="rl-split rl-mosplit" role="radiogroup" aria-label={s.motion} style={{ '--n': 3, '--i': at } as CSSProperties}>
        <i className="rl-pill" aria-hidden />
        {MOTION_ORDER.map((m) => (
          <button key={m} role="radio" aria-checked={value === m} data-motion={m} className={value === m ? 'on' : ''} onClick={() => value !== m && (haptic(), onChange(m))}>
            <b>{s.mo[m]}</b>
          </button>
        ))}
      </div>
      <p className="rl-hint" aria-live="polite">
        {s.moHint[value]}
      </p>
    </div>
  );
}

/** The two Reel blocks at the top of a beat template's Look panel: Short | Long, then the Transitions row. */
export function ReelPanel({ tpl, reel, lang, photos, onChange, withLength = true, songMotion, video = true }: Props) {
  if (!tpl.beat) return null;
  const s = REEL_STRINGS[lang];
  const r = reel ?? DEFAULT_REEL;
  const offered = LENGTH_ORDER.filter((l) => lengthsOf(tpl.beat!).includes(l));
  const subs = Object.fromEntries(LENGTH_ORDER.map((l) => [l, s.seconds(lengthSeconds(tpl, l))])) as Record<ReelLen, string>;
  return (
    <div className="rl-panel">
      {withLength && offered.length > 1 && <LengthSplit value={r.len} options={offered} labels={{ short: s.short, long: s.long }} subs={subs} label={s.length} onChange={(len) => onChange({ len })} />}
      <MotionRow value={r.motion ?? songMotion ?? 'lively'} onChange={(motion) => onChange({ motion })} s={s} />
      {video && <TransitionRow value={r.tr} onChange={(tr: TransitionId) => onChange({ tr })} s={s} photos={photos} motion={r.motion ?? songMotion ?? 'lively'} />}
    </div>
  );
}
