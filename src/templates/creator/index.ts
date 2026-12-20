/*
 * The Creator R1 templates (D-063..D-071). One entry per (job, format); builder B swaps a stub for the real template by editing ONE line here.
 * Registered last in src/templates/index.ts; listed in no Home list, so with `creatorR1()` off they are invisible.
 */
import type { Template } from '../../engine/types';
import { CREATOR_STUBS } from './stubs';
import { compileDoc } from '../../engine/doc/compile';
import type { TemplateDoc } from '../../engine/doc/types';
import { OFFER_TEMPLATES } from './offer';
import { PRICES_TEMPLATES } from './prices';

/** The real templates (B1: New in, Restock; B2: Offer, Prices); a stub with the same id is dropped. */
/** Jobs that are docs (S2): every src/templates/creator/docs/*.json compiles to a Template with the same id as before (contract-ids.json). */
const DOC_TEMPLATES: Template[] = Object.values(import.meta.glob('./docs/*.json', { eager: true, import: 'default' }) as Record<string, TemplateDoc>).map(compileDoc);
const REAL: Template[] = [...DOC_TEMPLATES, ...OFFER_TEMPLATES, ...PRICES_TEMPLATES];
const real = new Set(REAL.map((t) => t.id));

export const CREATOR_TEMPLATES: Template[] = [...CREATOR_STUBS.filter((t) => !real.has(t.id)), ...REAL];
