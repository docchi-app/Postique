/*
 * Festival days (R1 round 5, S5): ONLY to choose the greeting the Festival job opens on. No date is ever printed or shown.
 * Table for 25 Dec 2026 to 31 Dec 2027; after its last day the neutral greeting is used (later days come with an app update). No calendar maths.
 * Each lunar or solar day was checked on two web sources; where they differed by one day, the later one is used.
 * 1 Jan and 25 Dec are fixed days. T = timeanddate.com, P = publicholidays.in, D = drikpanchang.com, K = prokerala.com.
 */
import { istParts, nowMs } from '../templates/datecopy';
import { festivalOf } from './festivals';

/** [day in India, festival id], in date order. Same day: the first one wins (Sankranti before Pongal). */
export const FESTIVAL_DAYS: [string, string][] = [
  ['2026-12-25', 'christmas'],
  ['2027-01-01', 'newyear'],
  ['2027-01-15', 'sankranti'], // D, K (T says 14: the later day)
  ['2027-01-15', 'pongal'], // T, D
  ['2027-03-10', 'eid'], // Eid al-Fitr: T, P
  ['2027-03-23', 'holi'], // T, P say 22; central government holiday lists (freepanchang.org, fundraksha.com) say 23: the later day
  ['2027-05-17', 'eid'], // Eid al-Adha: T, P
  ['2027-08-17', 'rakhi'], // T, P
  ['2027-09-04', 'ganesh'], // T, P
  ['2027-09-12', 'onam'], // T, P
  ['2027-09-30', 'navratri'], // T, P
  ['2027-10-06', 'durgapuja'], // Saptami: T, P
  ['2027-10-27', 'dhanteras'], // D, K
  ['2027-10-29', 'diwali'], // T, P
  ['2027-10-31', 'bhaidooj'], // T, P
  ['2027-12-25', 'christmas'],
];

/** How far ahead a festival is opened on. */
const AHEAD = 21;
export const NEUTRAL_GREET: [string, string] = ['Festive greetings', 'त्योहार की शुभकामनाएँ'];

const dayNo = (iso: string) => Date.parse(iso) / 864e5;

/**
 * The id of the next festival within 21 days of today in India (today counts), or undefined. Diwali is preferred over Dhanteras and Bhai Dooj:
 * Dhanteras is never opened on while Diwali is still ahead (on the one day Dhanteras is in reach and Diwali is not, it stays neutral).
 */
export function nextFestival(): string | undefined {
  const { year, month, day } = istParts(nowMs());
  const today = Date.UTC(year, month - 1, day) / 864e5;
  const ahead = FESTIVAL_DAYS.map(([d, id]) => ({ id, in: dayNo(d) - today })).filter((f) => f.in >= 0);
  const next = ahead[0];
  if (!next || next.in > AHEAD) return undefined;
  if (next.id !== 'dhanteras') return next.id;
  return ahead.some((f) => f.id === 'diwali' && f.in <= AHEAD) ? 'diwali' : undefined;
}

/** The greeting a new Festival post and its Home card open with, in the post's language. */
export function openingGreet(hi: boolean): string {
  const id = nextFestival();
  return ((id && festivalOf(id)?.greet) || NEUTRAL_GREET)[hi ? 1 : 0];
}
