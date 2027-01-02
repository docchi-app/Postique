/*
 * Home, split into Personal | Creator (templates-v2, D-028 / D-029 / D-030). The two lists below are the cards each side shows,
 * in order: the 20 audit-1B keepers that stay on Home, the three wave-0 templates and the six wave-1 templates. A few
 * templates sit on both sides (Year wrapped, Festive card, Profile puzzle). One card per concept: a template with looks that
 * change the slide count (Scrapbook, Before / after, Festive card) is ONE card, and 1 or 3 slides is a look chip in its editor.
 *
 * The badge says how many slides and the subline how many photos, worked out from the template itself, so they stay true
 * when a template changes: "5 slides", "1 or 3 slides", "Story · 4 photos". A variable-slide carousel (`Template.seq`) says its range, from its own data.
 */
import { layoutSlots } from '../engine/layout';
import { pagesOf, isCarousel, isPuzzle, type Template } from '../engine/types';
import { STRINGS, type Strings } from '../i18n';
import { photoRange } from '../engine/seq';
import { TEMPLATES } from '../templates';
import { RETIRED, RETIRED_LOOKS } from '../templates/retired';
import { reelTemplates } from './shellFlags';

export type Side = 'personal' | 'creator';

export type HomeCard = {
  t: Template;
  /** Card name [English, Hindi]. */
  name: [string, string];
  /** One line on who it is for (English only; the Hindi cards leave it out). */
  best: string;
  /** Wave-1 cards carry a "New" chip. */
  isNew: boolean;
  /** `reel` for a story template that is a Reel (the subline says so). */
  kind: 'story' | 'reel';
};

type Row = [id: string, best: string, opts?: { name?: [string, string]; isNew?: boolean; kind?: 'reel' }];

const byId = new Map(TEMPLATES.map((t) => [t.id, t]));

/** The card for a row. A row whose template is missing (a design that could not be built is left out) shows no card: an error here would be a blank page. */
const card = ([id, best, o]: Row): HomeCard[] => {
  const t = byId.get(id);
  if (!t) {
    console.error('Home: no template ' + id);
    return [];
  }
  return [{ t, name: o?.name ?? [t.name, t.nameHi], best, isNew: !!o?.isNew, kind: o?.kind ?? 'story' }];
};

const WRAPPED: Row = ['w0-wrapped', 'Your year, album style', { name: ['Year wrapped', 'साल का रैप'] }];
const WRAPPED12: Row = ['w3-wrapped12', 'Your year, one plate a month', { isNew: true }];
const festive = (best: string): Row => ['w1-festive', best, { isNew: true }];
const PUZZLE: Row = ['puzzle', 'A big picture on your profile', { name: ['Profile puzzle', 'प्रोफ़ाइल पज़ल'] }];

/** Every card ever on Home, retired ones and hidden Reels included: for the names of old drafts. To offer a template, read SPLIT. */
export const NAMED: Record<Side, HomeCard[]> = {
  personal: (
    [
      ['d-till-the-lights', 'One evening, from day to dark', { isNew: true }],
      ['d-what-we-ate', 'Everything you ate, edge to edge', { isNew: true }],
      ['d-the-night-before', 'Mehndi, marigolds, the night before', { isNew: true }],
      ['d-roll-3', 'Your photos like a roll of film', { isNew: true }],
      ['d-everyone-stayed', 'One party, on tilted prints', { isNew: true }],
      ['d-in-the-car', 'A road trip and the talk in the car', { isNew: true }],
      ['d-still-up', 'A night out, sunset to sunrise', { isNew: true }],
      ['d-nothing-planned', 'A slow day, small and quiet', { isNew: true }],
      ['d-closer', 'Small photos that keep coming nearer', { isNew: true }],
      ['d-out-all-day', 'One long day, over one wide view', { isNew: true }],
      ['d-out-all-day-b', 'One long day, over one wide view', { isNew: true }],
      ['d-just-one-photo', 'One group photo, the long way round', { isNew: true }],
      ['d-just-one-photo-b', 'One group photo, the long way round', { isNew: true }],
      ['d-all-of-it', 'Your whole trip, edge to edge', { isNew: true }],
      ['d-one-then-many', 'One big photo, then several', { isNew: true }],
      ['d-dabba', 'A week of lunches, one tin at a time', { isNew: true }],
      ['d-new-keys', 'Your new home, room by room', { isNew: true }],
      ['d-new-keys-b', 'Your new home, room by room', { isNew: true }],
      ['d-two-cities', 'For the two of you, far apart', { isNew: true }],
      ['d-two-cities-b', 'For the two of you, far apart', { isNew: true }],
      ['d-two-cities-c', 'For the two of you, far apart', { isNew: true }],
      ['d-two-cities-d', 'For the two of you, far apart', { isNew: true }],
      ['d-window-seat', 'A train journey, seen from your seat', { isNew: true }],
      ['d-window-seat-b', 'A train journey, seen from your seat', { isNew: true }],
      ['d-window-seat-c', 'A train journey, seen from your seat', { isNew: true }],
      ['d-one-long-sentence', 'Moving in, told in one breath', { isNew: true }],
      ['d-one-long-sentence-b', 'Moving in, told in one breath', { isNew: true }],
      ['d-one-long-sentence-c', 'Moving in, told in one breath', { isNew: true }],
      ['d-hold-my-hand', 'Someone small, growing up', { isNew: true }],
      ['d-hold-my-hand-b', 'Someone small, growing up', { isNew: true }],
      ['d-since-1987', 'Your craft or shop, and its years', { isNew: true }],
      ['d-since-1987-b', 'Your craft or shop, and its years', { isNew: true }],
      ['d-didi-ki-shaadi', 'Every ceremony, on taped prints', { isNew: true }],
      ['d-sea-line', 'One horizon through every slide', { isNew: true }],
      ['d-sea-line-b', 'One horizon through every slide', { isNew: true }],
      ['d-december-kept', 'The month’s photos on one table', { isNew: true }],
      ['d-december-kept-b', 'The month’s photos on one table', { isNew: true }],
      ['d-her-hands', 'A quiet post for someone you love', { isNew: true }],
      ['d-her-hands-b', 'A quiet post for someone you love', { isNew: true }],
      ['d-two-days-udaipur', 'A short trip in prints and notes', { isNew: true }],
      ['d-two-days-udaipur-b', 'A short trip in prints and notes', { isNew: true }],
      ['d-six-yards', 'Sarees and textiles, like a lookbook', { isNew: true }],
      ['w5-album', 'Taped prints and handwritten notes', { isNew: true }],
      ['w5-torn', 'Big photos with torn edges', { isNew: true }],
      ['w5-tone', 'Lots of photos on one colour', { isNew: true }],
      ['w5-ribbon', 'Instant photos along a ribbon', { isNew: true }],
      ['w5-magazine', 'Your photos as a magazine', { isNew: true }],
      ['w5-gutter', 'A clean grid that keeps going', { isNew: true }],
      ['w5-over', 'Prints lying on big photos', { isNew: true }],
      ['w5-over-b', 'Prints lying on big photos', { isNew: true }],
      ['w5-contact', 'Photos on black, like film', { isNew: true }],
      ['w5-white-room', 'A gallery wall of your photos', { isNew: true }],
      ['w5-long-view', 'Edge-to-edge photos, few words', { isNew: true }],
      ['w5-long-view-b', 'Edge-to-edge photos, few words', { isNew: true }],
      ['w5-by-hand', 'Loose prints and handwriting', { isNew: true }],
      ['w5-inset', 'A print over every join', { isNew: true }],
      ['w5-inset-b', 'A print over every join', { isNew: true }],
      WRAPPED12,
      ['w3-wrapped12-reel', 'Your year, one beat a month', { isNew: true, kind: 'reel' }],
      ['w3-ekdor', 'Kites, rooftops, one long day', { isNew: true, kind: 'reel' }],
      ['w3-threelights', 'Republic Day, in three lights', { isNew: true }],
      ['w0-dump', 'The week, the month, the trip', { name: ['Photo dump', 'फ़ोटो डंप'] }],
      ['w2-beatdump', 'A cut on every beat', { isNew: true, kind: 'reel' }],
      ['w1-trip', 'Long weekends and holidays', { isNew: true }],
      ['w1-birthday', 'Your birthday, or a friend’s', { isNew: true }],
      ['w1-besties', 'Nights out with your people', { isNew: true }],
      ['w1-scrapbook', 'One day worth keeping', { isNew: true }],
      festive('Festival wishes, all year'),
      WRAPPED,
      ['monthrecap', 'Monthly recap', { name: ['Month recap', 'महीने का रीकैप'] }],
      ['dump', 'Photo dumps', { name: ['Photo dump story', 'फ़ोटो डंप स्टोरी'] }],
      ['flashcut', 'High-energy Reels', { name: ['Flash-cut Reel', 'फ़्लैश-कट रील'], kind: 'reel' }],
      ['booth', 'Selfies with your people', { name: ['Photo booth strip', 'फ़ोटो बूथ पट्टी'] }],
      ['ticket', 'Trip announcements', { name: ['Trip ticket', 'ट्रिप टिकट'] }],
      ['bestie', 'Best friend or couple posts', { name: ['You & me', 'तुम और मैं'] }],
      ['cover', 'Main-character moments', { name: ['Solo cover', 'सोलो कवर'] }],
      ['birthday', 'Birthday wishes', { name: ['Birthday wish', 'बर्थडे विश'] }],
      ['split', 'Then and now', { name: ['Then / now', 'तब / अब'] }],
      PUZZLE,
      ['dumpgrid', 'Photo dumps', { name: ['Photo dump grid', 'फ़ोटो डंप ग्रिड'] }],
    ] as Row[]
  ).flatMap(card),
  creator: (
    [
      ['d-sold-by-noon', 'A day in your shop, by the clock', { isNew: true }],
      ['d-six-yards', 'Your sarees, like a lookbook', { isNew: true }],
      ['d-since-1987', 'Your craft, and the years in it', { isNew: true }],
      ['d-since-1987-b', 'Your craft, and the years in it', { isNew: true }],
      WRAPPED12,
      ['w3-wrapped12-reel', 'Your year, as a Reel', { isNew: true, kind: 'reel' }],
      ['w3-threelights', 'Republic Day, from your page', { isNew: true }],
      ['w0-tips', 'Weekly tips that get saved', { name: ['Tips carousel', 'टिप्स कैरोसेल'] }],
      ['w1-beforeafter', 'Makeovers, services, edits', { isNew: true }],
      ['catalogue', 'Selling with details', { name: ['Product carousel', 'प्रोडक्ट कैरोसेल'] }],
      ['drop', 'Selling one product', { name: ['Product drop story', 'प्रोडक्ट ड्रॉप स्टोरी'] }],
      ['countdown', 'Big reveals', { name: ['Announcement', 'ऐलान'], kind: 'reel' }],
      festive('Greetings from your page'),
      ['dayinlife', 'A day at the studio', { name: ['Day in my life', 'मेरा एक दिन'] }],
      ['split', 'Before and after, then and now', { name: ['Then / now', 'तब / अब'] }],
      WRAPPED,
      PUZZLE,
    ] as Row[]
  ).flatMap(card),
};

const offered = (l: HomeCard[]) => l.filter((c) => !RETIRED.has(c.t.id) && (reelTemplates() || c.kind !== 'reel'));
/** The cards Home offers: no retired template, and no Reel while they are hidden (D-122). */
export const SPLIT: Record<Side, HomeCard[]> = { personal: offered(NAMED.personal), creator: offered(NAMED.creator) };

/** A template's card, offered or hidden. */
export const cardOf = (id: string): HomeCard | undefined => NAMED.personal.find((c) => c.t.id === id) ?? NAMED.creator.find((c) => c.t.id === id);

/**
 * What a notification calls each template in a sentence ("Your <name> is still buffering"): a short name of at most 12 characters (the longest
 * title has to fit in 40), or "post" when the name does not read as a thing ("Besties", "You & me", "Then / now"). Every card on Home needs an entry:
 * qa/notify-copy.mjs fails when one is missing or too long. English only, whatever the app language.
 */
export const NOTIF_NAME: Record<string, string> = {
  'w3-wrapped12-reel': 'Year Reel',
  'd-didi-ki-shaadi': 'Wedding post',
  'd-sea-line': 'Sea post',
  'd-sea-line-b': 'Sea post',
  'd-december-kept': 'December',
  'd-december-kept-b': 'December',
  'd-her-hands': 'Her hands',
  'd-her-hands-b': 'Her hands',
  'd-two-days-udaipur': 'Udaipur trip',
  'd-two-days-udaipur-b': 'Udaipur trip',
  'd-six-yards': 'Six yards',
  'd-out-all-day': 'Out all day',
  'd-out-all-day-b': 'Out all day',
  'd-all-of-it': 'Photo wall',
  'd-one-then-many': 'post',
  'd-till-the-lights': 'Evening post',
  'd-what-we-ate': 'Food post',
  'd-the-night-before': 'Mehndi post',
  'd-roll-3': 'Film roll',
  'd-everyone-stayed': 'Party post',
  'd-in-the-car': 'Road trip',
  'd-still-up': 'Night out',
  'd-nothing-planned': 'Slow day',
  'd-closer': 'Closer',
  'd-sold-by-noon': 'Shop post',
  'd-just-one-photo': 'One photo',
  'd-just-one-photo-b': 'One photo',
  'd-dabba': 'Dabba',
  'd-new-keys': 'New keys',
  'd-new-keys-b': 'New keys',
  'd-two-cities': 'Two cities',
  'd-two-cities-b': 'Two cities',
  'd-two-cities-c': 'Two cities',
  'd-two-cities-d': 'Two cities',
  'd-window-seat': 'Window seat',
  'd-window-seat-b': 'Window seat',
  'd-window-seat-c': 'Window seat',
  'd-one-long-sentence': 'One sentence',
  'd-one-long-sentence-b': 'One sentence',
  'd-one-long-sentence-c': 'One sentence',
  'd-hold-my-hand': 'Hold my hand',
  'd-hold-my-hand-b': 'Hold my hand',
  'd-since-1987': 'Since 1987',
  'd-since-1987-b': 'Since 1987',
  'w5-album': 'Album',
  'w5-torn': 'Torn paper',
  'w5-tone': 'One tone',
  'w5-ribbon': 'Ribbon',
  'w5-magazine': 'Photo issue',
  'w5-gutter': 'White lines',
  'w5-over': 'Photo stack',
  'w5-over-b': 'Photo stack',
  'w5-contact': 'Contact page',
  'w5-white-room': 'White room',
  'w5-long-view': 'Long view',
  'w5-long-view-b': 'Long view',
  'w5-by-hand': 'By hand',
  'w5-inset': 'Photo prints',
  'w5-inset-b': 'Photo prints',
  'w0-dump': 'Photo dump',
  'w1-trip': 'Trip',
  'w1-birthday': 'Birthday',
  'w1-besties': 'post',
  'w1-scrapbook': 'Scrapbook',
  'w1-festive': 'Festive card',
  'w3-threelights': 'Republic Day',
  'w0-wrapped': 'Year wrapped',
  'w3-wrapped12': 'Year recap',
  monthrecap: 'Month recap',
  dump: 'Dump story',
  flashcut: 'Reel',
  'w2-beatdump': 'Photo dump',
  'w3-ekdor': 'Kite reel',
  booth: 'Booth strip',
  ticket: 'Trip ticket',
  bestie: 'post',
  cover: 'Solo cover',
  birthday: 'Birthday',
  split: 'post',
  puzzle: 'Puzzle',
  dumpgrid: 'Dump grid',
  'w0-tips': 'Carousel',
  'w1-beforeafter': 'post',
  catalogue: 'Carousel',
  drop: 'Product drop',
  countdown: 'Announcement',
  dayinlife: 'post',
};

/** A card's name on Home (English), by template id. */
export const homeNameOf = (id: string): string => cardOf(id)?.name[0] ?? byId.get(id)?.name ?? id;

/** What a notification calls this template (see NOTIF_NAME); an id with no entry falls back to "post". */
export const notifNameOf = (id: string): string => NOTIF_NAME[id] ?? 'post';

const uniq = (a: number[]) => [...new Set(a)].sort((x, y) => x - y);

/** What a card says about its size, in the app's language: the carousel badge and the subline. Counts come from the template. */
export function cardLine(c: HomeCard, s: Strings): { badge?: string; sub: string } {
  const t = c.t;
  const offeredLooks = t.layouts?.filter((l) => !RETIRED_LOOKS.has(l.id));
  const ls = offeredLooks?.length ? offeredLooks : undefined;
  const photos = uniq(ls ? ls.map(layoutSlots) : [t.slots]);
  if (t.seq) {
    // A variable-slide carousel says its range, from its own data: "3–10 slides", "6–23 photos".
    const { min, max } = photoRange(t);
    return { badge: t.seq.badge[s === STRINGS.hi ? 'hi' : 'en'], sub: min === max ? s.photosList([min]) : s.photosRange(min, max) };
  }
  if (isCarousel(t)) {
    const pages = uniq(ls ? ls.map((l) => pagesOf(t, l)) : [pagesOf(t)]);
    return { badge: s.slidesList(pages), sub: s.photosList(photos) };
  }
  if (isPuzzle(t)) {
    const cols = t.puzzle?.cols ?? 3;
    const posts = uniq((ls ?? []).map((l) => cols * (l.rows ?? 3)));
    return { sub: `${s.postsList(posts)} · ${s.photosList([t.slots])}` };
  }
  const n = photos.length > 1 ? s.photosRange(photos[0], photos[photos.length - 1]) : s.photosList(photos);
  return { sub: `${c.kind === 'reel' ? s.reel : s.story} · ${n}` };
}

const KEY = 'postique.homeSide';

/** The side Home opens on: the one the person used last (kept on the device), else Personal. */
export function readSide(): Side {
  try {
    const v = localStorage.getItem(KEY);
    if (v === 'personal' || v === 'creator') return v;
  } catch {
    // Storage blocked or full: Personal.
  }
  return 'personal';
}

export function saveSide(v: Side) {
  try {
    localStorage.setItem(KEY, v);
  } catch {
    // Not remembered; Home still works.
  }
}
