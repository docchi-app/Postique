/** Wave 2: beat templates (music R1). Registered in src/templates/index.ts; Home lists them in src/ui/homeSplit.ts. */
import type { Template } from '../../engine/types';
import { beatDumpTpl } from './beatdump';

export { beatDumpTpl };
export const WAVE2: Template[] = [beatDumpTpl];

/** Example copy per template (Hinglish and Hindi sets), for the QA harness. */
export const DRAFT_COPY: Record<string, { hinglish: Record<string, string>; hindi: Record<string, string> }> = {
  [beatDumpTpl.id]: { hinglish: { title: 'photo dump', sub: 'is mahine' }, hindi: { title: 'फ़ोटो डंप', sub: 'इस महीने' } },
};
