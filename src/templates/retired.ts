/*
 * Templates no longer offered (carousel audit, docs/team/research/carousel-audit.md). Every place that offers a template leaves these out.
 * They stay in TEMPLATES and keep their Home and notification names, so old drafts open, show, edit and save as before.
 * The "d-" ones have a fixed or lighter copy that took their place (REPLACED).
 */
export const RETIRED: ReadonlySet<string> = new Set(['w5-tone', 'w5-by-hand', 'w0-dump', 'w1-trip', 'w1-besties', 'w0-wrapped', 'dumpgrid', 'monthrecap', 'd-new-keys', 'd-two-cities', 'd-one-long-sentence', 'd-window-seat', 'd-hold-my-hand', 'd-one-long-sentence-b', 'd-two-cities-b', 'd-her-hands', 'd-since-1987', 'd-december-kept', 'd-two-cities-c', 'd-window-seat-b', 'd-sea-line', 'd-two-days-udaipur', 'd-just-one-photo', 'w5-over', 'w5-long-view', 'w5-inset', 'd-out-all-day']);

/** A fixed copy and the design it took the place of: to the person it is the same carousel, so it is not announced as new. A copy of a copy comes after it (seen.ts goes through them in order). */
export const REPLACED: Readonly<Record<string, string>> = { 'd-new-keys-b': 'd-new-keys', 'd-two-cities-b': 'd-two-cities', 'd-one-long-sentence-b': 'd-one-long-sentence', 'd-window-seat-b': 'd-window-seat', 'd-hold-my-hand-b': 'd-hold-my-hand', 'd-one-long-sentence-c': 'd-one-long-sentence-b', 'd-two-cities-c': 'd-two-cities-b', 'd-her-hands-b': 'd-her-hands', 'd-since-1987-b': 'd-since-1987', 'd-december-kept-b': 'd-december-kept', 'd-two-cities-d': 'd-two-cities-c', 'd-window-seat-c': 'd-window-seat-b', 'd-sea-line-b': 'd-sea-line', 'd-two-days-udaipur-b': 'd-two-days-udaipur', 'd-just-one-photo-b': 'd-just-one-photo', 'w5-over-b': 'w5-over', 'w5-long-view-b': 'w5-long-view', 'w5-inset-b': 'w5-inset', 'd-out-all-day-b': 'd-out-all-day' };

/** Looks no longer offered, of a template that stays (Scrapbook keeps its 1-slide look). A draft saved with one keeps it and its chip. */
export const RETIRED_LOOKS: ReadonlySet<string> = new Set(['sb-3']);
/** Words only a retired look shows, by template: left out of the Words list with the look. */
export const RETIRED_LOOK_WORDS: Readonly<Record<string, { look: string; keys: readonly string[] }>> = {
  'w1-scrapbook': { look: 'sb-3', keys: ['n1', 'end', 'endSub'] },
};
