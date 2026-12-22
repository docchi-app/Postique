/**
 * The ready caption (AC-D3): in the post's language, from facts the person gave us and nothing else (X2).
 *  - day 1: the shop's name
 *  - the number once it is given ("Order on WhatsApp 98765 43210")
 *  - an item the person picked from their own price list (name, and its price when the list has one)
 *  - the hashtag is the shop's name, never a guessed niche
 * No invented price, date, offer or order line. Pure: no kit store, no DOM (unit-tested in qa/creator-share.mjs).
 */
import type { JobId } from '../contract';

export type CaptionFacts = {
  name: string;
  lang: 'en' | 'hi';
  job: JobId;
  /** The WhatsApp number as typed or stored; shown once the person has given it. */
  number?: string;
  /** What the person picked from their price list after Share → Postique. */
  item?: { name: string; price?: string };
  /** The name the hashtag is made from when it is not `name` (a creator's @handle: their posts say "New this week." with no shop wording). */
  tagFrom?: string;
};

/** The 10 national digits of an Indian number typed with or without +91 / 0, else the digits as they are. */
const nationalDigits = (raw: string) => {
  const d = raw.replace(/\D/g, '');
  return d.length === 12 && d.startsWith('91') ? d.slice(2) : d.length === 11 && d.startsWith('0') ? d.slice(1) : d;
};

/** 10 digits → "98765 43210"; anything else is shown as given. */
export function prettyNumber(raw: string): string {
  const n = nationalDigits(raw);
  return n.length === 10 ? `${n.slice(0, 5)} ${n.slice(5)}` : raw.trim();
}

/** The 10 national digits, or null when the input is not an Indian mobile number we can use. */
export function parseNumber(raw: string): string | null {
  const n = nationalDigits(raw);
  return /^[6-9]\d{9}$/.test(n) ? n : null;
}

/** "Gulmohar Bakes" → "#gulmoharbakes". Devanagari letters and matras stay (\p{L}/\p{M}); everything else goes. Empty when nothing is left. */
export function hashtagOf(name: string): string {
  const tag = name.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '');
  return tag ? `#${tag}` : '';
}

const T = {
  en: {
    newin: (n: string) => (n ? `New this week at ${n}.` : 'New this week.'),
    newinItem: (i: string) => `New in: ${i}.`,
    offer: (n: string) => (n ? `Offer at ${n}.` : 'Offer.'),
    restock: (n: string) => (n ? `Back in stock at ${n}.` : 'Back in stock.'),
    restockItem: (i: string, n: string) => `Back in stock: ${i}.${n ? ` ${n}.` : ''}`,
    prices: (n: string) => (n ? `Price list · ${n}.` : 'Price list.'),
    love: (n: string) => (n ? `Kind words from our customers at ${n}.` : 'Kind words from our customers.'),
    ba: (n: string) => (n ? `Before and after at ${n}.` : 'Before and after.'),
    reel: (n: string) => (n ? `Take a look at ${n}.` : 'Take a look.'),
    fest: (n: string) => (n ? `Festival wishes from ${n}.` : 'Festival wishes.'),
    order: (num: string) => `Order on WhatsApp ${num}.`,
  },
  hi: {
    newin: (n: string) => (n ? `इस हफ़्ते ${n} में नया।` : 'इस हफ़्ते नया।'),
    newinItem: (i: string) => `नया: ${i}।`,
    offer: (n: string) => (n ? `${n} पर ऑफ़र।` : 'ऑफ़र।'),
    restock: (n: string) => (n ? `${n} में फिर से स्टॉक में।` : 'फिर से स्टॉक में।'),
    restockItem: (i: string, n: string) => `फिर से स्टॉक में: ${i}।${n ? ` ${n}।` : ''}`,
    prices: (n: string) => (n ? `दाम की सूची · ${n}।` : 'दाम की सूची।'),
    love: (n: string) => (n ? `${n} के ग्राहकों के प्यारे शब्द।` : 'ग्राहकों के प्यारे शब्द।'),
    ba: (n: string) => (n ? `${n} में पहले और बाद में।` : 'पहले और बाद में।'),
    reel: (n: string) => (n ? `${n} को देखिए।` : 'देखिए।'),
    fest: (n: string) => (n ? `${n} की ओर से त्योहार की शुभकामनाएँ।` : 'त्योहार की शुभकामनाएँ।'),
    order: (num: string) => `WhatsApp पर ऑर्डर करें ${num}।`,
  },
};

const clean = (s: string) => s.replace(/\s+/g, ' ').trim();

/** The caption in two parts, so the sheet can show the hashtag quieter than the words. */
export function captionParts(f: CaptionFacts): { body: string; tag: string } {
  const t = T[f.lang];
  const name = clean(f.name);
  const item = f.item && clean(f.item.name) + (f.item.price ? `, ${clean(f.item.price)}` : '');
  const lead = {
    'cr-newin': item ? t.newinItem(item) : t.newin(name),
    'cr-offer': t.offer(name),
    'cr-restock': item ? t.restockItem(item, name) : t.restock(name),
    'cr-prices': t.prices(name),
    'cr-love': t.love(name),
    'cr-ba': t.ba(name),
    'cr-reel': t.reel(name),
    'cr-fest': t.fest(name),
  }[f.job];
  return { body: [lead, f.number ? t.order(prettyNumber(f.number)) : ''].filter(Boolean).join(' '), tag: hashtagOf(f.tagFrom ?? name) };
}

export function buildCaption(f: CaptionFacts): string {
  const { body, tag } = captionParts(f);
  return [body, tag].filter(Boolean).join(' ');
}
