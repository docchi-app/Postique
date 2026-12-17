import { SPLIT, type HomeCard } from '../../ui/homeSplit';

/** Every Home template that is a Reel with a beat plan (both sides, once each). */
export const beatCards = (): HomeCard[] => {
  const seen = new Set<string>();
  return [...SPLIT.personal, ...SPLIT.creator].filter((c) => c.kind === 'reel' && !!c.t.beat && !seen.has(c.t.id) && !!seen.add(c.t.id));
};
