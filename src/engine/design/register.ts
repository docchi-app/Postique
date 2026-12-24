import type { Template } from '../types';
import { compileDesign } from './compile';
import type { Design } from './types';

/**
 * The live designs → templates. This runs while the app starts, so a design that cannot be built is left out and the rest stay:
 * an error here would be a blank page. qa/design-engine/check.mjs fails for a design that is left out.
 */
export function compileLive(list: readonly unknown[], failed: (id: string, why: string) => void = (id, why) => console.error(`Design ${id} was left out: ${why}`)): Template[] {
  const ids = new Set<string>();
  return list.flatMap((d) => {
    const id = String((d as Design | null)?.id);
    try {
      if (ids.has(id)) throw new Error('another design has the same id');
      const made = compileDesign(d as Design);
      ids.add(id);
      return [made];
    } catch (e) {
      failed(id, e instanceof Error ? e.message : String(e));
      return [];
    }
  });
}
