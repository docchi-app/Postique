import type { Field } from './types';

/*
 * Which fields take Enter (a new line in the editor and on the picture). The rest keep a one-line input.
 */

/** Fields that are one line by nature (dates, times, ages, prices, stat numbers, handles, ticket codes, stamps): by field key. */
const ONE_LINE_KEY = /^(date|year|month|age|handle|price|seat|badge|sticker|when|days|since|count|page|ends|big)$/;
/** …and the ones whose key alone does not say so, as template.field. */
const ONE_LINE = new Set(
  [
    'w3-ekdor.t1 w3-ekdor.t2 w3-ekdor.t3 w3-ekdor.t4 w3-ekdor.t5',
    'w3-threelights.t1 w3-threelights.t2 w3-threelights.t3',
    'dayinlife.t1 dayinlife.t2 dayinlife.t3 dayinlife.t4 dayinlife.t5',
    'w0-wrapped.stat w0-wrapped.m1 w0-wrapped.m2 w0-wrapped.m3',
    'recap.s1 recap.s2 recap.s3',
    'ticket.from ticket.to',
    'split.top split.bottom',
    'frame.meta cover.issue',
    // printed on the film's edge strip, one row high
    'filmroll.roll',
    // a stamp is one line (basic-editing spec)
    'cr-restock.word',
    // a sender's first name, on one row under their message
    'cr-love.b.who',
    // one-word tags in a pill on each photo
    'cr-ba.before cr-ba.after',
    // the two ends of the route and the passenger count: one cell each on the ticket
    'w1-trip.from w1-trip.to w1-trip.who',
    // one-word chips on the two photos, and the header line beside the slide counter
    'w1-beforeafter.la w1-beforeafter.lb w1-beforeafter.kicker',
    // the list's date line: one row between the rule and the price rows
    'cr-prices.label',
    // a price list row is one row high (rows are paged by a fixed pitch)
    'cr-prices.b.name cr-prices.b.note',
    // the item's name in one pill with its price beside it
    'cr-restock.name cr-restock.b.name',
    // the kicker printed in the corner and on the print's foot: one row
    'cr-newin.label',
    // one row between the shop's name and the big number: a second line has no room
    'cr-offer.kicker',
    // a second line here hit a rule or other words (seen by eye with qa/enter-lab.ts's shape check)
    'shoreline.place catalogue.brand magrid.kicker w3-threelights.tagline w3-wrapped12.ask',
    // the reel's closing question runs on into "tell me below" on the same row
    'w3-wrapped12-reel.ask',
  ].flatMap((s) => s.split(' ')),
);

/** Fields whose own drawing cannot show a second line yet (it would be cut, run together or lie over other words). They move out in slice 1b. */
export const ENTER_LATER = new Set<string>();

/** A Creator post keeps its words from format to format, so its lists are by job: the format suffix is dropped. */
const jobId = (templateId: string) => (templateId.startsWith('cr-') ? templateId.replace(/-(feed45|status916|reel916)$/, '') : templateId);

export function isOneLine(templateId: string, f: Pick<Field, 'key' | 'oneLine'>) {
  return !!f.oneLine || ONE_LINE_KEY.test(f.key.slice(f.key.lastIndexOf('.') + 1)) || ONE_LINE.has(`${jobId(templateId)}.${listKey(f.key)}`);
}

/** `b3.note` of a variable-slide carousel is listed as `b.note`: every body slide draws it the same way. */
const listKey = (key: string) => key.replace(/^b\d+\./, 'b.');

export function takesEnter(templateId: string, f: Pick<Field, 'key' | 'oneLine'>) {
  const id = jobId(templateId);
  return !isOneLine(templateId, f) && !ENTER_LATER.has(`${id}.${listKey(f.key)}`);
}
