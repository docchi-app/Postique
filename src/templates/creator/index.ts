/*
 * The Creator R1 templates (D-063..D-071). One entry per (job, format); builder B swaps a stub for the real template by editing ONE line here.
 * Registered last in src/templates/index.ts; listed in no Home list, so with `creatorR1()` off they are invisible.
 */
import type { Template } from '../../engine/types';
import { CREATOR_STUBS } from './stubs';
import { newinFeed, newinStatus } from './newin';
import { restockFeed, restockStatus } from './restock';
import { compileDoc } from '../../engine/doc/compile';
import type { TemplateDoc } from '../../engine/doc/types';

/** The real templates (B1: New in, Restock; B2: Offer, Prices); a stub with the same id is dropped. */
/** Every doc in ./docs is a template (S2: one JSON per variant; ids and field keys are pinned by contract-ids.json). */
const DOCS: Template[] = Object.values(import.meta.glob('./docs/*.json', { eager: true, import: 'default' }) as Record<string, TemplateDoc>).map(compileDoc);
const REAL: Template[] = [newinFeed, newinStatus, restockStatus, restockFeed, ...DOCS];
const real = new Set(REAL.map((t) => t.id));

export const CREATOR_TEMPLATES: Template[] = [...CREATOR_STUBS.filter((t) => !real.has(t.id)), ...REAL];
