/** Carousels written as data for the design engine (src/engine/design). To add one: docs/team/features/design-engine-tool.md, "Going live". */
import { compileLive } from '../../engine/design/register';

/** The designs the app has, as they are in their JSON files. */
export const LIVE: unknown[] = [];

export const DESIGNS = compileLive(LIVE);
