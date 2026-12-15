/*
 * Home, split into Personal | Creator (templates-v2, D-028 / D-029 / D-030). The two lists below are the cards each side shows,
 * in order: the 20 audit-1B keepers that stay on Home, the three wave-0 templates and the six wave-1 templates. A few
 * templates sit on both sides (Year wrapped, Festive card, Profile puzzle). One card per concept: a template with looks that
 * change the slide count (Scrapbook, Before / after, Festive card) is ONE card, and 1 or 3 slides is a look chip in its editor.
 *
 * The badge says how many slides and the subline how many photos, worked out from the template itself, so they stay true
 * when a template changes: "5 slides", "1 or 3 slides", "Story · 4 photos". (When variable slides ship they become ranges.)
 * Legacy keepers whose default copy still has sample names or a sample @handle show the D-029 copy ("you / me", no names,
 * empty handle) on their card through `text`; their template files still need that copy pass (audit-1b fix lists).
 */
import { layoutSlots } from '../engine/layout';
import { pagesOf, isCarousel, isPuzzle, type Template } from '../engine/types';
import type { Strings } from '../i18n';
import { TEMPLATES } from '../templates';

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
  /** Default copy shown on the card instead of the template's own (copy pass pending in the template file). */
  text?: Record<string, string>;
};

/** D-029 copy for legacy keepers (audit-1b fix lists), until their template files get the copy pass. */
const COPY_PASS: Record<string, Record<string, string>> = {
  ticket: { name: 'YOU + 3' },
  cover: { line: 'main character, no notes' },
  birthday: { name: 'Happy birthday to me' },
  bestie: { a: 'you', b: 'me' },
  drop: { handle: '' },
  catalogue: { handle: '' },
};

type Row = [id: string, best: string, opts?: { name?: [string, string]; isNew?: boolean; kind?: 'reel' }];

const byId = new Map(TEMPLATES.map((t) => [t.id, t]));

const card = ([id, best, o]: Row): HomeCard => {
  const t = byId.get(id);
  if (!t) throw new Error('Home: no template ' + id);
  return { t, name: o?.name ?? [t.name, t.nameHi], best, isNew: !!o?.isNew, kind: o?.kind ?? 'story', text: COPY_PASS[id] };
};

const WRAPPED: Row = ['w0-wrapped', 'Your year, album style', { name: ['Year wrapped', 'साल का रैप'] }];
const festive = (best: string): Row => ['w1-festive', best, { isNew: true }];
const PUZZLE: Row = ['puzzle', 'A big picture on your profile', { name: ['Profile puzzle', 'प्रोफ़ाइल पज़ल'] }];

export const SPLIT: Record<Side, HomeCard[]> = {
  personal: (
    [
      ['w0-dump', 'The week, the month, the trip', { name: ['Photo dump', 'फ़ोटो डंप'] }],
      ['w1-trip', 'Long weekends and holidays', { isNew: true }],
      ['w1-birthday', 'Your birthday, or a friend’s', { isNew: true }],
      ['w1-besties', 'Nights out with your people', { isNew: true }],
      ['w1-scrapbook', 'One day worth keeping', { isNew: true }],
      festive('Lohri, Sankranti, Republic Day'),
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
  ).map(card),
  creator: (
    [
      ['w0-tips', 'Weekly tips that get saved', { name: ['Tips carousel', 'टिप्स कैरोसेल'] }],
      ['w1-beforeafter', 'Makeovers, services, edits', { isNew: true }],
      ['catalogue', 'Selling with details', { name: ['Product carousel', 'प्रोडक्ट कैरोसेल'] }],
      ['drop', 'Selling one product', { name: ['Product drop story', 'प्रोडक्ट ड्रॉप स्टोरी'] }],
      ['countdown', 'Big reveals', { name: ['Announcement', 'ऐलान'] }],
      festive('Greetings from your page'),
      ['dayinlife', 'A day at the studio', { name: ['Day in my life', 'मेरा एक दिन'] }],
      WRAPPED,
      PUZZLE,
    ] as Row[]
  ).map(card),
};

const uniq = (a: number[]) => [...new Set(a)].sort((x, y) => x - y);

/** What a card says about its size, in the app's language: the carousel badge and the subline. Counts come from the template. */
export function cardLine(c: HomeCard, s: Strings): { badge?: string; sub: string } {
  const t = c.t;
  const ls = t.layouts?.length ? t.layouts : undefined;
  const photos = uniq(ls ? ls.map(layoutSlots) : [t.slots]);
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
