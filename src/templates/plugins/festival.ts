/*
 * Plugins `festMotif` and `festOrder` (factory F4, Festival). Both read the greeting (shared `greet`) and find its festival in src/creator/festivals.ts
 * (names + greetings only, no dates). A greeting that is not in the table (the person typed their own) gets the plain arch and a plain order line.
 *   festMotif: the festival's motif line in the box (motifLine does the drawing; it draws itself in a motion video).
 *   festOrder: "{festival} orders open till {date}" in the box, ONLY when the person typed or picked a date (shared `date`). Nothing is ever computed.
 */
import { FESTIVALS, orderLine, type Festival } from '../../creator/festivals';
import { drawWord, wordOf, type Rt } from '../../engine/doc/draw';
import type { PBox } from '../../engine/doc/types';
import { ink2 } from '../creator/kitdraw';
import { getPlugin, registerPlugin } from './index';

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
/** The festival whose greeting (either language) is the typed greeting. */
export const festivalOfGreeting = (greet: string): Festival | undefined => FESTIVALS.find((f) => same(f.greet[0], greet) || same(f.greet[1], greet));

registerPlugin('festMotif', (rt: Rt, box: PBox) => {
  getPlugin('motifLine')?.(rt, box, { motif: festivalOfGreeting(wordOf(rt, 'greet'))?.motif ?? 'jharokha', run: true });
});

registerPlugin('festOrder', (rt: Rt, box: PBox) => {
  const date = wordOf(rt, 'date');
  if (!date) return;
  const f = festivalOfGreeting(wordOf(rt, 'greet'));
  const line = f ? orderLine(f, date, rt.hi) : rt.hi ? `ऑर्डर ${date} तक खुले हैं` : `Orders open till ${date}`;
  // the sales line: Body 38 down to 30, then it wraps to 2 lines (never silently dropped)
  drawWord(rt, line, { role: 'body', box, max: 38, min: 30, lines: 2, col: ink2(rt.th), tag: 'order line' });
});
