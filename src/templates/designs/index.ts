/** Carousels written as data for the design engine (src/engine/design). Home lists them in src/ui/homeSplit.ts. */
import { compileDesign } from '../../engine/design/compile';
import type { Design } from '../../engine/design/types';
import didiKiShaadi from './didi-ki-shaadi.json';
import twoDaysUdaipur from './two-days-udaipur.json';
import decemberKept from './december-kept.json';
import seaLine from './sea-line.json';
import herHands from './her-hands.json';
import sixYards from './six-yards.json';

// TypeScript reads JSON strings and pairs too loosely for the format; qa/design-engine/check.mjs checks these files.
export const DESIGNS = ([didiKiShaadi, twoDaysUdaipur, decemberKept, seaLine, herHands, sixYards] as unknown as Design[]).map(compileDesign);
