import './reels.css';
import { lengthsOf } from '../../engine/beat/plan';
import type { ReelLen, TransitionId } from '../../engine/beat/types';
import type { Img, Template } from '../../engine/types';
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
};

/** The two Reel blocks at the top of a beat template's Look panel: Short | Long, then the Transitions row. */
export function ReelPanel({ tpl, reel, lang, photos, onChange, withLength = true }: Props) {
  if (!tpl.beat) return null;
  const s = REEL_STRINGS[lang];
  const r = reel ?? DEFAULT_REEL;
  const offered = LENGTH_ORDER.filter((l) => lengthsOf(tpl.beat!).includes(l));
  const subs = Object.fromEntries(LENGTH_ORDER.map((l) => [l, s.seconds(lengthSeconds(tpl, l))])) as Record<ReelLen, string>;
  return (
    <div className="rl-panel">
      {withLength && offered.length > 1 && <LengthSplit value={r.len} options={offered} labels={{ short: s.short, long: s.long }} subs={subs} label={s.length} onChange={(len) => onChange({ len })} />}
      <TransitionRow value={r.tr} onChange={(tr: TransitionId) => onChange({ tr })} s={s} photos={photos} />
    </div>
  );
}
