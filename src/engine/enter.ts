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
    // the list's date line: one row between the rule and the price rows
    'cr-prices.label',
    // the kicker printed in the corner and on the print's foot: one row
    'cr-newin.label',
  ].flatMap((s) => s.split(' ')),
);

/** Fields whose own drawing cannot show a second line yet (it would be cut, run together or lie over other words). They move out in slice 1b. */
export const ENTER_LATER = new Set(
  [
    'w1-beforeafter.cta w1-beforeafter.kicker w1-beforeafter.la w1-beforeafter.lb',
    'w1-trip.from w1-trip.to w1-trip.who',
    'w2-beatdump.sub w2-beatdump.title',
    'w3-ekdor.c3',
    'w3-wrapped12-reel.c5',
    'w3-wrapped12.c1 w3-wrapped12.c2 w3-wrapped12.c8 w3-wrapped12.c9',
    'bento.tag magrid.kicker',
    'w0-wrapped.t1 w0-wrapped.t2 w0-wrapped.t3',
  ].flatMap((s) => s.split(' ')),
);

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
