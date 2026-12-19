/*
 * The Creator R1 templates (D-063..D-071). One entry per (job, format); builder B swaps a stub for the real template by editing ONE line here.
 * Registered last in src/templates/index.ts; listed in no Home list, so with `creatorR1()` off they are invisible.
 */
import type { Template } from '../../engine/types';
import { CREATOR_STUBS } from './stubs';
import { newinFeed, newinStatus } from './newin';
import { restockFeed, restockStatus } from './restock';

/** Real templates by id (replace a stub of the same id). */
const REAL: Template[] = [newinFeed, newinStatus, restockStatus, restockFeed];
const real = new Map(REAL.map((t) => [t.id, t]));

export const CREATOR_TEMPLATES: Template[] = CREATOR_STUBS.map((t) => real.get(t.id) ?? t);
