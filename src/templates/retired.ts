/*
 * Templates no longer offered (carousel audit, docs/team/research/carousel-audit.md). Every place that offers a template leaves these out.
 * They stay in TEMPLATES and keep their Home and notification names, so old drafts open, show, edit and save as before.
 */
export const RETIRED: ReadonlySet<string> = new Set(['w5-tone', 'w5-by-hand', 'w0-dump', 'w1-trip', 'w1-besties', 'w0-wrapped', 'dumpgrid', 'monthrecap']);

/** Looks no longer offered, of a template that stays (Scrapbook keeps its 1-slide look). A draft saved with one keeps it and its chip. */
export const RETIRED_LOOKS: ReadonlySet<string> = new Set(['sb-3']);
/** Words only a retired look shows, by template: left out of the Words list with the look. */
export const RETIRED_LOOK_WORDS: Readonly<Record<string, { look: string; keys: readonly string[] }>> = {
  'w1-scrapbook': { look: 'sb-3', keys: ['n1', 'end', 'endSub'] },
};
