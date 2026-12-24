/** Carousels written as data for the design engine (src/engine/design). To add one: docs/team/features/design-engine-tool.md, "Going live". */
import { compileLive } from '../../engine/design/register';
import didiKiShaadi from './didi-ki-shaadi.json';
import twoDaysUdaipur from './two-days-udaipur.json';
import decemberKept from './december-kept.json';
import seaLine from './sea-line.json';
import herHands from './her-hands.json';
import sixYards from './six-yards.json';

/** The designs the app has, as they are in their JSON files. Home lists them in src/ui/homeSplit.ts. */
export const LIVE: unknown[] = [didiKiShaadi, twoDaysUdaipur, decemberKept, seaLine, herHands, sixYards];

export const DESIGNS = compileLive(LIVE);
