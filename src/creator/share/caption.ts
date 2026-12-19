/**
 * The ready caption (AC-D3): in the post's language, from facts the person gave us and nothing else (X2).
 *  - day 1: the shop's name
 *  - the number once it is given ("Order on WhatsApp 98765 43210")
 *  - an item the person picked from their own price list (name, and its price if the list has one)
 *  - the hashtag is the shop's name, never a guessed niche
 * No invented price, date, offer or order line. Pure: no kit store, no DOM (unit-tested in qa/creator-share.mjs).
 */
export type CaptionLang = 'en' | 'hi';
export type CaptionJob = 'cr-newin' | 'cr-offer' | 'cr-restock' | 'cr-prices' | string;

export type CaptionFacts = {
  name: string;
  lang: CaptionLang;
  job: CaptionJob;
  /** The WhatsApp number as typed or stored (digits and separators); shown once the person has given it. */
  number?: string;
  /** What the person picked from their price list after Share → Postique, or typed. */
  item?: { name: string; price?: string; per?: string };
  /** Words the person typed on an Offer post (the offer itself), shown as they wrote them. */
  offer?: string;
  /** A greeting job (festival): the greeting line the post carries. */
  greeting?: string;
};

/** 10 digits → "98765 43210"; with a country code → "+91 98765 43210"; anything else is shown as given. */
export function prettyNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  const nat = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits.length === 11 && digits.startsWith('0') ? digits.slice(1) : digits;
  if (nat.length === 10) return `${nat.slice(0, 5)} ${nat.slice(5)}`;
  return raw.trim();
}

/** The 10 national digits, or null when the input is not an Indian mobile number we can use. */
export function parseNumber(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  const nat = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits.length === 11 && digits.startsWith('0') ? digits.slice(1) : digits;
  return /^[6-9]\d{9}$/.test(nat) ? nat : null;
}

/** "Gulmohar Bakes" → "#gulmoharbakes". Devanagari letters and matras stay (they are \p{L}/\p{M}); everything else goes. Empty when nothing is left. */
export function hashtagOf(name: string): string {
  const tag = name
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, '');
  return tag ? `#${tag}` : '';
}

const T = {
  en: {
    newin: (n: string) => (n ? `New this week at ${n}.` : 'New this week.'),
    newinItem: (i: string) => `New in: ${i}.`,
    offer: (n: string) => `Offer at ${n}.`,
    restock: (n: string) => `Back in stock at ${n}.`,
    restockItem: (i: string, n: string) => `Back in stock: ${i}. ${n}.`,
    prices: (n: string) => `Price list · ${n}.`,
    plain: (n: string) => `${n}.`,
    order: (num: string) => `Order on WhatsApp ${num}.`,
    per: (p: string, per: string) => `${p}${per ? ' for ' + per : ''}`,
  },
  hi: {
    newin: (n: string) => (n ? `इस हफ़्ते ${n} में नया।` : 'इस हफ़्ते नया।'),
    newinItem: (i: string) => `नया: ${i}।`,
    offer: (n: string) => `${n} पर ऑफ़र।`,
    restock: (n: string) => `${n} में फिर से स्टॉक में।`,
    restockItem: (i: string, n: string) => `फिर से स्टॉक में: ${i}। ${n}।`,
    prices: (n: string) => `दाम की सूची · ${n}।`,
    plain: (n: string) => `${n}।`,
    order: (num: string) => `WhatsApp पर ऑर्डर करें ${num}।`,
    per: (p: string, per: string) => `${p}${per ? ' · ' + per : ''}`,
  },
} as const;

const clean = (s: string) => s.replace(/\s+/g, ' ').trim();

export function buildCaption(f: CaptionFacts): string {
  const t = T[f.lang];
  const name = clean(f.name);
  const itemText = f.item
    ? clean(f.item.name) + (f.item.price ? `, ${t.per(clean(f.item.price), f.item.per ? clean(f.item.per) : '')}` : '')
    : '';
  let lead: string;
  if (f.greeting) lead = clean(f.greeting) + (name ? ` ${f.lang === 'hi' ? '— ' : ''}${name}` : '');
  else if (f.job === 'cr-newin') lead = itemText ? t.newinItem(itemText) : t.newin(name);
  else if (f.job === 'cr-offer') lead = f.offer ? `${clean(f.offer)}${/[.!?।]$/.test(clean(f.offer)) ? '' : '.'}` : name ? t.offer(name) : '';
  else if (f.job === 'cr-restock') lead = itemText ? (name ? t.restockItem(itemText, name) : `${itemText}.`) : name ? t.restock(name) : '';
  else if (f.job === 'cr-prices') lead = name ? t.prices(name) : '';
  else lead = name ? t.plain(name) : '';
  const parts = [lead];
  if (f.number) parts.push(t.order(prettyNumber(f.number)));
  const tag = hashtagOf(name);
  if (tag) parts.push(tag);
  return parts.filter(Boolean).join(' ');
}
