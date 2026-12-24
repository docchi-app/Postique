/*
 * Creator R1 strings, builder B2's slice (Offer + Price list), EN | HI. Builders never edit i18n.ts.
 * Two kinds: `T` = copy that is DRAWN on a post (chosen by the kit's language: Devanagari name → Hindi, else English / Hinglish),
 * and `W` = the labels of the Words fields (chosen by the app language, like every field).
 * X2: nothing here claims a fact the person has not given: the empty states are add pills ("Add your offer", "Taking orders?", "Add your prices").
 */
import type { KitKind } from './contract';

export type PostCopy = {
  off: string;
  kicker: string;
  addOffer: string;
  addOrders: string;
  addPrices: string;
  waWord: string;
  /** The Offer call to action by what the shop sells ("Order on WhatsApp", "Shop on WhatsApp", "Book on WhatsApp"). */
  cta: Record<KitKind, string>;
  /** Price list masthead label when the list has no title of its own. */
  list: string;
};

export const T: { en: PostCopy; hi: PostCopy } = {
  en: {
    off: 'OFF',
    kicker: 'Special offer',
    addOffer: 'Add your offer',
    addOrders: 'Taking orders?',
    addPrices: 'Add your prices',
    waWord: 'WhatsApp',
    cta: { food: 'Order on WhatsApp', clothes: 'Shop on WhatsApp', beauty: 'Book on WhatsApp', jewellery: 'Shop on WhatsApp', creator: 'Order on WhatsApp', other: 'Order on WhatsApp' },
    list: 'Price list',
  },
  hi: {
    off: 'छूट',
    kicker: 'ख़ास ऑफ़र',
    addOffer: 'अपना ऑफ़र जोड़ें',
    addOrders: 'ऑर्डर लेते हैं?',
    addPrices: 'अपने दाम जोड़ें',
    waWord: 'व्हाट्सऐप',
    cta: { food: 'व्हाट्सऐप पर ऑर्डर करें', clothes: 'व्हाट्सऐप पर ख़रीदें', beauty: 'व्हाट्सऐप पर बुक करें', jewellery: 'व्हाट्सऐप पर ख़रीदें', creator: 'व्हाट्सऐप पर ऑर्डर करें', other: 'व्हाट्सऐप पर ऑर्डर करें' },
    list: 'रेट कार्ड',
  },
};

/** The date in the "Until" example: a Sunday still to come (two days away or more). */
const exampleSunday = (locale: string, now = new Date()): string => {
  const ahead = 7 - now.getDay();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + (ahead < 2 ? ahead + 7 : ahead)).toLocaleDateString(locale, { day: 'numeric', month: locale === 'hi-IN' ? 'long' : 'short' });
};

/** Words-field labels and the greyed hints (shown only while the field is empty; never drawn). */
export const W = {
  en: {
    big: 'Offer %',
    bigHint: 'e.g. 15',
    title: 'What it covers',
    titleHint: 'on every order above ₹1,500',
    ends: 'Until',
    get endsHint() {
      return `e.g. Till Sunday, ${exampleSunday('en-GB')}`;
    },
    kicker: 'Label',
    kickerHint: 'Special offer',
    label: 'Heading',
    labelHint: 'Price list · December',
    page: 'Frame no.',
    pageHint: '1',
  },
  hi: {
    big: 'ऑफ़र %',
    bigHint: 'जैसे 15',
    title: 'किस पर',
    titleHint: 'हर ₹1,500 से ऊपर के ऑर्डर पर',
    ends: 'कब तक',
    get endsHint() {
      return `जैसे रविवार, ${exampleSunday('hi-IN')} तक`;
    },
    kicker: 'लेबल',
    kickerHint: 'ख़ास ऑफ़र',
    label: 'शीर्षक',
    labelHint: 'रेट लिस्ट · दिसंबर',
    page: 'फ़्रेम नं.',
    pageHint: '1',
  },
} as const;
