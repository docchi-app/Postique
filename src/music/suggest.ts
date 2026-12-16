import type { Vibe } from './types';

/** Which vibes suit a beat template (the editor's "Suggested for <template>" tiles and the Add music sheet's first chips). Unknown template: all four. */
const BY_TEMPLATE: Record<string, Vibe[]> = {
  flashcut: ['edm', 'desi'],
  countdown: ['edm', 'dev'],
  'w2-beatdump': ['desi', 'lofi'],
};
export const suggestVibes = (tplId: string): Vibe[] => BY_TEMPLATE[tplId] ?? ['desi', 'edm', 'lofi', 'dev'];
