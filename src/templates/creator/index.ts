/*
 * The Creator R1 templates (D-063..D-071). One entry per (job, format); builder B swaps a stub for the real template by editing ONE line here.
 * Registered last in src/templates/index.ts; listed in no Home list, so with `creatorR1()` off they are invisible.
 */
import type { Template } from '../../engine/types';
import { CREATOR_STUBS } from './stubs';
import { OFFER_TEMPLATES } from './offer';
import { PRICES_TEMPLATES } from './prices';

/** The real templates; a stub with the same id is dropped. */
const REAL: Template[] = [...OFFER_TEMPLATES, ...PRICES_TEMPLATES];
const real = new Set(REAL.map((t) => t.id));

export const CREATOR_TEMPLATES: Template[] = [...CREATOR_STUBS.filter((t) => !real.has(t.id)), ...REAL];
