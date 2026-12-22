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
  ].flatMap((s) => s.split(' ')),
);

/** Fields whose own drawing cannot show a second line yet (it would be cut, run together or lie over other words). They move out in slice 1b. */
export const ENTER_LATER = new Set(
  [
    'bestie.a bestie.b bestie.title',
    'birthday.note',
    'catalogue.product catalogue.s1 catalogue.s2 catalogue.s3',
    'cover.title',
    'cr-ba.after cr-ba.before',
    'cr-fest.b.name',
    'cr-love.b.who cr-love.head',
    'cr-newin.label cr-newin.o1 cr-newin.o2 cr-newin.o3',
    'cr-offer.kicker cr-offer.title',
    'cr-prices.b.name cr-prices.b.note cr-prices.label',
    'cr-reel.b.name cr-reel.w1 cr-reel.w2 cr-reel.w3',
    'dayinlife.l1 dayinlife.l2 dayinlife.l3 dayinlife.l4 dayinlife.l5',
    'drop.cta drop.headline',
    'dump.note1 dump.note2',
    'dumpgrid.label',
    'filmroll.roll',
    'flashcut.title',
    'frames.caption frames.title',
    'glitch.title',
    'journal.c1 journal.c2 journal.c3',
    'monthrecap.line',
    'moodboard.w1 moodboard.w2',
    'nowplaying.artist',
    'panorama.caption',
    'polaroidwall.c1 polaroidwall.c2 polaroidwall.c3',
    'puzzle.title',
    'recap.l1 recap.l2 recap.l3 recap.sub',
    'scrapbook.n1 scrapbook.n2 scrapbook.n3',
    'shoreline.caption',
    'split.middle',
    'ticket.name',
    'w1-beforeafter.cta w1-beforeafter.kicker w1-beforeafter.la w1-beforeafter.lb',
    'bento.tag magrid.kicker',
    'w0-wrapped.t1 w0-wrapped.t2 w0-wrapped.t3',
    'w1-trip.from w1-trip.to w1-trip.who',
    'w2-beatdump.sub w2-beatdump.title',
    'w3-ekdor.c3',
    'w3-wrapped12-reel.c5',
    'w3-wrapped12.c1 w3-wrapped12.c2 w3-wrapped12.c8 w3-wrapped12.c9',
  ].flatMap((s) => s.split(' ')),
);

export function isOneLine(templateId: string, f: Pick<Field, 'key' | 'oneLine'>) {
  return !!f.oneLine || ONE_LINE_KEY.test(f.key.slice(f.key.lastIndexOf('.') + 1)) || ONE_LINE.has(`${templateId}.${f.key}`);
}

/** `b3.note` of a variable-slide carousel is listed as `b.note`: every body slide draws it the same way. */
export function takesEnter(templateId: string, f: Pick<Field, 'key' | 'oneLine'>) {
  // a Creator post keeps its words from format to format, so its list is by job: the format suffix is dropped
  const id = templateId.startsWith('cr-') ? templateId.replace(/-(feed45|status916|reel916)$/, '') : templateId;
  return !isOneLine(templateId, f) && !ENTER_LATER.has(`${id}.${f.key.replace(/^b\d+\./, 'b.')}`);
}
