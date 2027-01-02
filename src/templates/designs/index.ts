/** Carousels written as data for the design engine (src/engine/design). To add one: docs/team/features/design-engine-tool.md, "Going live". */
import { compileLive } from '../../engine/design/register';
import { RETIRED } from '../retired';
import didiKiShaadi from './didi-ki-shaadi.json';
import twoDaysUdaipur from './two-days-udaipur.json';
import decemberKept from './december-kept.json';
import seaLine from './sea-line.json';
import herHands from './her-hands.json';
import sixYards from './six-yards.json';
import justOnePhoto from './just-one-photo.json';
import dabba from './dabba.json';
import newKeys from './new-keys.json';
import twoCities from './two-cities.json';
import windowSeat from './window-seat.json';
import windowSeatB from './window-seat-b.json';
import oneLongSentence from './one-long-sentence.json';
import holdMyHand from './hold-my-hand.json';
import holdMyHandB from './hold-my-hand-b.json';
import since1987 from './since-1987.json';
import roundAgain from './round-again.json';
import roundAgainB from './round-again-b.json';
import rightHere from './right-here.json';
import lookAgain from './look-again.json';
import thisAndThis from './this-and-this.json';
import openBook from './open-book.json';
import bothKept from './both-kept.json';
import newKeysB from './new-keys-b.json';
import twoCitiesB from './two-cities-b.json';
import oneLongSentenceB from './one-long-sentence-b.json';
import oneLongSentenceC from './one-long-sentence-c.json';
import herHandsB from './her-hands-b.json';
import since1987B from './since-1987-b.json';
import twoCitiesC from './two-cities-c.json';
import decemberKeptB from './december-kept-b.json';
import outAllDay from './out-all-day.json';
import outAllDayB from './out-all-day-b.json';
import tillTheLights from './till-the-lights.json';
import whatWeAte from './what-we-ate.json';
import theNightBefore from './the-night-before.json';
import roll3 from './roll-3.json';
import everyoneStayed from './everyone-stayed.json';
import inTheCar from './in-the-car.json';
import stillUp from './still-up.json';
import nothingPlanned from './nothing-planned.json';
import closer from './closer.json';
import soldByNoon from './sold-by-noon.json';
import twoCitiesD from './two-cities-d.json';
import windowSeatC from './window-seat-c.json';
import seaLineB from './sea-line-b.json';
import twoDaysUdaipurB from './two-days-udaipur-b.json';
import allOfIt from './all-of-it.json';
import oneThenMany from './one-then-many.json';
import justOnePhotoB from './just-one-photo-b.json';

/** The designs the app has, as they are in their JSON files. Home lists the carousels in src/ui/homeSplit.ts. */
export const LIVE: unknown[] = [
  didiKiShaadi, twoDaysUdaipur, decemberKept, seaLine, herHands, sixYards,
  justOnePhoto, dabba, newKeys, twoCities, windowSeat, oneLongSentence, holdMyHand, since1987,
  // The five with a fault put right (the last two: made for few photos). The ones without "-b" stay for their drafts and are offered nowhere (src/templates/retired.ts).
  newKeysB, twoCitiesB, oneLongSentenceB, windowSeatB, holdMyHandB,
  // Lighter copies (D-128): bigger photos, fewer words. The ones they took the place of stay for their drafts.
  oneLongSentenceC, herHandsB, since1987B, twoCitiesC, decemberKeptB,
  // Single posts: the first four hold 1 photo, the others 2. Not on Home: they open from the person's own photos.
  rightHere, lookAgain, roundAgain, roundAgainB, thisAndThis, openBook, bothKept,
  // Out all day (December 2026): the first design with a photo behind the whole post.
  outAllDay,
  // Its copy with a wider photo on slide 4. Hidden until approved (retired.ts).
  outAllDayB,
  // Batch 2 (December 2026, D-127): photos first, few words or none.
  tillTheLights, whatWeAte, theNightBefore, roll3, everyoneStayed,
  inTheCar, stillUp, nothingPlanned, closer, soldByNoon,
  // Made for 4 photos, each once: they take the place of five carousels that were weak at 4 (retired.ts).
  twoCitiesD, windowSeatC, seaLineB, twoDaysUdaipurB, justOnePhotoB,
];

export const DESIGNS = compileLive(LIVE);
/** The ones a person can be offered: a retired design is only opened by its own drafts. */
export const OFFERED = DESIGNS.filter((t) => !RETIRED.has(t.id));

/**
 * Designs waiting for the owner's yes: in no list of the app, so not on Home, not in Trending and not in "new template" notices.
 * To switch one on, move it into LIVE and follow "Switch on" in docs/team/features/photo-singles-handoff.md.
 */
// For 17 to 20 photos: "All of it" and "One then many".
export const WAITING: unknown[] = [allOfIt, oneThenMany];
