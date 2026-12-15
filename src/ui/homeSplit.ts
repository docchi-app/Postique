/*
 * BRANCH-ONLY PREVIEW (design/wave1): Home split into Personal | Creator, shown only with ?mock=home-split.
 * Not for main: the Home split builder replaces this with the real lists and copy (templates-v2, D-028/D-029).
 * Lists: the 20 audit-1B keepers that stay on Home, the 3 wave-0 drafts and the 6 wave-1 drafts. Shared templates
 * (Year wrapped, Festive card, Profile puzzle) appear on both sides. Card names say what the template is; the badge
 * says how many slides (a range once variable slides ships) and the subline how many photos.
 */
import type { Template } from '../engine/types';
import { TEMPLATES } from '../templates';
import { dumpW0Tpl } from '../templates/wave0/dump';
import { tipsTpl } from '../templates/wave0/tips';
import { wrappedTpl } from '../templates/wave0/wrapped';
import { DRAFTS } from '../templates/wave1';

export const HOME_SPLIT = typeof location !== 'undefined' && new URLSearchParams(location.search).get('mock') === 'home-split';

export type Side = 'personal' | 'creator';

export type MockCard = {
  t: Template;
  name: string;
  nameHi: string;
  best: string;
  /** Carousel badge: slides. Missing = no badge (stories, Reels). */
  badge?: string;
  /** Subline: photos (and the format for stories). */
  sub: string;
  isNew?: boolean;
};

const ALL = [...TEMPLATES, dumpW0Tpl, tipsTpl, wrappedTpl, ...DRAFTS];
const T = (id: string) => {
  const t = ALL.find((x) => x.id === id);
  if (!t) throw new Error('home-split mock: no template ' + id);
  return t;
};
type Row = [id: string, name: string, nameHi: string, best: string, badge: string | undefined, sub: string, isNew?: boolean];
const card = ([id, name, nameHi, best, badge, sub, isNew]: Row): MockCard => ({ t: T(id), name, nameHi, best, badge, sub, isNew });

const SHARED = {
  wrapped: ['w0-wrapped', 'Year wrapped', 'साल का रैप', 'Your year, album style', '5 slides', '4 photos'] as Row,
  festive: ['w1-festive', 'Festive card', 'त्योहार कार्ड', 'Lohri, Sankranti, Republic Day', '1 or 3 slides', '1–3 photos', true] as Row,
  puzzle: ['puzzle', 'Profile puzzle', 'प्रोफ़ाइल पज़ल', 'A big picture on your profile', undefined, '3, 6 or 9 posts · 1 photo'] as Row,
};

export const SPLIT: Record<Side, MockCard[]> = {
  personal: (
    [
      ['w0-dump', 'Photo dump', 'फ़ोटो डंप', 'The week, the month, the trip', '3–10 slides', '4–20 photos'],
      ['w1-trip', 'Trip', 'ट्रिप', 'Long weekends and holidays', '3–10 slides', '3–12 photos', true],
      ['w1-birthday', 'Birthday', 'बर्थडे', 'Your birthday, or a friend’s', '3–10 slides', '2–12 photos', true],
      ['w1-besties', 'Besties', 'बेस्टीज़', 'Nights out with your people', '2–4 slides', '5–7 photos', true],
      ['w1-scrapbook', 'Scrapbook page', 'स्क्रैपबुक पेज', 'One day worth keeping', '1 or 3 slides', '3–7 photos', true],
      SHARED.festive,
      SHARED.wrapped,
      ['monthrecap', 'Month recap', 'महीने का रीकैप', 'Monthly recap', '3 slides', '6 photos'],
      ['dump', 'Photo dump story', 'फ़ोटो डंप स्टोरी', 'Photo dumps', undefined, 'Story · 3–4 photos'],
      ['flashcut', 'Flash-cut Reel', 'फ़्लैश-कट रील', 'High-energy Reels', undefined, 'Reel · 5 photos'],
      ['booth', 'Photo booth strip', 'फ़ोटो बूथ पट्टी', 'Selfies with your people', undefined, 'Story · 4 photos'],
      ['ticket', 'Trip ticket', 'ट्रिप टिकट', 'Trip announcements', undefined, 'Story · 2 photos'],
      ['bestie', 'You & me', 'तुम और मैं', 'Best friend or couple posts', undefined, 'Story · 2 photos'],
      ['cover', 'Solo cover', 'सोलो कवर', 'Main-character moments', undefined, 'Story · 1 photo'],
      ['birthday', 'Birthday wish', 'बर्थडे विश', 'Birthday wishes', undefined, 'Story · 1 photo'],
      ['split', 'Then / now', 'तब / अब', 'Then and now', undefined, 'Story · 2 photos'],
      SHARED.puzzle,
      ['dumpgrid', 'Photo dump grid', 'फ़ोटो डंप ग्रिड', 'Photo dumps', '2 slides', '7 photos'],
    ] as Row[]
  ).map(card),
  creator: (
    [
      ['w0-tips', 'Tips carousel', 'टिप्स कैरोसेल', 'Weekly tips that get saved', '3–10 slides', '1 photo'],
      ['w1-beforeafter', 'Before / after', 'पहले / बाद', 'Makeovers, services, edits', '1–3 slides', '2–6 photos', true],
      ['catalogue', 'Product carousel', 'प्रोडक्ट कैरोसेल', 'Selling with details', '3–10 slides', '3–10 photos'],
      ['drop', 'Product drop story', 'प्रोडक्ट ड्रॉप स्टोरी', 'Selling one product', undefined, 'Story · 2 photos'],
      ['countdown', 'Announcement', 'ऐलान', 'Big reveals', undefined, 'Story · 1 photo'],
      [...SHARED.festive.slice(0, 3), 'Greetings from your page', ...SHARED.festive.slice(4)] as Row,
      ['dayinlife', 'Day in my life', 'मेरा एक दिन', 'A day at the studio', undefined, 'Story · 5 photos'],
      SHARED.wrapped,
      SHARED.puzzle,
    ] as Row[]
  ).map(card),
};
