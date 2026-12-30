/*
 * "More like this" on the template page: the rule of docs/team/features/template-page.md, section 5. Pure (no imports but
 * types), so qa/more-like.test.mjs can run it in node over the real list.
 */
import type { About, Theme } from './templateAbout';

export type Like = Pick<About, 'themes' | 'look' | 'form'> & {
  id: string;
  /** A carousel of two slides or more; the rest are single pages and stories. */
  slides: boolean;
};

const NEAR: Record<Theme, Theme[]> = {
  wedding: ['family', 'festive'],
  love: ['family', 'friends'],
  home: ['family', 'love'],
  birthday: ['friends', 'me'],
  food: ['shop'],
  festive: ['wedding', 'family', 'birthday'],
  me: ['friends', 'birthday'],
  quiet: ['trip', 'family'],
  year: ['friends', 'trip'],
  shop: ['food', 'wedding', 'family'],
  trip: ['friends', 'quiet'],
  friends: ['trip', 'love', 'birthday'],
  family: ['love', 'wedding'],
};

export const COUNT = 6;
/** On Personal, at most this many of the six share the page's main theme. */
const SAME_THEME_MAX = 4;

/** How alike `b` is to `a`: the themes (the first of the four that holds), then form, slides or single, and look. */
export function likeness(a: Like, b: Like) {
  const [main, second] = a.themes;
  const [bMain, bSecond] = b.themes;
  const themes = main === bMain ? 6 : main === bSecond ? 4 : second === bMain ? 4 : NEAR[main].includes(bMain) ? 2 : 0;
  return themes + (a.form === b.form ? 2 : 0) + (a.slides === b.slides ? 2 : 0) + (a.look === b.look ? 1 : 0);
}

/** The six templates of `list` (in Home's order, which settles ties) closest to `me`; never `me` itself. */
export function moreLike(me: Like, list: Like[], personal: boolean): string[] {
  const ranked = list
    .filter((t) => t.id !== me.id)
    .map((t, i) => ({ t, i, n: likeness(me, t) }))
    .sort((x, y) => y.n - x.n || x.i - y.i);
  let same = 0;
  const pick = ranked.filter(({ t }) => !personal || t.themes[0] !== me.themes[0] || ++same <= SAME_THEME_MAX).slice(0, COUNT);
  // Fewer than six within the limit: the best of the rest fill up.
  for (const r of ranked) {
    if (pick.length >= COUNT) break;
    if (!pick.includes(r)) pick.push(r);
  }
  return pick.map((r) => r.t.id);
}
