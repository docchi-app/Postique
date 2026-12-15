/*
 * Words that depend on today's date ("HELLO 2027", a birthday's date, the month of a recap), in one place.
 *
 * The date is the one in India (IST), like the festive card's occasions. `nowMs()` is the clock: the QA harness pins it (`pinNow`),
 * so a screenshot of 15 Dec 2026 stays that, and so do the tests that run in January.
 *
 * `dateCopy()` is a snapshot, worked out once and kept until `freshDateCopy()` is called (the app does that when a draft is opened).
 * A template whose words come from it (as getters) therefore never changes under an open draft: the Text tab's "English / Hinglish"
 * compare the words with the template's own, and a default that flipped at midnight would read as "My words".
 */

let pinned: number | undefined;
let snap: DateCopy | undefined;

/** Milliseconds now, or the pinned moment (QA). */
export const nowMs = () => pinned ?? Date.now();

/** Pin the clock (a moment in ms, a Date) or let it run again (undefined). Drops the snapshot. */
export function pinNow(at?: number | Date) {
  pinned = at === undefined ? undefined : +at;
  snap = undefined;
}

export type DateCopy = {
  /** Today in India. */
  year: number;
  /** 1–12. */
  month: number;
  day: number;
  /** 'DECEMBER', 'DEC' */
  monthName: string;
  monthShort: string;
  /** The month after, 'JANUARY' (the recap's "see you in …"). */
  nextMonth: string;
  /** '15.12.2026' */
  dmy: string;
  /** The year "HELLO …" names: this year from 15 Dec to 15 Jan (it is the new year's greeting), else null. */
  hello: number | null;
};

const MONTHS = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];

/** Year, month and day in India for a moment, whatever the phone's own time zone. */
function istParts(ms: number) {
  try {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date(ms));
    const n = (t: string) => Number(parts.find((p) => p.type === t)?.value);
    const [year, month, day] = [n('year'), n('month'), n('day')];
    if (year && month && day) return { year, month, day };
  } catch {
    // No Intl time zones: the phone's own date.
  }
  const d = new Date(ms);
  return { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() };
}

const pad = (n: number) => String(n).padStart(2, '0');

function resolve(ms: number): DateCopy {
  const { year, month, day } = istParts(ms);
  const md = month * 100 + day;
  const name = MONTHS[month - 1];
  return {
    year,
    month,
    day,
    monthName: name,
    monthShort: name.slice(0, 3),
    nextMonth: MONTHS[month % 12],
    dmy: `${pad(day)}.${pad(month)}.${year}`,
    hello: md >= 1215 ? year + 1 : md <= 115 ? year : null,
  };
}

/** The snapshot of today's date (see the top of the file). */
export function dateCopy(): DateCopy {
  return (snap ??= resolve(nowMs()));
}

/** A new snapshot of today. Called when a draft is opened. */
export function freshDateCopy(): DateCopy {
  snap = undefined;
  return dateCopy();
}

/** `build(dateCopy())`, built again only when the snapshot is: for a template's `fields` and `copy` getters, which are read often. */
export function byDate<T>(build: (c: DateCopy) => T): () => T {
  let at: DateCopy | undefined;
  let out: T;
  return () => {
    const c = dateCopy();
    if (c !== at) (at = c), (out = build(c));
    return out;
  };
}
