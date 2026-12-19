/** Test copy for the checker and the diff sheets (Job.sample), builder B2: a FILLED Offer, so the layout is tested with a number, a line and a date. Never a new draft's words (X2: a new Offer starts empty). */
import type { Kit } from './contract';

export const offerSample = (k: Kit): Record<string, string> =>
  k.lang === 'hi' ? { big: '20', title: 'पूरे दुल्हन पैकेज पर', ends: 'रविवार, 21 दिसंबर तक' } : { big: '20', title: 'on every order above ₹1,500', ends: 'Till Sunday, 21 Dec' };
