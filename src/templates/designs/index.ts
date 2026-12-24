/** Carousels written as data for the design engine (src/engine/design). To add one: docs/team/features/design-engine-tool.md, "Going live". */
import { compileLive } from '../../engine/design/register';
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
import oneLongSentence from './one-long-sentence.json';
import holdMyHand from './hold-my-hand.json';
import since1987 from './since-1987.json';

/** The designs the app has, as they are in their JSON files. Home lists them in src/ui/homeSplit.ts. */
export const LIVE: unknown[] = [
  didiKiShaadi, twoDaysUdaipur, decemberKept, seaLine, herHands, sixYards,
  justOnePhoto, dabba, newKeys, twoCities, windowSeat, oneLongSentence, holdMyHand, since1987,
];

export const DESIGNS = compileLive(LIVE);
